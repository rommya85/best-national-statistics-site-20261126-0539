"use strict";
/* main.js — routing hash (#/overview, #/ekonomi, #/masyarakat, #/daerah) dan
   perakitan keempat halaman dari STATS + Views. Semua kontrol (toggle seri,
   sort tabel, filter provinsi) dihubungkan di sini lewat delegasi event. */

(function () {
  const V = Views;
  const app = document.getElementById("app");
  const navLinks = Array.prototype.slice.call(document.querySelectorAll(".site-nav a"));
  let charts = {};   // slot id -> { series: [...toggleable], render: () => svg }
  let tables = {};   // table id -> { cfg, sortKey, sortDir }
  let provFilter = "";

  function ind(id) { return STATS.indicators[id]; }
  function vals(id) { return ind(id).values; }
  function last(id) { const v = vals(id); return v[v.length - 1]; }

  function head(title, lede) {
    return '<div class="page-head"><h1>' + V.esc(title) + "</h1>" +
      '<p class="lede">' + lede + "</p>" +
      '<p class="meta">Periode <strong>2015–2024</strong> &middot; Sumber: <strong>World Bank WDI</strong>' +
      " &middot; Data diperbarui <strong>2026-11-28</strong></p></div>";
  }

  /* Seri garis dari satu indikator, siap dipakai lineChart. */
  function ser(id, color, opts) {
    const o = opts || {};
    return {
      id: id, label: o.label || ind(id).name, color: color,
      values: o.values || vals(id), axis: o.axis || "left",
      dashed: !!o.dashed, on: o.on !== false,
      full: o.full || undefined,
    };
  }

  /* Bungkus chartCard + daftarkan ke registry toggle. */
  function mountChart(spec, render) {
    // baseAlwaysOn: grafik punya konten yang selalu tampil (mis. batang kombo),
    // jadi mematikan seri toggleable terakhir tetap dibolehkan.
    charts[spec.id] = { series: spec.series || [], render: render, baseOn: !!spec.baseAlwaysOn };
    spec.svg = render(); // render awal; toggle seri memanggil render() lagi
    return V.chartCard(spec);
  }

  /* ---------- TABEL ---------- */
  function tableWrap(cfg) {
    tables[cfg.id] = { cfg: cfg, sortKey: cfg.sortKey || null, sortDir: 1 };
    return '<div id="wrap-' + cfg.id + '">' + V.tableHtml(cfg) + "</div>";
  }
  function rerenderTable(id) {
    const t = tables[id];
    const sorted = t.sortKey
      ? V.sortRows(t.cfg.rows, t.sortKey, t.sortDir,
          t.cfg.columns.filter((c) => c.key === t.sortKey)[0].num)
      : t.cfg.rows;
    const cfg = Object.assign({}, t.cfg, {
      rows: sorted, sortKey: t.sortKey, sortDir: t.sortDir,
    });
    document.getElementById("wrap-" + id).innerHTML = V.tableHtml(cfg);
  }

  /* Tabel seri tahunan: satu baris per tahun, satu kolom per indikator. */
  function annualTable(id, caption, ids, formatters, labels) {
    const columns = [{ key: "year", label: "Tahun", num: true }];
    ids.forEach((i) => columns.push({
      key: i, label: (labels && labels[i]) || ind(i).name, num: true,
    }));
    const rows = STATS.years.map((y, k) => {
      const r = { year: y };
      ids.forEach((i) => { r[i] = vals(i)[k]; });
      return r;
    });
    return tableWrap({
      id: id, caption: caption, columns: columns, rows: rows, sortKey: "year", sortDir: 1,
      rowHtml: (r) => {
        let h = '<tr><td class="num"><strong>' + r.year + "</strong></td>";
        ids.forEach((i) => {
          const f = formatters[i] || ((v) => V.fmtNum(v, 2));
          const neg = r[i] < 0 ? ' class="num neg"' : ' class="num"';
          h += "<td" + neg + ">" + f(r[i]) + "</td>";
        });
        return h + "</tr>";
      },
    });
  }

  /* ================= OVERVIEW ================= */
  function pageOverview() {
    const popGdp = {
      id: "ov-pop-gdp", title: "Populasi dan PDB per kapita",
      sub: "Populasi (jiwa, sumbu kiri) dan PDB per kapita (US$, sumbu kanan), 2015–2024",
      yLabelLeft: "Populasi (jiwa)", yLabelRight: "PDB per kapita (US$)",
      compactLeft: true, dual: true,
      series: [
        ser("population", V.COLORS[0], { label: "Populasi" }),
        ser("gdp_per_capita", V.COLORS[1], { label: "PDB per kapita", axis: "right", dashed: true }),
      ],
      latest: "Terbaru 2024: <b>283.487.931 jiwa</b> &middot; PDB per kapita <b>US$ 4.925,44</b>",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "Populasi (jiwa)", num: true }, { label: "PDB per kapita (US$)", num: true }],
        STATS.years.map((y, i) =>
          [y, V.fmtInt(vals("population")[i]), V.fmtNum(vals("gdp_per_capita")[i], 2)])),
    };
    const growth = {
      id: "ov-growth", title: "Pertumbuhan PDB tahunan",
      sub: "Pertumbuhan PDB (% per tahun), 2015–2024. Batang 2020 berwarna merah: kontraksi COVID-19.",
      yLabel: "Pertumbuhan PDB (% per tahun)",
      latest: "Terbaru 2024: <b>5,03%</b> &middot; terendah 2020: <b>−2,07%</b>",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "Pertumbuhan PDB (%/tahun)", num: true }],
        STATS.years.map((y, i) => [y, V.fmtNum(vals("gdp_growth")[i], 2)])),
    };
    const net = {
      id: "ov-internet", title: "Pengguna internet",
      sub: "Individu pengguna internet (% populasi), 2015–2024 — kenaikan paling curam dari semua indikator",
      yLabelLeft: "Pengguna internet (% populasi)", yminZero: true,
      series: [ser("internet_users", V.COLORS[2], { label: "Pengguna internet" })],
      annotation: "47,7% (2019) → 72,8% (2024)",
      latest: "Terbaru 2024: <b>72,78%</b> &middot; 2015: 22,06%",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "Pengguna internet (% populasi)", num: true }],
        STATS.years.map((y, i) => [y, V.fmtNum(vals("internet_users")[i], 2)])),
    };

    const rows = Object.keys(STATS.indicators).map((id) => {
      const v = vals(id);
      const first = v[0], latestV = v[v.length - 1];
      const pct = ((latestV - first) / Math.abs(first)) * 100;
      const pp = latestV - first;
      const isPct = ["gdp_growth", "inflation", "unemployment", "urban_population",
        "internet_users", "poverty_national", "secondary_enrollment"].indexOf(id) >= 0;
      return {
        name: ind(id).name, latest: latestV, latestText: V.fullText(id, latestV),
        year: 2024, unit: ind(id).unit,
        change: isPct ? pp : pct,
        changeText: isPct ? V.signed(pp, 2) + " poin" : V.signed(pct, 1) + "%",
      };
    });
    const table = tableWrap({
      id: "ov-all", caption: "Semua 14 indikator — nilai terbaru 2024 dan perubahan 2015→2024. Klik header untuk mengurutkan.",
      columns: [
        { key: "name", label: "Indikator" },
        { key: "latest", label: "Nilai terbaru (2024)", num: true },
        { key: "year", label: "Tahun", num: true },
        { key: "unit", label: "Satuan" },
        { key: "change", label: "Perubahan 2015→2024", num: true },
      ],
      rows: rows, sortKey: "name", sortDir: 1,
      rowHtml: (r) => "<tr><td>" + V.esc(r.name) + '</td><td class="num">' + V.esc(r.latestText) +
        '</td><td class="num">2024</td><td>' + V.esc(r.unit) + '</td><td class="num">' + r.changeText + "</td></tr>",
    });

    const html =
      head("Indonesia dalam Angka", "Satu layar ringkasan Indonesia 2015–2024: penduduk yang tumbuh " +
        "dari 261,8 juta menjadi 283,5 juta jiwa, ekonomi yang membesar dari US$ 0,86 triliun menjadi " +
        "US$ 1,40 triliun, dan transformasi digital yang melipatgandakan pengguna internet.") +
      '<section class="kpi-row" aria-label="Indikator kunci">' +
      V.kpiCard("population") + V.kpiCard("gdp") + V.kpiCard("gdp_per_capita") + V.kpiCard("life_expectancy") +
      "</section>" +
      '<div class="chart-grid">' +
      mountChart(popGdp, () => V.lineChart(popGdp)) +
      mountChart(growth, () => V.barChart({
        title: growth.title, sub: growth.sub, values: vals("gdp_growth"),
        yLabel: growth.yLabel, negativeRed: true,
        full: (v) => V.fmtNum(v, 2) + "% per tahun",
      })) +
      "</div>" +
      mountChart(net, () => V.lineChart(net)) +
      '<section class="card summary"><h2>Ringkasan 2015–2024</h2>' +
      "<p><strong>Demografi.</strong> Populasi naik 8,3% dalam satu dekade. Harapan hidup naik dari 69,52 tahun " +
      "(2015) menjadi 71,29 tahun (2024), tetapi sempat jatuh ke 67,45 tahun pada 2021 di tengah pandemi COVID-19.</p>" +
      "<p><strong>Ekonomi.</strong> PDB hampir selalu tumbuh sekitar 5% per tahun, kecuali kontraksi −2,07% pada 2020. " +
      "PDB per kapita naik dari US$ 3.288 menjadi US$ 4.925. Inflasi 2024 (2,18%) adalah yang terendah kedua dalam periode ini.</p>" +
      "<p><strong>Masyarakat.</strong> Pengguna internet melonjak dari 22,06% menjadi 72,78% populasi. Kemiskinan turun " +
      "dari 11,2% menjadi 9,0%, dan pendaftaran sekolah menengah naik dari 87,84% menjadi 98,84% (bruto).</p>" +
      "</section>" +
      "<h2>Semua indikator</h2>" + table +
      V.sourceList(Object.keys(STATS.indicators));
    return html;
  }

  /* ================= EKONOMI ================= */
  function pageEkonomi() {
    const gdpT = vals("gdp").map((v) => v / 1e12);
    const gdpChart = {
      id: "ek-gdp", title: "PDB dan PDB per kapita",
      sub: "PDB (US$ triliun, sumbu kiri) dan PDB per kapita (US$, sumbu kanan), 2015–2024",
      yLabelLeft: "PDB (US$ triliun)", yLabelRight: "PDB per kapita (US$)", dual: true,
      series: [
        ser("gdp", V.COLORS[0], {
          label: "PDB", values: gdpT,
          full: (t) => "US$ " + V.fmtNum(t, 2) + " triliun",
        }),
        ser("gdp_per_capita", V.COLORS[1], { label: "PDB per kapita", axis: "right", dashed: true }),
      ],
      latest: "Terbaru 2024: PDB <b>US$ 1,40 T</b> &middot; PDB per kapita <b>US$ 4.925,44</b>",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "PDB (US$ triliun)", num: true }, { label: "PDB per kapita (US$)", num: true }],
        STATS.years.map((y, i) => [y, V.fmtNum(gdpT[i], 2), V.fmtNum(vals("gdp_per_capita")[i], 2)])),
    };
    const growth = {
      id: "ek-growth", title: "Pertumbuhan PDB tahunan",
      sub: "Pertumbuhan PDB (% per tahun), 2015–2024. Batang 2020 berwarna merah: kontraksi COVID-19.",
      yLabel: "Pertumbuhan PDB (% per tahun)",
      latest: "Terbaru 2024: <b>5,03%</b>",
    };
    const infUnemp = {
      id: "ek-inf", title: "Inflasi dan pengangguran",
      sub: "Inflasi harga konsumen (% per tahun) dan pengangguran (% angkatan kerja), 2015–2024",
      yLabelLeft: "%", series: [
        ser("inflation", V.COLORS[0], { label: "Inflasi" }),
        ser("unemployment", V.COLORS[1], { label: "Pengangguran", dashed: true }),
      ],
      annotation: "Inflasi 2022: 4,21%",
      latest: "Terbaru 2024: inflasi <b>2,18%</b> &middot; pengangguran <b>3,30%</b>",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "Inflasi (%/tahun)", num: true }, { label: "Pengangguran (% angkatan kerja)", num: true }],
        STATS.years.map((y, i) =>
          [y, V.fmtNum(vals("inflation")[i], 2), V.fmtNum(vals("unemployment")[i], 2)])),
    };

    const html =
      head("Ekonomi", "PDB, pertumbuhan, inflasi, dan pengangguran Indonesia 2015–2024. Ekonomi tumbuh " +
        "sekitar 5% hampir setiap tahun, dengan satu pengecualian besar: kontraksi 2020 saat pandemi.") +
      '<section class="kpi-row" aria-label="Indikator ekonomi kunci">' +
      V.kpiCard("gdp") + V.kpiCard("gdp_per_capita") + V.kpiCard("gdp_growth") + V.kpiCard("inflation") +
      "</section>" +
      '<div class="chart-grid">' +
      mountChart(gdpChart, () => V.lineChart(gdpChart)) +
      mountChart(growth, () => V.barChart({
        title: growth.title, sub: growth.sub, values: vals("gdp_growth"),
        yLabel: growth.yLabel, negativeRed: true,
        full: (v) => V.fmtNum(v, 2) + "% per tahun",
      })) +
      "</div>" +
      mountChart(infUnemp, () => V.lineChart(infUnemp)) +
      '<section class="card summary"><h2>Membaca grafik</h2>' +
      "<p><strong>PDB 2020 turun</strong> dari US$ 1,12 T menjadi US$ 1,06 T — satu-satunya penurunan dalam " +
      "satu dekade — seiring pertumbuhan −2,07%. Pemulihan 2021–2022 membawa PDB ke US$ 1,32 T.</p>" +
      "<p><strong>Inflasi 2022 melonjak ke 4,21%</strong> setelah 1,56% pada 2021, dipicu penyesuaian harga BBM " +
      "bersubsidi September 2022, lalu mereda ke 2,18% pada 2024. Pengangguran bergerak dalam kisaran 3,30–4,51% " +
      "sepanjang periode.</p></section>" +
      "<h2>Seri tahunan ekonomi</h2>" +
      annualTable("ek-annual", "PDB, PDB per kapita, pertumbuhan, inflasi, dan pengangguran 2015–2024. Klik header untuk mengurutkan.",
        ["gdp", "gdp_per_capita", "gdp_growth", "inflation", "unemployment"],
        {
          gdp: (v) => V.fmtNum(v / 1e12, 2),
          gdp_per_capita: (v) => V.fmtNum(v, 2),
          gdp_growth: (v) => V.fmtNum(v, 2),
          inflation: (v) => V.fmtNum(v, 2),
          unemployment: (v) => V.fmtNum(v, 2),
        },
        { gdp: "PDB (US$ triliun)", gdp_per_capita: "PDB per kapita (US$)" }) +
      V.sourceList(["gdp", "gdp_per_capita", "gdp_growth", "inflation", "unemployment"]);
    return html;
  }

  /* ================= MASYARAKAT ================= */
  function pageMasyarakat() {
    const lifeFert = {
      id: "mas-life", title: "Harapan hidup dan angka kelahiran",
      sub: "Harapan hidup saat lahir (tahun, sumbu kiri) dan angka kelahiran total (kelahiran per wanita, sumbu kanan), 2015–2024",
      yLabelLeft: "Harapan hidup (tahun)", yLabelRight: "Kelahiran per wanita", dual: true,
      series: [
        ser("life_expectancy", V.COLORS[0], { label: "Harapan hidup" }),
        ser("fertility_rate", V.COLORS[1], { label: "Angka kelahiran", axis: "right", dashed: true }),
      ],
      annotation: "Harapan hidup turun 2020–2021 (COVID-19)",
      latest: "Terbaru 2024: harapan hidup <b>71,29 tahun</b> &middot; kelahiran <b>2,12</b> per wanita",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "Harapan hidup (tahun)", num: true }, { label: "Angka kelahiran (per wanita)", num: true }],
        STATS.years.map((y, i) =>
          [y, V.fmtNum(vals("life_expectancy")[i], 2), V.fmtNum(vals("fertility_rate")[i], 2)])),
    };
    const poverty = {
      id: "mas-poverty", title: "Tingkat kemiskinan (garis nasional)",
      sub: "Penduduk di bawah garis kemiskinan nasional (% populasi), 2015–2024. Sumbu Y mulai dari 0.",
      yLabelLeft: "Kemiskinan (% populasi)", yminZero: true,
      series: [ser("poverty_national", V.COLORS[0], { label: "Kemiskinan" })],
      latest: "Terbaru 2024: <b>9,0%</b> &middot; tertinggi 2015: 11,2% &middot; sempat naik ke 10,1% pada 2021",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "Kemiskinan (% populasi)", num: true }],
        STATS.years.map((y, i) => [y, V.fmtNum(vals("poverty_national")[i], 1)])),
    };
    const urbanNet = {
      id: "mas-urban", title: "Urbanisasi dan pengguna internet",
      sub: "Populasi perkotaan (% total populasi) dan pengguna internet (% populasi), 2015–2024",
      yLabelLeft: "%", series: [
        ser("urban_population", V.COLORS[0], { label: "Populasi perkotaan" }),
        ser("internet_users", V.COLORS[1], { label: "Pengguna internet", dashed: true }),
      ],
      latest: "Terbaru 2024: perkotaan <b>58,75%</b> &middot; internet <b>72,78%</b>",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "Perkotaan (% populasi)", num: true }, { label: "Internet (% populasi)", num: true }],
        STATS.years.map((y, i) =>
          [y, V.fmtNum(vals("urban_population")[i], 2), V.fmtNum(vals("internet_users")[i], 2)])),
    };
    const co2 = {
      id: "mas-co2", title: "Emisi CO2 per kapita dan kepadatan penduduk",
      sub: "Emisi CO2 per kapita (t CO2e/kapita, batang, sumbu kiri) dan kepadatan penduduk (jiwa/km², garis putus-putus, sumbu kanan), 2015–2024",
      yLabelLeft: "Emisi CO2 (t CO2e/kapita)", yLabelRight: "Kepadatan (jiwa/km²)",
      bars: {
        values: vals("co2_per_capita"),
        full: (v) => V.fmtNum(v, 2) + " t CO2e/kapita",
      },
      line: {
        label: "Kepadatan penduduk", color: V.COLORS[1], values: vals("population_density"), on: true,
        full: (v) => V.fmtNum(v, 2) + " jiwa/km²",
      },
      series: [], // diisi di bawah agar toggle bekerja
      baseAlwaysOn: true, // batang CO2 selalu tampil; garis kepadatan boleh dimatikan
      latest: "Terbaru 2024: CO2 <b>2,87 t/kapita</b> &middot; kepadatan <b>149,80 jiwa/km²</b>",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }, { label: "CO2 (t/kapita)", num: true }, { label: "Kepadatan (jiwa/km²)", num: true }],
        STATS.years.map((y, i) =>
          [y, V.fmtNum(vals("co2_per_capita")[i], 2), V.fmtNum(vals("population_density")[i], 2)])),
    };
    co2.series = [{
      label: "Kepadatan penduduk", color: V.COLORS[1], dashed: true, on: true,
      _lineRef: co2.line,
    }];

    const html =
      head("Masyarakat", "Kesehatan, pendidikan, kemiskinan, dan konektivitas Indonesia 2015–2024. " +
        "Satu dekade ini ditandai pemulihan pandemi dan percepatan digital.") +
      '<section class="kpi-row" aria-label="Indikator masyarakat kunci">' +
      V.kpiCard("life_expectancy") + V.kpiCard("poverty_national") + V.kpiCard("internet_users") +
      V.kpiCard("secondary_enrollment") +
      "</section>" +
      '<div class="chart-grid">' +
      mountChart(lifeFert, () => V.lineChart(lifeFert)) +
      mountChart(poverty, () => V.lineChart(poverty)) +
      "</div>" +
      mountChart(urbanNet, () => V.lineChart(urbanNet)) +
      mountChart(co2, () => V.comboChart(co2)) +
      '<p class="note co2"><strong>Catatan CO2.</strong> Emisi CO2 per kapita memakai kode WDI ' +
      "<strong>EN.GHG.CO2.PC.CE.AR5</strong> (CO2 tanpa LULUCF, t CO2e/kapita, basis AR5). Kode lama " +
      "EN.ATM.CO2E.PC sudah diarsipkan World Bank dan tidak lagi tersedia, jadi nilainya tidak bisa " +
      "dibandingkan langsung dengan publikasi lama yang memakai kode tersebut.</p>" +
      "<h2>Seri tahunan masyarakat</h2>" +
      annualTable("mas-annual", "Harapan hidup, kelahiran, kemiskinan, urbanisasi, internet, CO2, kepadatan, dan pendaftaran sekolah menengah 2015–2024. Klik header untuk mengurutkan.",
        ["life_expectancy", "fertility_rate", "poverty_national", "urban_population",
         "internet_users", "co2_per_capita", "population_density", "secondary_enrollment"],
        {
          life_expectancy: (v) => V.fmtNum(v, 2),
          fertility_rate: (v) => V.fmtNum(v, 2),
          poverty_national: (v) => V.fmtNum(v, 1),
          urban_population: (v) => V.fmtNum(v, 2),
          internet_users: (v) => V.fmtNum(v, 2),
          co2_per_capita: (v) => V.fmtNum(v, 2),
          population_density: (v) => V.fmtNum(v, 2),
          secondary_enrollment: (v) => V.fmtNum(v, 2),
        }) +
      V.sourceList(["life_expectancy", "fertility_rate", "poverty_national", "urban_population",
        "internet_users", "co2_per_capita", "population_density", "secondary_enrollment"]);
    return html;
  }

  /* ================= DAERAH ================= */
  function provRows() {
    const q = provFilter.trim().toLocaleLowerCase("id");
    return STATS.provinces.rows.filter((r) => !q || r.name.toLocaleLowerCase("id").indexOf(q) >= 0);
  }
  function provTableHtml() {
    const rows = provRows();
    return V.tableHtml({
      id: "dae-prov",
      caption: "10 provinsi terpadat 2024 (BPS). Klik header untuk mengurutkan; ketik di kolom filter untuk mencari nama provinsi.",
      columns: [
        { key: "rank", label: "Peringkat", num: true },
        { key: "name", label: "Provinsi" },
        { key: "pop", label: "Penduduk 2024 (jiwa)", num: true },
        { key: "share", label: "Pangsa nasional (%)", num: true },
      ],
      rows: rows, sortKey: tables["dae-prov"] ? tables["dae-prov"].sortKey : "rank",
      sortDir: tables["dae-prov"] ? tables["dae-prov"].sortDir : 1,
      emptyText: "Tidak ada provinsi yang cocok dengan filter.",
      rowHtml: (r) => "<tr><td class=\"num\">" + r.rank + "</td><td><strong>" + V.esc(r.name) +
        '</strong></td><td class="num">' + V.fmtInt(r.pop) + '</td><td class="num">' +
        V.fmtNum(r.share, 2) + "%</td></tr>",
    });
  }
  function rerenderProvTable() {
    const t = tables["dae-prov"];
    const rows = provRows();
    const sorted = t.sortKey ? V.sortRows(rows, t.sortKey, t.sortDir,
      t.cfg.columns.filter((c) => c.key === t.sortKey)[0].num) : rows;
    const cfg = Object.assign({}, t.cfg, { rows: sorted, sortKey: t.sortKey, sortDir: t.sortDir });
    document.getElementById("wrap-dae-prov").innerHTML = V.tableHtml(cfg);
  }

  function pageDaerah() {
    const p = STATS.provinces;
    const top = p.rows[0];
    const restShare = 100 - 72.16;
    const hbar = {
      id: "dae-hbar", title: "10 provinsi terpadat, 2024",
      sub: "Penduduk per provinsi (jiwa), diurutkan menurun. Jawa Barat paling atas. Arahkan kursor ke batang untuk melihat pangsa nasional.",
      latest: "10 provinsi teratas: <b>203.205.200 jiwa (72,16%)</b> dari total nasional BPS 281.603.800 jiwa",
      dataTable: V.chartDataTable(
        [{ label: "Peringkat", num: true }, { label: "Provinsi" }, { label: "Penduduk 2024 (jiwa)", num: true }, { label: "Pangsa (%)", num: true }],
        p.rows.map((r) => [r.rank, V.esc(r.name), V.fmtInt(r.pop), V.fmtNum(r.share, 2)])),
    };
    const share = {
      id: "dae-share", title: "Konsentrasi penduduk",
      sub: "Pangsa 10 provinsi teratas dibanding 28 provinsi lainnya (total nasional BPS, Juni 2024)",
      yLabel: "Pangsa penduduk (%)",
      latest: "10 provinsi teratas <b>72,16%</b> &middot; 28 provinsi lainnya <b>27,84%</b>",
    };
    tables["dae-prov"] = {
      cfg: {
        id: "dae-prov",
        columns: [
          { key: "rank", label: "Peringkat", num: true },
          { key: "name", label: "Provinsi" },
          { key: "pop", label: "Penduduk 2024 (jiwa)", num: true },
          { key: "share", label: "Pangsa nasional (%)", num: true },
        ],
        rowHtml: null,
      },
      sortKey: "rank", sortDir: 1,
    };
    // rowHtml dipakai ulang oleh rerenderProvTable; simpan di cfg.
    tables["dae-prov"].cfg.rowHtml = (r) => "<tr><td class=\"num\">" + r.rank + "</td><td><strong>" +
      V.esc(r.name) + '</strong></td><td class="num">' + V.fmtInt(r.pop) + '</td><td class="num">' +
      V.fmtNum(r.share, 2) + "%</td></tr>";
    tables["dae-prov"].cfg.emptyText = "Tidak ada provinsi yang cocok dengan filter.";
    tables["dae-prov"].cfg.caption = "10 provinsi terpadat 2024 (BPS). Klik header untuk mengurutkan; ketik di kolom filter untuk mencari nama provinsi.";

    const kpi = (label, value, delta, year) =>
      '<article class="kpi"><div class="kpi-label">' + V.esc(label) + "</div>" +
      '<div class="kpi-value">' + value + "</div>" +
      '<div class="kpi-delta">' + delta + "</div>" +
      '<div class="kpi-year">' + year + "</div></article>";

    const html =
      head("Daerah", "Penduduk per provinsi 2024 menurut BPS. Tiga provinsi di Jawa — Jawa Barat, Jawa Timur, " +
        "dan Jawa Tengah — menampung hampir setengah penduduk Indonesia.") +
      '<section class="kpi-row cols-3" aria-label="Indikator daerah kunci">' +
      kpi("Total nasional (BPS, Juni 2024)", "281,60 <span class=\"unit\">jt jiwa</span>",
        "<b>281.603.800 jiwa</b>", "Proyeksi interim BPS 2024") +
      kpi("10 provinsi teratas", "203,21 <span class=\"unit\">jt jiwa</span>",
        "<b>72,16%</b> dari total nasional", "Jumlah 10 provinsi teratas") +
      kpi("Provinsi terpadat: Jawa Barat", "50,35 <span class=\"unit\">jt jiwa</span>",
        "<b>17,88%</b> dari total nasional", "Peringkat 1 dari 38 provinsi") +
      "</section>" +
      mountChart(hbar, () => V.hbarChart({ title: hbar.title, sub: hbar.sub, rows: p.rows })) +
      mountChart(share, () => V.catBarChart({
        title: share.title, sub: share.sub, yLabel: share.yLabel,
        labels: ["10 provinsi teratas", "28 provinsi lainnya"],
        subLabels: ["203.205.200 jiwa", "78.398.600 jiwa"],
        values: [72.16, restShare],
        classes: ["bar-main", "bar-pos"],
        full: (v) => V.fmtNum(v, 2) + "% dari total nasional BPS",
      })) +
      '<div class="controls"><label for="prov-filter">Filter provinsi:</label>' +
      '<input type="search" id="prov-filter" placeholder="Ketik nama provinsi, mis. Jawa…" aria-label="Filter provinsi berdasarkan nama" value="' +
      V.esc(provFilter) + '">' +
      '<button type="button" id="prov-reset">Reset</button></div>' +
      '<div id="wrap-dae-prov">' + provTableHtml() + "</div>" +
      '<p class="note"><strong>Catatan metode.</strong> Proyeksi interim BPS pertengahan tahun (Juni) 2024. ' +
      "Total nasional BPS (281,60 jt) berbeda dari estimasi World Bank 2024 (283,49 jt) karena perbedaan metode " +
      "dan tanggal acuan — jangan bandingkan langsung. Angka provinsi dihitung dari publikasi BPS dalam ribu jiwa.</p>" +
      '<div class="sources"><h2>Sumber &amp; metodologi</h2><p>BPS, <em>Statistik Indonesia 2025</em> — ' +
      'Hasil Proyeksi Penduduk Interim 2020–2023 (pertengahan tahun/Juni 2024). ' +
      '<a href="https://www.bps.go.id/id/publication/2025/02/28/Statistik-Indonesia-2025" target="_blank" rel="noopener">Publikasi BPS</a>. ' +
      "Data diperbarui 2026-11-28.</p></div>";
    return html;
  }

  /* ================= BANDING (v3) ================= */
  /* Indonesia vs 4 negara ASEAN pada indikator WDI yang sama, 2015-2024.
     Data: STATS.peers (diambil dari API WDI 2026-11-29, 360 nilai, 0 kosong). */
  const PEER_COUNTRIES = [
    { code: "IDN", name: "Indonesia" },
    { code: "MYS", name: "Malaysia" },
    { code: "THA", name: "Thailand" },
    { code: "VNM", name: "Vietnam" },
    { code: "PHL", name: "Filipina" },
  ];
  const PEER_COLORS = [V.COLORS[0], V.COLORS[1], V.COLORS[2], V.COLORS[3], V.COLORS[4]];
  const PEER_IND_IDS = ["population", "gdp_per_capita", "gdp_growth", "inflation",
    "unemployment", "life_expectancy", "internet_users", "urban_population", "co2_per_capita"];
  let bandInd = "gdp_per_capita"; // indikator yang sedang dibandingkan

  function peerInd(id) { return STATS.peers.indicators[id]; }
  /* Nilai satu negara untuk satu indikator (Indonesia dari indicators, sisanya dari peers). */
  function peerVal(code, id, yearIdx) {
    if (code === "IDN") return vals(id)[yearIdx];
    return STATS.peers.indicators[id].values[code][yearIdx];
  }
  /* Peringkat satu negara di antara 5 negara pada tahun indeks tertentu (1 = nilai tertinggi). */
  function peerRank(code, id, yearIdx) {
    const v = peerVal(code, id, yearIdx);
    let rank = 1;
    PEER_COUNTRIES.forEach((c) => { if (peerVal(c.code, id, yearIdx) > v) rank += 1; });
    return rank;
  }
  /* Format tampilan per indikator untuk grafik batang (nilai dibagi bila perlu). */
  const PEER_BAR = {
    population: { div: 1e6, unit: "juta jiwa", dec: 1, full: (v) => V.fmtInt(v) + " jiwa" },
    gdp_per_capita: { div: 1, unit: "US$", dec: 0, full: (v) => "US$ " + V.fmtNum(v, 2) },
    gdp_growth: { div: 1, unit: "% per tahun", dec: 2, full: (v) => V.fmtNum(v, 2) + "% per tahun" },
    inflation: { div: 1, unit: "% per tahun", dec: 2, full: (v) => V.fmtNum(v, 2) + "% per tahun" },
    unemployment: { div: 1, unit: "% angkatan kerja", dec: 2, full: (v) => V.fmtNum(v, 2) + "% angkatan kerja" },
    life_expectancy: { div: 1, unit: "tahun", dec: 2, full: (v) => V.fmtNum(v, 2) + " tahun" },
    internet_users: { div: 1, unit: "% populasi", dec: 2, full: (v) => V.fmtNum(v, 2) + "% populasi" },
    urban_population: { div: 1, unit: "% total populasi", dec: 2, full: (v) => V.fmtNum(v, 2) + "% total populasi" },
    co2_per_capita: { div: 1, unit: "t CO2e/kapita", dec: 2, full: (v) => V.fmtNum(v, 2) + " t CO2e/kapita" },
  };

  function peerSourceList(ids) {
    let h = '<div class="sources"><h2>Sumber &amp; metodologi</h2><p>Angka perbandingan berasal dari World Bank WDI (diakses 2026-11-29), kode yang sama untuk kelima negara:</p><ul>';
    ids.forEach((id) => {
      const ind = peerInd(id);
      h += "<li><strong>" + V.esc(ind.name) + "</strong> (" + V.esc(ind.wdi) + ") — " +
        '<a href="' + V.esc(ind.page) + '" target="_blank" rel="noopener">halaman indikator World Bank</a> &middot; ' +
        '<a href="' + V.esc(ind.api) + '" target="_blank" rel="noopener">API WDI 2015–2024 (4 negara)</a></li>';
    });
    return h + "</ul><p>Data diperbarui 2026-11-29. Nilai ditampilkan dengan pemisah ribuan Indonesia (titik) dan desimal koma; angka mentah tidak dibulatkan di data.</p></div>";
  }

  function pageBanding() {
    const id = bandInd;
    const ind = peerInd(id);
    const bar = PEER_BAR[id];
    const lastIdx = STATS.years.length - 1;
    // Nama tampilan: nama indikator sudah mengandung satuan dalam kurung
    // ("PDB per kapita (US$ saat ini)") — jangan tambah satuan lagi di situ.
    const dispName = ind.name.indexOf("(") >= 0 ? ind.name : ind.name + " (" + bar.unit + ")";

    const rankCard = (indId, label) => {
      const r = peerRank("IDN", indId, lastIdx);
      const v = peerVal("IDN", indId, lastIdx);
      return '<article class="kpi"><div class="kpi-label">' + V.esc(label) + "</div>" +
        '<div class="kpi-value">#' + r + ' <span class="unit">dari 5 negara</span></div>' +
        '<div class="kpi-delta">Indonesia 2024: <b>' + V.esc(PEER_BAR[indId].full(v)) + "</b></div>" +
        '<div class="kpi-year">Peringkat dihitung dari nilai 2024, tertinggi = 1</div></article>';
    };

    const switcher = '<div class="controls band-switch" role="group" aria-label="Pilih indikator yang dibandingkan">' +
      "<span><strong>Indikator:</strong></span>" +
      PEER_IND_IDS.map((i) =>
        '<button type="button" data-band-ind="' + i + '"' + (i === id ? ' class="active" aria-pressed="true"' : "") + ">" +
        V.esc(peerInd(i).name) + "</button>").join("") + "</div>";

    const bar2024 = {
      id: "bd-bar", title: "Nilai 2024: " + ind.name,
      sub: dispName + ", 2024 — lima negara ASEAN. Indonesia berwarna merah.",
      yLabel: dispName,
      latest: "Indonesia 2024: <b>" + V.esc(bar.full(peerVal("IDN", id, lastIdx))) + "</b> &middot; peringkat <b>#" + peerRank("IDN", id, lastIdx) + "</b> dari 5 negara",
    };
    const trend = {
      id: "bd-trend", title: "Tren 2015–2024: " + ind.name,
      sub: dispName + ", 2015–2024 — lima negara ASEAN. Klik legenda untuk menyembunyikan seri.",
      yLabelLeft: dispName,
      compactLeft: id === "population",
      series: PEER_COUNTRIES.map((c, k) => ({
        id: c.code, label: c.name, color: PEER_COLORS[k],
        values: STATS.years.map((y, i) => peerVal(c.code, id, i)),
        axis: "left", dashed: c.code !== "IDN", on: true,
        full: (v) => bar.full(v),
      })),
      latest: "2015→2024 Indonesia: <b>" + V.esc(bar.full(peerVal("IDN", id, 0))) + "</b> → <b>" + V.esc(bar.full(peerVal("IDN", id, lastIdx))) + "</b>",
      dataTable: V.chartDataTable(
        [{ label: "Tahun", num: true }].concat(PEER_COUNTRIES.map((c) => ({ label: c.name + " (" + bar.unit + ")", num: true }))),
        STATS.years.map((y, i) => [y].concat(PEER_COUNTRIES.map((c) => V.fmtNum(peerVal(c.code, id, i) / bar.div, bar.dec))))),
    };

    const rows = PEER_COUNTRIES.map((c) => {
      const v = peerVal(c.code, id, lastIdx);
      const first = peerVal(c.code, id, 0);
      const isPct = ["gdp_growth", "inflation", "unemployment", "urban_population", "internet_users"].indexOf(id) >= 0;
      return {
        country: c.name, code: c.code, value: v, valueText: bar.full(v),
        rank: peerRank(c.code, id, lastIdx),
        change: isPct ? v - first : ((v - first) / Math.abs(first)) * 100,
        changeText: isPct ? V.signed(v - first, 2) + " poin" : V.signed(((v - first) / Math.abs(first)) * 100, 1) + "%",
      };
    });
    const table = tableWrap({
      id: "bd-table",
      caption: "Perbandingan 2024 — " + dispName + " di lima negara ASEAN. Klik header untuk mengurutkan.",
      columns: [
        { key: "country", label: "Negara" },
        { key: "value", label: "Nilai 2024 (" + bar.unit + ")", num: true },
        { key: "rank", label: "Peringkat", num: true },
        { key: "change", label: "Perubahan 2015→2024", num: true },
      ],
      rows: V.sortRows(rows, "rank", 1), sortKey: "rank", sortDir: 1,
      rowHtml: (r) => "<tr><td><strong>" + V.esc(r.country) + "</strong>" + (r.code === "IDN" ? ' <span class="tag-idn">Tuan rumah</span>' : "") +
        '</td><td class="num">' + V.esc(r.valueText) + '</td><td class="num">' + r.rank + '</td><td class="num">' + r.changeText + "</td></tr>",
    });

    const html =
      head("Bandingkan dengan Tetangga ASEAN", "Indonesia di samping Malaysia, Thailand, Vietnam, " +
        "dan Filipina — indikator World Bank yang sama, 2015–2024. Pilih indikator di bawah untuk mengganti grafik dan tabel.") +
      '<section class="kpi-row" aria-label="Peringkat Indonesia di antara 5 negara">' +
      rankCard("population", "Populasi — peringkat Indonesia") +
      rankCard("gdp_per_capita", "PDB per kapita — peringkat Indonesia") +
      rankCard("life_expectancy", "Harapan hidup — peringkat Indonesia") +
      rankCard("internet_users", "Pengguna internet — peringkat Indonesia") +
      "</section>" +
      switcher +
      mountChart(bar2024, () => V.catBarChart({
        title: bar2024.title, sub: bar2024.sub, yLabel: bar2024.yLabel,
        labels: PEER_COUNTRIES.map((c) => c.name),
        subLabels: PEER_COUNTRIES.map((c) => V.fmtNum(peerVal(c.code, id, lastIdx) / bar.div, bar.dec) + " " + bar.unit),
        values: PEER_COUNTRIES.map((c) => peerVal(c.code, id, lastIdx) / bar.div),
        fills: PEER_COLORS,
        full: (v) => bar.full(v * bar.div),
      })) +
      mountChart(trend, () => V.lineChart(trend)) +
      "<h2>Tabel perbandingan 2024</h2>" + table +
      '<p class="note"><strong>Catatan metode.</strong> Semua negara memakai kode WDI yang sama untuk tiap indikator, ' +
      "sehingga angkanya sebanding. Garis kemiskinan nasional (SI.POV.NAHC) tidak dibandingkan karena definisi " +
      "garis kemiskinan berbeda di tiap negara. Peringkat dihitung dari nilai 2024: 1 = nilai tertinggi.</p>" +
      peerSourceList(PEER_IND_IDS);
    return html;
  }

  /* ================= ROUTER ================= */
  const pages = {
    overview: pageOverview,
    ekonomi: pageEkonomi,
    masyarakat: pageMasyarakat,
    daerah: pageDaerah,
    banding: pageBanding,
  };

  function currentRoute() {
    const h = window.location.hash.replace(/^#\/?/, "");
    return pages[h] ? h : "overview";
  }

  function render() {
    const route = currentRoute();
    charts = {};
    tables = {};
    if (route !== "daerah") provFilter = "";
    app.innerHTML = pages[route]();
    navLinks.forEach((a) => {
      if (a.getAttribute("data-route") === route) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }

  /* Toggle seri: checkbox legenda -> render ulang grafik; minimal 1 seri aktif. */
  app.addEventListener("change", (e) => {
    const box = e.target;
    if (box.matches('input[type="checkbox"][data-chart]')) {
      const entry = charts[box.getAttribute("data-chart")];
      if (!entry) return;
      const idx = Number(box.getAttribute("data-series"));
      const series = entry.series;
      const turningOff = !box.checked;
      const activeCount = series.filter((s) => s.on !== false).length;
      if (turningOff && activeCount <= 1 && !entry.baseOn) {
        box.checked = true; // minimal satu seri harus tetap aktif
        return;
      }
      series[idx].on = box.checked;
      if (series[idx]._lineRef) series[idx]._lineRef.on = box.checked;
      const slot = app.querySelector('[data-chart-slot="' + box.getAttribute("data-chart") + '"]');
      if (slot) slot.innerHTML = entry.render();
    }
  });

  /* Sort tabel: klik header kolom. */
  app.addEventListener("click", (e) => {
    const th = e.target.closest("th[data-sort]");
    if (!th) return;
    const table = th.closest("table");
    if (!table || !table.id) return;
    const id = table.id;
    const t = tables[id];
    if (!t) return;
    const key = th.getAttribute("data-sort");
    if (t.sortKey === key) t.sortDir = -t.sortDir;
    else { t.sortKey = key; t.sortDir = 1; }
    if (id === "dae-prov") rerenderProvTable();
    else rerenderTable(id);
  });

  /* Filter provinsi. */
  app.addEventListener("input", (e) => {
    if (e.target.id === "prov-filter") {
      provFilter = e.target.value;
      rerenderProvTable();
    }
  });
  app.addEventListener("click", (e) => {
    if (e.target.id === "prov-reset") {
      provFilter = "";
      const input = document.getElementById("prov-filter");
      if (input) input.value = "";
      rerenderProvTable();
      if (input) input.focus();
    }
  });

  /* Pemilih indikator halaman Banding: ganti indikator lalu render ulang halaman. */
  app.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-band-ind]");
    if (!btn) return;
    const y = window.scrollY;
    bandInd = btn.getAttribute("data-band-ind");
    render();
    window.scrollTo(0, y);
  });

  window.addEventListener("hashchange", render);
  render();
})();
