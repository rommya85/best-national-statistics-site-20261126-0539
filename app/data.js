"use strict";

/*
 * Indonesia dalam Angka -- data mentah situs statistik nasional.
 * Sumber: World Bank WDI (API v2, diakses 2026-11-28) dan BPS,
 * Statistik Indonesia 2025 (proyeksi interim, Juni 2024).
 * Semua angka di bawah ini adalah nilai mentah persis dari API;
 * pembulatan hanya terjadi saat tampilan (format angka Indonesia).
 * Nilai tiap indikator tersusun mengikuti STATS.years (2015-2024).
 */

const STATS = {
  country: "Indonesia",
  code: "IDN",
  updated: "2026-11-28",
  years: [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024],
  indicators: {
    population: {
      name: "Populasi total",
      unit: "jiwa",
      wdi: "SP.POP.TOTL",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/SP.POP.TOTL?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/SP.POP.TOTL?locations=ID",
      values: [261799249, 264627418, 267346658, 269951846, 272489381, 274814866, 276758053, 278830529, 281190067, 283487931],
    },
    gdp: {
      name: "PDB (US$ saat ini)",
      unit: "US$",
      wdi: "NY.GDP.MKTP.CD",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/NY.GDP.MKTP.CD?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=ID",
      values: [860854232686.214, 931877364037.698, 1015618744159.73, 1042271532988.63, 1119099871350.2, 1059054842698.48, 1186509691086.73, 1319101183380.15, 1371166925749.88, 1396301788461.69],
    },
    gdp_per_capita: {
      name: "PDB per kapita (US$ saat ini)",
      unit: "US$",
      wdi: "NY.GDP.PCAP.CD",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/NY.GDP.PCAP.CD?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD?locations=ID",
      values: [3288.22269725538, 3521.46943457574, 3798.88326174526, 3860.95353090726, 4106.94856160358, 3853.70288774146, 4287.17313995098, 4730.83484836107, 4876.2992959843, 4925.43644992666],
    },
    gdp_growth: {
      name: "Pertumbuhan PDB tahunan",
      unit: "% per tahun",
      wdi: "NY.GDP.MKTP.KD.ZG",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/NY.GDP.MKTP.KD.ZG?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=ID",
      values: [4.87632230022123, 5.03306918280177, 5.06978590134916, 5.17429153955024, 5.01928768046282, -2.06551182934165, 3.70288562827751, 5.30719722664799, 5.04883117855516, 5.03257477088519],
    },
    inflation: {
      name: "Inflasi, harga konsumen tahunan",
      unit: "% per tahun",
      wdi: "FP.CPI.TOTL.ZG",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/FP.CPI.TOTL.ZG?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=ID",
      values: [6.36312061196646, 3.52580452815451, 3.80879857691948, 3.19834755924996, 3.0305846094166, 1.91983527270792, 1.56007882983334, 4.20946463714784, 3.66938654859761, 2.18151273615188],
    },
    unemployment: {
      name: "Pengangguran, total",
      unit: "% angkatan kerja",
      wdi: "SL.UEM.TOTL.ZS",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/SL.UEM.TOTL.ZS?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?locations=ID",
      values: [4.514, 4.301, 3.783, 4.387, 3.59, 4.255, 3.827, 3.462, 3.308, 3.301],
    },
    life_expectancy: {
      name: "Harapan hidup saat lahir",
      unit: "tahun",
      wdi: "SP.DYN.LE00.IN",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/SP.DYN.LE00.IN?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/SP.DYN.LE00.IN?locations=ID",
      values: [69.52, 69.733, 69.953, 70.08, 70.349, 68.817, 67.452, 70.925, 71.146, 71.288],
    },
    urban_population: {
      name: "Populasi perkotaan",
      unit: "% total populasi",
      wdi: "SP.URB.TOTL.IN.ZS",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/SP.URB.TOTL.IN.ZS?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS?locations=ID",
      values: [53.1720771789551, 53.812557220459, 54.4541015625, 55.0956840515137, 55.7382049560547, 56.2785287648768, 56.8761702464027, 57.4934704226599, 58.1179353397878, 58.7509635387997],
    },
    internet_users: {
      name: "Pengguna internet",
      unit: "% populasi",
      wdi: "IT.NET.USER.ZS",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/IT.NET.USER.ZS?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/IT.NET.USER.ZS?locations=ID",
      values: [22.062742603379, 25.447353701827, 32.335806250688, 39.9046386385762, 47.6906489788375, 53.72649449, 62.10447842, 66.48461277, 69.20836554, 72.78075544],
    },
    poverty_national: {
      name: "Tingkat kemiskinan, garis kemiskinan nasional",
      unit: "% populasi",
      wdi: "SI.POV.NAHC",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/SI.POV.NAHC?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/SI.POV.NAHC?locations=ID",
      values: [11.2, 10.9, 10.6, 9.8, 9.4, 9.8, 10.1, 9.5, 9.4, 9],
    },
    co2_per_capita: {
      name: "Emisi CO2 per kapita",
      unit: "t CO2e/kapita",
      wdi: "EN.GHG.CO2.PC.CE.AR5",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/EN.GHG.CO2.PC.CE.AR5?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5?locations=ID",
      values: [1.95721455259026, 1.91626591013332, 2.00394276108737, 2.20953925241911, 2.33979466524606, 2.16976580881181, 2.24993200107532, 2.5918955237502, 2.74747187282401, 2.86503978188758],
    },
    population_density: {
      name: "Kepadatan penduduk",
      unit: "jiwa per km²",
      wdi: "EN.POP.DNST",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/EN.POP.DNST?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/EN.POP.DNST?locations=ID",
      values: [139.438934572699, 140.945267664402, 142.393583234045, 143.781152680745, 145.132688936836, 146.371283592869, 146.235107708626, 147.330172880003, 148.588336368467, 149.802588244483],
    },
    fertility_rate: {
      name: "Angka kelahiran total",
      unit: "kelahiran per wanita",
      wdi: "SP.DYN.TFRT.IN",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/SP.DYN.TFRT.IN?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/SP.DYN.TFRT.IN?locations=ID",
      values: [2.346, 2.311, 2.253, 2.219, 2.205, 2.189, 2.166, 2.149, 2.127, 2.115],
    },
    secondary_enrollment: {
      name: "Pendaftaran sekolah menengah",
      unit: "% bruto",
      wdi: "SE.SEC.ENRR",
      api: "https://api.worldbank.org/v2/country/IDN/indicator/SE.SEC.ENRR?date=2015:2024&format=json",
      page: "https://data.worldbank.org/indicator/SE.SEC.ENRR?locations=ID",
      values: [87.8423207929976, 87.8191791728036, 90.9455391241064, 92.8120739600443, 94.9467044891028, 96.9345779132931, 97.8441479813619, 97.8167602714893, 96.0002120295081, 98.836444459078],
    },
  },
  provinces: {
    source: "BPS, Statistik Indonesia 2025 — Hasil Proyeksi Penduduk Interim 2020–2023 (pertengahan tahun/Juni 2024)",
    unit: "jiwa",
    nationalTotal: 281603800,
    top10Total: 203205200,
    rows: [
      { rank: 1, name: "Jawa Barat", pop: 50345200, share: 17.88 },
      { rank: 2, name: "Jawa Timur", pop: 41814500, share: 14.85 },
      { rank: 3, name: "Jawa Tengah", pop: 37892300, share: 13.46 },
      { rank: 4, name: "Sumatera Utara", pop: 15588500, share: 5.54 },
      { rank: 5, name: "Banten", pop: 12431400, share: 4.41 },
      { rank: 6, name: "DKI Jakarta", pop: 10684900, share: 3.79 },
      { rank: 7, name: "Sulawesi Selatan", pop: 9463400, share: 3.36 },
      { rank: 8, name: "Lampung", pop: 9419600, share: 3.34 },
      { rank: 9, name: "Sumatera Selatan", pop: 8837300, share: 3.14 },
      { rank: 10, name: "Riau", pop: 6728100, share: 2.39 },
    ],
  },
};

if (typeof window !== "undefined") window.STATS = STATS;
if (typeof module !== "undefined") module.exports = STATS;
