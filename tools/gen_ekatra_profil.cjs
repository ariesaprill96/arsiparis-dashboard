/* Menyusun assets/ekatra/profil.json untuk Beranda dari berkas data yang sudah ada.
 * Jalankan ulang setiap assets/data_bkn_profil.js diperbarui:  node tools/gen_ekatra_profil.cjs
 * Isi: per instansi BKN [PNS, PPPK, jumlah usia, [mencapai batas usia pensiun tahun ke-0..5]].
 * usia: <25, 25-29, ... 60+. didik: urutan meta.tp.
 * Nama singkat dan nilai pengawasan (kunci: nama di Daftar Tujuan Surat) dipertahankan dari berkas lama. */
const fs = require('fs'), A = __dirname + '/../assets/', F = A + 'ekatra/profil.json';
global.window = {}; require(A + 'data_bkn_profil.js');
const P = window.BKN_PROFIL, c = P.c, lama = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {};
const o = P.inst.map(() => [0, 0, 0, [0, 0, 0, 0, 0, 0]]);
c.i.forEach((x, m) => { const r = o[x]; r[c.p[m] ? 1 : 0]++; r[2] += c.u[m]; const y = P.meta.bup[c.j[m]] - c.u[m]; if (y <= 5) r[3][Math.max(0, y)]++; });
const U = [25, 30, 35, 40, 45, 50, 55, 60, 999], usia = U.map(() => 0), didik = P.meta.tp.map(() => 0);
c.u.forEach(u => usia[U.findIndex(z => u < z)]++); c.t.forEach(t => { if (didik[t] != null) didik[t]++; });
fs.writeFileSync(F, JSON.stringify({ periode: P.meta.periode, tahun: P.meta.tahun, jumlah: P.meta.jumlah, usia, didik,
  inst: Object.fromEntries(P.inst.map((n, i) => [n, o[i]])), singkat: lama.singkat || {}, nhp: lama.nhp || {} }));
console.log('profil.json:', P.inst.length, 'instansi,', P.meta.jumlah, 'arsiparis,', P.meta.periode);
