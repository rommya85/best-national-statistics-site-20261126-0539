// main.ts — penyerahan entri "Indonesia dalam Angka".
//
// Menyalin app/ dan screenshots/ dari repositori ini ke direktori keluaran
// (/output, atau MAKEFUN_OUTPUT_DIR di luar grader) lalu menulis
// /output/dossier.json dengan buildDossier dari vendor/makefun-frontend.ts.
//
// Hanya memakai standard library Node 22: node:fs dan node:path untuk
// penyalinan, dan dossier library dari kit untuk dossier.json. Tidak ada
// dependensi, tidak ada jam, tidak ada acak — dua kali jalan menghasilkan
// keluaran yang sama selama isi app/ dan screenshots/ sama.
//
// Cara jalan:
//   node main.ts
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
//
// Izin berkas keluaran dibuat terbuka untuk dibaca semua orang (0644 untuk
// berkas, 0755 untuk direktori), karena make.fun mengumpulkan keluaran
// sebagai pengguna lain.

import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const REPO_ROOT = resolve(import.meta.dirname);
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

// Batas yang dipakai scorer untuk dossier (lihat kit: gate dossier_matches).
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 3, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function copyTreeIntoOutput(): void {
  // Mulai dari direktori keluaran yang bersih, supaya tidak ada sisa run lama.
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });

  for (const name of ["app", "screenshots"]) {
    const from = join(REPO_ROOT, name);
    const to = join(OUT_DIR, name);
    if (!existsSync(from) || !statSync(from).isDirectory()) {
      throw new Error("missing directory in repository: " + name + "/");
    }
    cpSync(from, to, { recursive: true });
  }
}

function relaxPermissions(dir: string): void {
  // Setiap berkas 0644 dan setiap direktori 0755 di bawah keluaran.
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (lstatSync(p).isDirectory()) {
      chmodSync(p, 0o755);
      relaxPermissions(p);
    } else {
      chmodSync(p, 0o644);
    }
  }
}

function main(): void {
  copyTreeIntoOutput();

  const dossierPath = join(OUT_DIR, "dossier.json");
  writeFileSync(dossierPath, buildDossier(OUT_DIR, DOSSIER_CAPS));

  chmodSync(OUT_DIR, 0o755);
  relaxPermissions(OUT_DIR);

  console.log("wrote " + OUT_DIR + "/dossier.json");
}

main();
