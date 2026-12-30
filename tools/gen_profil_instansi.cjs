/* Menyusun assets/profil_instansi.json untuk panel rincian instansi di dashboard.
 * Jalankan ulang setiap assets/data_bkn_profil.js diperbarui:  node tools/gen_profil_instansi.cjs
 * Hanya jumlah per instansi, tanpa data per orang.
 * Per instansi BKN: [PNS, PPPK, jumlah usia, [batas usia pensiun tahun ke-0..5], [kelompok usia], [tingkat pendidikan]]. */
const fs = require('fs'), A = __dirname + '/../assets/';
global.window = {}; require(A + 'data_bkn_profil.js');
const P = window.BKN_PROFIL, c = P.c, U = [30, 35, 40, 45, 50, 55, 999];
const o = P.inst.map(() => [0, 0, 0, Array(6).fill(0), U.map(() => 0), P.meta.tp.map(() => 0)]);
c.i.forEach((x, m) => {
  const r = o[x], u = c.u[m], y = P.meta.bup[c.j[m]] - u;
  r[c.p[m] ? 1 : 0]++; r[2] += u; if (y <= 5) r[3][Math.max(0, y)]++;
  r[4][U.findIndex(z => u < z)]++; if (r[5][c.t[m]] != null) r[5][c.t[m]]++;
});
fs.writeFileSync(A + 'profil_instansi.json', JSON.stringify({ periode: P.meta.periode, tahun: P.meta.tahun,
  usia: ['<30', '30–34', '35–39', '40–44', '45–49', '50–54', '55+'], didik: P.meta.tp,
  inst: Object.fromEntries(P.inst.map((n, i) => [n, o[i]])) }));
console.log(P.inst.length, 'instansi,', c.i.length, 'arsiparis,', P.meta.periode);
