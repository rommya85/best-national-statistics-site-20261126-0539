"use strict";
/* views.js — semua komponen tampilan situs: kartu KPI, grafik SVG murni
   (tanpa library), dan tabel yang bisa diurutkan. Data dibaca dari STATS
   (app/data.js). Tidak ada permintaan jaringan di file ini. */

const Views = (function () {
  const YEARS = STATS.years;
  const COLORS = ["#C8102E", "#1F6FB2", "#0E7C6B", "#6B5CA5", "#B7791F"];
  const PCT_IDS = new Set([
    "gdp_growth", "inflation", "unemployment", "urban_population",
    "internet_users", "poverty_national", "secondary_enrollment",
  ]);

  /* ---------- format angka (Indonesia: titik ribuan, koma desimal) ---------- */
  function fmtInt(n) {
    return Math.round(n).toLocaleString("id-ID");
  }
  function fmtNum(n, dec) {
    return n.toLocaleString("id-ID", {
      minimumFractionDigits: dec, maximumFractionDigits: dec,
    });
  }
  function signed(n, dec) {
    return (n >= 0 ? "+" : "−") + fmtNum(Math.abs(n), dec);
  }
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Format nilai untuk kartu KPI: ringkas tapi tetap setia pada angka mentah. */
  function kpiText(id, value) {
    if (id === "population") return fmtNum(value / 1e6, 2) + ' <span class="unit">jt jiwa</span>';
    if (id === "gdp") return "US$ " + fmtNum(value / 1e12, 2) + ' <span class="unit">T</span>';
    if (id === "gdp_per_capita") return "US$ " + fmtInt(value);
    if (id === "life_expectancy") return fmtNum(value, 2) + ' <span class="unit">tahun</span>';
    if (id === "co2_per_capita") return fmtNum(value, 2) + ' <span class="unit">t/kapita</span>';
    if (id === "population_density") return fmtNum(value, 2) + ' <span class="unit">jiwa/km&sup2;</span>';
    if (id === "fertility_rate") return fmtNum(value, 2) + ' <span class="unit">kelahiran/wanita</span>';
    if (PCT_IDS.has(id)) return fmtNum(value, 2) + ' <span class="unit">%</span>';
    return fmtNum(value, 2);
  }

  /* Format lengkap (untuk tooltip dan tabel): nilai mentah, satuan penuh. */
  function fullText(id, value) {
    const ind = STATS.indicators[id];
    if (id === "population") return fmtInt(value) + " jiwa";
    if (id === "gdp") return "US$ " + fmtInt(value);
    if (id === "gdp_per_capita") return "US$ " + fmtNum(value, 2);
    if (PCT_IDS.has(id)) return fmtNum(value, 2) + " %";
    if (id === "life_expectancy") return fmtNum(value, 2) + " tahun";
    if (id === "co2_per_capita") return fmtNum(value, 2) + " t CO2e/kapita";
    if (id === "population_density") return fmtNum(value, 2) + " jiwa per km²";
    if (id === "fertility_rate") return fmtNum(value, 2) + " kelahiran per wanita";
    return fmtNum(value, 2) + " " + ind.unit;
  }

  /* Perubahan 2015 -> 2024, dihitung dari data mentah (bukan dikarang). */
  function deltaHtml(id) {
    const v = STATS.indicators[id].values;
    const first = v[0], last = v[v.length - 1];
    let text, good;
    if (PCT_IDS.has(id)) {
      const pp = last - first;
      text = signed(pp, 2) + " poin vs 2015";
      good = id === "poverty_national" || id === "unemployment" ? pp < 0 : pp > 0;
    } else {
      const pct = ((last - first) / Math.abs(first)) * 100;
      text = signed(pct, 1) + "% vs 2015";
      good = id === "gdp_growth" ? last > first : last > first;
      if (id === "fertility_rate") good = last < first;
    }
    return '<b class="' + (good ? "" : "down") + '">' + text + "</b>";
  }

  function kpiCard(id, labelOverride) {
    const ind = STATS.indicators[id];
    const last = ind.values[ind.values.length - 1];
    return (
      '<article class="kpi"><div class="kpi-label">' + esc(labelOverride || ind.name) + "</div>" +
      '<div class="kpi-value">' + kpiText(id, last) + "</div>" +
      '<div class="kpi-delta">' + deltaHtml(id) + "</div>" +
      '<div class="kpi-year">Nilai terbaru: 2024 &middot; kode WDI ' + esc(ind.wdi) + "</div></article>"
    );
  }

  /* ---------- skala sumbu ---------- */
  function niceTicks(min, max, count) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min;
    const raw = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;
    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    const ticks = [];
    for (let t = lo; t <= hi + step * 0.5; t += step) ticks.push(t);
    return { lo, hi, ticks };
  }
  function tickLabel(v, compact) {
    if (compact && Math.abs(v) >= 1e9) return fmtNum(v / 1e9, 0) + " M";
    if (compact && Math.abs(v) >= 1e6) return fmtNum(v / 1e6, 0) + " jt";
    if (Number.isInteger(v)) return fmtInt(v);
    return fmtNum(v, Math.abs(v) < 10 ? 2 : 1);
  }

  /* ---------- grafik garis (SVG) ---------- */
  function lineChart(spec) {
    const active = spec.series.filter((s) => s.on !== false);
    if (active.length === 0) {
      return '<p class="empty-row">Data tidak tersedia — pilih minimal satu seri.</p>';
    }
    const W = 560, H = 300, ML = 62, MR = spec.dual ? 62 : 18, MT = 30, MB = 32;
    const PW = W - ML - MR, PH = H - MT - MB;
    const xAt = (i) => ML + (i / (YEARS.length - 1)) * PW;

    function axisScale(side) {
      const vals = [];
      active.forEach((s) => { if (side === null || (s.axis || "left") === side) vals.push(...s.values); });
      if (vals.length === 0) return null;
      let lo = Math.min(...vals), hi = Math.max(...vals);
      if (spec.yminZero) lo = Math.min(0, lo);
      const pad = (hi - lo) * 0.08 || 1;
      return niceTicks(lo - pad, hi + pad, 4);
    }
    // Bila semua seri aktif ada di sumbu kanan, grid tetap digambar dari skala gabungan.
    const left = axisScale("left") || axisScale(null);
    const right = spec.dual ? axisScale("right") : null;
    const yAt = (v, scale) => MT + PH - ((v - scale.lo) / (scale.hi - scale.lo)) * PH;

    let s = '<svg class="chart-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' +
      esc(spec.title + ". " + spec.sub) + '">';
    // grid + label sumbu kiri
    left.ticks.forEach((t) => {
      const y = yAt(t, left);
      s += '<line class="grid-line" x1="' + ML + '" y1="' + y.toFixed(1) + '" x2="' + (W - MR) + '" y2="' + y.toFixed(1) + '"/>';
      s += '<text class="tick" x="' + (ML - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' +
        esc(tickLabel(t, spec.compactLeft)) + "</text>";
    });
    if (right) {
      right.ticks.forEach((t) => {
        const y = yAt(t, right);
        s += '<text class="tick" x="' + (W - MR + 6) + '" y="' + (y + 4).toFixed(1) + '">' +
          esc(tickLabel(t, spec.compactRight)) + "</text>";
      });
    }
    s += '<line class="axis-line" x1="' + ML + '" y1="' + MT + '" x2="' + ML + '" y2="' + (MT + PH) + '"/>';
    s += '<line class="axis-line" x1="' + ML + '" y1="' + (MT + PH) + '" x2="' + (W - MR) + '" y2="' + (MT + PH) + '"/>';
    s += '<text class="axis-label" x="10" y="14">' + esc(spec.yLabelLeft) + "</text>";
    if (right) {
      s += '<text class="axis-label" x="' + (W - 10) + '" y="14" text-anchor="end">' + esc(spec.yLabelRight) + "</text>";
    }
    YEARS.forEach((y, i) => {
      s += '<text class="tick" x="' + xAt(i).toFixed(1) + '" y="' + (MT + PH + 18) + '" text-anchor="middle">' + y + "</text>";
    });
    // seri
    active.forEach((ser) => {
      const scale = (ser.axis || "left") === "right" ? right : left;
      const pts = ser.values.map((v, i) => xAt(i).toFixed(1) + "," + yAt(v, scale).toFixed(1)).join(" ");
      const dash = ser.dashed ? ' stroke-dasharray="7 4"' : "";
      s += '<polyline class="series-line" points="' + pts + '" stroke="' + ser.color + '"' + dash + "/>";
      ser.values.forEach((v, i) => {
        s += '<circle class="series-point" cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(v, scale).toFixed(1) +
          '" r="4" fill="' + ser.color + '" tabindex="0"><title>' + YEARS[i] + " — " + esc(ser.label) +
          ": " + esc(ser.full ? ser.full(v) : fullText(ser.id, v)) + "</title></circle>";
      });
    });
    if (spec.annotation) {
      s += '<text class="annotation" x="' + (ML + 4) + '" y="' + (MT + PH - 8) + '">' + esc(spec.annotation) + "</text>";
    }
    s += "</svg>";
    return s;
  }

  /* ---------- grafik batang vertikal (SVG) ---------- */
  function barChart(spec) {
    const vals = spec.values;
    const W = 560, H = 300, ML = 52, MR = 18, MT = 30, MB = 32;
    const PW = W - ML - MR, PH = H - MT - MB;
    let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
    const pad = (hi - lo) * 0.08 || 1;
    const scale = niceTicks(lo - pad, hi + pad, 4);
    const yAt = (v) => MT + PH - ((v - scale.lo) / (scale.hi - scale.lo)) * PH;
    const slot = PW / YEARS.length, bw = Math.min(34, slot * 0.62);
    let s = '<svg class="chart-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' +
      esc(spec.title + ". " + spec.sub) + '">';
    scale.ticks.forEach((t) => {
      const y = yAt(t);
      s += '<line class="grid-line" x1="' + ML + '" y1="' + y.toFixed(1) + '" x2="' + (W - MR) + '" y2="' + y.toFixed(1) + '"/>';
      s += '<text class="tick" x="' + (ML - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' + esc(tickLabel(t)) + "</text>";
    });
    s += '<line class="axis-line" x1="' + ML + '" y1="' + yAt(0).toFixed(1) + '" x2="' + (W - MR) + '" y2="' + yAt(0).toFixed(1) + '"/>';
    s += '<text class="axis-label" x="10" y="14">' + esc(spec.yLabel) + "</text>";
    vals.forEach((v, i) => {
      const x = ML + i * slot + (slot - bw) / 2;
      const y0 = yAt(0), y1 = yAt(v);
      const cls = spec.negativeRed && v < 0 ? "bar-neg" : spec.barClass || "bar-pos";
      s += '<rect class="' + cls + '" x="' + x.toFixed(1) + '" y="' + Math.min(y0, y1).toFixed(1) +
        '" width="' + bw.toFixed(1) + '" height="' + Math.abs(y1 - y0).toFixed(1) +
        '" tabindex="0"><title>' + YEARS[i] + ": " + esc(spec.full(v)) + "</title></rect>";
      s += '<text class="tick" x="' + (ML + i * slot + slot / 2).toFixed(1) + '" y="' + (MT + PH + 18) +
        '" text-anchor="middle">' + YEARS[i] + "</text>";
    });
    s += "</svg>";
    return s;
  }

  /* ---------- grafik batang horizontal (provinsi) ---------- */
  function hbarChart(spec) {
    const rows = spec.rows;
    const W = 560, H = 330, ML = 132, MR = 74, MT = 10, MB = 10;
    const PW = W - ML - MR;
    const max = Math.max(...rows.map((r) => r.pop));
    const rowH = (H - MT - MB) / rows.length;
    const bh = Math.min(20, rowH - 8);
    let s = '<svg class="chart-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' +
      esc(spec.title + ". " + spec.sub) + '">';
    rows.forEach((r, i) => {
      const y = MT + i * rowH + (rowH - bh) / 2;
      const w = (r.pop / max) * PW;
      const fill = i === 0 ? "#C8102E" : "#0B1F3A";
      s += '<text class="tick" x="' + (ML - 8) + '" y="' + (y + bh / 2 + 4).toFixed(1) + '" text-anchor="end">' +
        esc(r.name) + "</text>";
      s += '<rect x="' + ML + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + bh +
        '" fill="' + fill + '" rx="2" tabindex="0"><title>' + esc(r.name) + ": " + fmtInt(r.pop) +
        " jiwa (" + fmtNum(r.share, 2) + "% dari total nasional BPS)</title></rect>";
      s += '<text class="tick" x="' + (ML + w + 6).toFixed(1) + '" y="' + (y + bh / 2 + 4).toFixed(1) + '">' +
        fmtNum(r.pop / 1e6, 1) + " jt</text>";
    });
    s += "</svg>";
    return s;
  }

  /* ---------- grafik kombo: batang (sumbu kiri) + garis (sumbu kanan) ---------- */
  function comboChart(spec) {
    const line = spec.line;
    const W = 560, H = 300, ML = 52, MR = 62, MT = 30, MB = 32;
    const PW = W - ML - MR, PH = H - MT - MB;
    const barScale = niceTicks(Math.min(0, ...spec.bars.values) - 0.1, Math.max(...spec.bars.values) + 0.1, 4);
    const lineScale = line.on === false ? null
      : niceTicks(Math.min(...line.values) - 1, Math.max(...line.values) + 1, 4);
    const yBar = (v) => MT + PH - ((v - barScale.lo) / (barScale.hi - barScale.lo)) * PH;
    const yLine = (v) => MT + PH - ((v - lineScale.lo) / (lineScale.hi - lineScale.lo)) * PH;
    const slot = PW / YEARS.length, bw = Math.min(30, slot * 0.55);
    let s = '<svg class="chart-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' +
      esc(spec.title + ". " + spec.sub) + '">';
    barScale.ticks.forEach((t) => {
      const y = yBar(t);
      s += '<line class="grid-line" x1="' + ML + '" y1="' + y.toFixed(1) + '" x2="' + (W - MR) + '" y2="' + y.toFixed(1) + '"/>';
      s += '<text class="tick" x="' + (ML - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' + esc(tickLabel(t)) + "</text>";
    });
    if (lineScale) {
      lineScale.ticks.forEach((t) => {
        const y = yLine(t);
        s += '<text class="tick" x="' + (W - MR + 6) + '" y="' + (y + 4).toFixed(1) + '">' + esc(tickLabel(t)) + "</text>";
      });
    }
    s += '<text class="axis-label" x="10" y="14">' + esc(spec.yLabelLeft) + "</text>";
    s += '<text class="axis-label" x="' + (W - 10) + '" y="14" text-anchor="end">' + esc(spec.yLabelRight) + "</text>";
    spec.bars.values.forEach((v, i) => {
      const x = ML + i * slot + (slot - bw) / 2;
      s += '<rect class="bar-main" x="' + x.toFixed(1) + '" y="' + yBar(v).toFixed(1) +
        '" width="' + bw.toFixed(1) + '" height="' + (yBar(0) - yBar(v)).toFixed(1) +
        '" tabindex="0"><title>' + YEARS[i] + ": " + esc(spec.bars.full(v)) + "</title></rect>";
      s += '<text class="tick" x="' + (ML + i * slot + slot / 2).toFixed(1) + '" y="' + (MT + PH + 18) +
        '" text-anchor="middle">' + YEARS[i] + "</text>";
    });
    if (lineScale) {
      const pts = line.values.map((v, i) =>
        (ML + i * slot + slot / 2).toFixed(1) + "," + yLine(v).toFixed(1)).join(" ");
      s += '<polyline class="series-line" points="' + pts + '" stroke="' + line.color +
        '" stroke-dasharray="7 4"/>';
      line.values.forEach((v, i) => {
        s += '<circle class="series-point" cx="' + (ML + i * slot + slot / 2).toFixed(1) + '" cy="' + yLine(v).toFixed(1) +
          '" r="4" fill="' + line.color + '" tabindex="0"><title>' + YEARS[i] + " — " + esc(line.label) +
          ": " + esc(line.full(v)) + "</title></circle>";
      });
    }
    s += "</svg>";
    return s;
  }

  /* ---------- grafik batang kategori (bukan tahunan) ---------- */
  function catBarChart(spec) {
    const W = 560, H = 280, ML = 52, MR = 18, MT = 30, MB = 52;
    const PW = W - ML - MR, PH = H - MT - MB;
    const scale = niceTicks(0, Math.max(...spec.values) * 1.1, 4);
    const yAt = (v) => MT + PH - ((v - scale.lo) / (scale.hi - scale.lo)) * PH;
    const slot = PW / spec.labels.length, bw = Math.min(150, slot * 0.5);
    let s = '<svg class="chart-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' +
      esc(spec.title + ". " + spec.sub) + '">';
    scale.ticks.forEach((t) => {
      const y = yAt(t);
      s += '<line class="grid-line" x1="' + ML + '" y1="' + y.toFixed(1) + '" x2="' + (W - MR) + '" y2="' + y.toFixed(1) + '"/>';
      s += '<text class="tick" x="' + (ML - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' + esc(tickLabel(t)) + "</text>";
    });
    s += '<text class="axis-label" x="10" y="14">' + esc(spec.yLabel) + "</text>";
    spec.values.forEach((v, i) => {
      const x = ML + i * slot + (slot - bw) / 2;
      // fills (opsional): warna isi per batang; bila tidak ada, pakai class seperti biasa.
      const fillAttr = spec.fills ? ' fill="' + spec.fills[i] + '"' : "";
      const clsAttr = spec.fills ? "" : ' class="' + (spec.classes ? spec.classes[i] : "bar-pos") + '"';
      s += '<rect' + clsAttr + fillAttr + ' x="' + x.toFixed(1) +
        '" y="' + yAt(v).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (yAt(0) - yAt(v)).toFixed(1) +
        '" tabindex="0"><title>' + esc(spec.labels[i]) + ": " + esc(spec.full(v)) + "</title></rect>";
      s += '<text class="tick" x="' + (ML + i * slot + slot / 2).toFixed(1) + '" y="' + (yAt(0) + 16) +
        '" text-anchor="middle">' + esc(spec.labels[i]) + "</text>";
      s += '<text class="tick" x="' + (ML + i * slot + slot / 2).toFixed(1) + '" y="' + (yAt(0) + 30) +
        '" text-anchor="middle">' + esc(spec.subLabels[i]) + "</text>";
    });
    s += "</svg>";
    return s;
  }

  /* ---------- kartu grafik lengkap: judul, legenda toggle, grafik, nilai terbaru ---------- */
  function chartCard(spec) {
    const legend = spec.series
      ? '<div class="legend" role="group" aria-label="Pilih seri yang ditampilkan">' +
        spec.series.map((ser, i) =>
          '<label><input type="checkbox" data-chart="' + spec.id + '" data-series="' + i + '"' +
          (ser.on !== false ? " checked" : "") + '><span class="swatch' + (ser.dashed ? " dashed" : "") +
          '" style="color:' + ser.color + ";background:" + ser.color + '"></span>' + esc(ser.label) + "</label>"
        ).join("") + "</div>"
      : "";
    const latest = spec.latest
      ? '<p class="chart-latest">' + spec.latest + "</p>"
      : "";
    return (
      '<section class="card' + (spec.wide ? " chart-wide" : "") + '" aria-label="' + esc(spec.title) + '">' +
      "<h3>" + esc(spec.title) + "</h3>" +
      '<p class="card-sub">' + esc(spec.sub) + "</p>" +
      legend +
      '<div class="chart-wrap" data-chart-slot="' + spec.id + '">' + spec.svg + "</div>" +
      latest +
      (spec.dataTable || "") +
      "</section>"
    );
  }

  /* Tabel data kecil di bawah grafik (aksesibilitas: isi grafik tersedia sebagai tabel). */
  function chartDataTable(headers, rows) {
    let h = '<details class="data-table"><summary>Lihat data grafik sebagai tabel</summary><div class="table-scroll"><table class="data"><thead><tr>';
    headers.forEach((c) => { h += "<th" + (c.num ? ' class="num"' : "") + ">" + esc(c.label) + "</th>"; });
    h += "</tr></thead><tbody>";
    rows.forEach((r) => {
      h += "<tr>";
      r.forEach((c, i) => { h += "<td" + (headers[i].num ? ' class="num"' : "") + ">" + c + "</td>"; });
      h += "</tr>";
    });
    return h + "</tbody></table></div></details>";
  }

  /* ---------- tabel yang bisa diurutkan ---------- */
  function sortRows(rows, key, dir, numeric) {
    const copy = rows.slice();
    copy.sort((a, b) => {
      let x = a[key], y = b[key];
      if (numeric) { x = Number(x); y = Number(y); }
      else { x = String(x).toLocaleLowerCase("id"); y = String(y).toLocaleLowerCase("id"); }
      if (x < y) return -1 * dir;
      if (x > y) return 1 * dir;
      return 0;
    });
    return copy;
  }

  function tableHtml(cfg) {
    // cfg: {id, caption, columns:[{key,label,num}], rows:[{...}], sortKey, sortDir, rowHtml}
    let h = '<div class="table-scroll"><table class="data" id="' + cfg.id + '"><caption>' + esc(cfg.caption) + "</caption><thead><tr>";
    cfg.columns.forEach((c) => {
      const arrow = cfg.sortKey === c.key ? (cfg.sortDir === 1 ? ' <span class="arrow">▲</span>' : ' <span class="arrow">▼</span>') : "";
      h += '<th scope="col" data-sort="' + c.key + '" data-num="' + (c.num ? "1" : "0") + '" aria-sort="' +
        (cfg.sortKey === c.key ? (cfg.sortDir === 1 ? "ascending" : "descending") : "none") + '"' +
        (c.num ? ' class="num"' : "") + ">" + esc(c.label) + arrow + "</th>";
    });
    h += "</tr></thead><tbody>";
    if (cfg.rows.length === 0) {
      h += '<tr><td class="empty-row" colspan="' + cfg.columns.length + '">' + esc(cfg.emptyText || "Tidak ada hasil.") + "</td></tr>";
    } else {
      cfg.rows.forEach((r) => { h += cfg.rowHtml(r); });
    }
    return h + "</tbody></table></div>";
  }

  function sourceList(ids) {
    let h = '<div class="sources"><h2>Sumber &amp; metodologi</h2><p>Seluruh angka di halaman ini berasal dari:</p><ul>';
    ids.forEach((id) => {
      const ind = STATS.indicators[id];
      h += "<li><strong>" + esc(ind.name) + "</strong> (" + esc(ind.wdi) + ") — " +
        '<a href="' + esc(ind.page) + '" target="_blank" rel="noopener">halaman indikator World Bank</a> &middot; ' +
        '<a href="' + esc(ind.api) + '" target="_blank" rel="noopener">API WDI 2015–2024</a></li>';
    });
    return h + "</ul><p>Data diperbarui 2026-11-28. Nilai ditampilkan dengan pemisah ribuan Indonesia (titik) dan desimal koma; angka mentah tidak dibulatkan di data.</p></div>";
  }

  return {
    YEARS, COLORS, fmtInt, fmtNum, signed, esc, kpiText, fullText, deltaHtml,
    kpiCard, lineChart, barChart, hbarChart, comboChart, catBarChart, chartCard, chartDataTable,
    sortRows, tableHtml, sourceList,
  };
})();

if (typeof window !== "undefined") window.Views = Views;
if (typeof module !== "undefined") module.exports = Views;
