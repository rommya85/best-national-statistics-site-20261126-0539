// main.ts — penyerahan entri v3 "Indonesia dalam Angka" (Bandingkan).
//
// Menyalin app/ dan screenshots/ dari repositori ini ke direktori keluaran
// (/output, atau MAKEFUN_OUTPUT_DIR di luar grader) lalu menulis
// /output/dossier.json dengan buildDossier dari vendor/makefun-frontend.ts.
//
// Hanya standard library Node 22. Tidak ada jam, tidak ada acak — dua kali
// jalan menghasilkan keluaran yang sama selama isi app/ dan screenshots/ sama.
//
// Berbeda dari v2: program ini TIDAK PERNAH memanggil chmod, dan TIDAK PERNAH
// menghapus direktori keluaran itu sendiri. Izin berkas keluaran dijaga lewat
// umask 022 (berkas baru 0644, direktori baru 0755). Menghapus direktori
// keluaran butuh izin tulis di direktori induknya — direktori harness
// (milik root, mode 777) bisa ditulis isinya tapi tidak bisa dihapus oleh
// pengguna grader, jadi di sini yang dibersihkan hanya ISINYA.
//
// Cara jalan:
//   node main.ts
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

process.umask(0o022);

const REPO_ROOT = fileURLToPath(new URL(".", import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Batas yang dipakai scorer untuk dossier (lihat kit: gate dossier_matches).
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 3, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function prepareOutput(): void {
  // Bersihkan ISI direktori keluaran, bukan direktorinya sendiri.
  // Direktori harness (milik root, mode 777) isinya bisa ditulis dan dihapus
  // oleh pengguna ini, tapi direktorinya sendiri tidak bisa dihapus —
  // menghapus direktori butuh izin tulis di direktori induknya.
  mkdirSync(OUT_DIR, { recursive: true });
  for (const entry of readdirSync(OUT_DIR)) {
    rmSync(join(OUT_DIR, entry), { recursive: true, force: true });
  }
}

function copyEntry(): void {
  for (const name of ["app", "screenshots"]) {
    const from = join(REPO_ROOT, name);
    const to = join(OUT_DIR, name);
    if (!existsSync(from) || !statSync(from).isDirectory()) {
      throw new Error("missing directory in repository: " + name + "/");
    }
    cpSync(from, to, { recursive: true });
  }
}

function writeDossier(): number {
  const text = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUT_DIR, "dossier.json"), text);
  return text.length;
}

prepareOutput();
copyEntry();
const bytes = writeDossier();
const shots = readdirSync(join(OUT_DIR, "screenshots")).length;
console.log("wrote " + join(OUT_DIR, "dossier.json") + " (" + bytes + " bytes, " + shots + " screenshots)");
