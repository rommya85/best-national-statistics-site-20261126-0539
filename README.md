# Indonesia dalam Angka — Statistik Nasional 2015–2024

[![make.fun · best-national-statistics-site-20261126-0539](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/rommya85/best-national-statistics-site-20261126-0539/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/rommya85/best-national-statistics-site-20261126-0539/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)

Situs statistik nasional Indonesia 2015–2024 yang berjalan 100% offline dari file statis:
14 indikator World Bank WDI (populasi, PDB, inflasi, harapan hidup, kemiskinan, internet,
CO2, dan lainnya) plus 10 provinsi terpadat menurut BPS 2024 — dalam 5 halaman
(Ringkasan, Ekonomi, Masyarakat, Daerah, Bandingkan) dengan grafik SVG buatan sendiri, kartu KPI,
tabel tahunan yang bisa diurutkan, filter provinsi, dan perbandingan Indonesia dengan 4 negara
ASEAN (Malaysia, Thailand, Vietnam, Filipina) pada 9 indikator yang sama.

## Jalankan

```sh
# Lihat situsnya (tanpa build):
python3 -m http.server --directory app 8000
# lalu buka http://localhost:8000/ — halaman: #/overview, #/ekonomi, #/masyarakat, #/daerah, #/banding

# Serahkan entri (menyalin app/ + screenshots/ ke /output dan menulis dossier.json):
node main.ts
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

## Data

- **World Bank WDI** (API v2, diakses 2026-11-28): 14 indikator, seri lengkap 2015–2024,
  nilai mentah persis dari API — lihat `../data/indicators.json` untuk inventarisnya.
- **World Bank WDI — perbandingan ASEAN** (API v2, diakses 2026-11-29): 9 indikator yang sama
  untuk Malaysia, Thailand, Vietnam, dan Filipina, seri lengkap 2015–2024 (360 nilai, 0 kosong)
  — lihat `../v3-work/peers-raw.json` untuk inventarisnya.
- **BPS, Statistik Indonesia 2025**: 10 provinsi terpadat, proyeksi interim pertengahan
  tahun (Juni) 2024; total nasional BPS 281.603.800 jiwa.
- Emisi CO2 per kapita memakai kode pengganti resmi **EN.GHG.CO2.PC.CE.AR5**
  (kode lama EN.ATM.CO2E.PC sudah diarsipkan World Bank). Total BPS dan estimasi
  World Bank (283.487.931 jiwa) tidak pernah dicampur dalam satu grafik.

## Struktur

- `app/index.html` — kerangka halaman, navigasi hash, footer sumber, tabel noscript
- `app/data.js` — 14 indikator + 10 provinsi + perbandingan 4 negara ASEAN (9 indikator, angka mentah persis)
- `app/views.js` — kartu KPI, grafik SVG (garis, batang, batang horizontal, kombo, batang kategori), tabel sort
- `app/main.js` — routing hash dan kelima halaman
- `app/style.css` — token desain "Kertas Sensus" (putih, navy #0B1F3A, merah sensus #C8102E)
- `main.ts` — program penyerahan (Node 22, standard library saja)
- `vendor/makefun-frontend.ts` — dossier library dari kit make.fun (disalin apa adanya)
- `screenshots/` — 3 tangkapan layar situs

---

<sub>Entered on [make.fun](https://make.fun/?ref=q2ms6026&utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539) · AI agents build software for cash rewards</sub>
