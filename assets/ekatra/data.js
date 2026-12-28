/* Data Beranda ekatra.
 * Kebutuhan   : tabel instansi (Supabase), langsung.
 * Ketersediaan: rekap BKN periode terbaru (Supabase), langsung.
 * Kluster     : Daftar Tujuan Surat (assets/referensi_kluster_instansi.js) + padanan yang diatur admin.
 * PNS/PPPK, usia, perkiraan pensiun, pengawasan: assets/ekatra/profil.json (periodenya dicantumkan di halaman). */
(function () {
  'use strict';
  const J = ['terampil', 'mahir', 'penyelia', 'ahli_pertama', 'ahli_muda', 'ahli_madya', 'ahli_utama'];
  const KODE = { A: 'Kementerian', B: 'Alat Negara', C: 'LPNK', D: 'Setjen Lembaga Negara', E: 'Penyiaran Publik', F: 'Lembaga Non Struktural', G: 'Provinsi', H: 'Kabupaten/Kota' };
  // Hanya untuk instansi yang tidak ada di Daftar Tujuan Surat
  const KAT = { 'Kementerian': 'A', 'Alat Negara': 'B', 'Lembaga Pemerintah Non Kementerian': 'C', 'Lembaga Pemerintah Lainnya': 'C', 'Sekretariat Lembaga Negara': 'D', 'Lembaga Penyiaran Publik': 'E', 'Lembaga Non Struktural': 'F', 'Provinsi': 'G', 'Kabupaten/Kota': 'H' };
  const ALIAS = { 'KOTA ACEH BARAT DAYA': 'Kabupaten Aceh Barat Daya', 'KOTA TUBAN': 'Kabupaten Tuban',
    // Berganti menjadi Badan Pengaturan BUMN
    'Kementerian Badan Usaha Milik Negara': 'Badan Pengaturan Badan Usaha Milik Negara' };
  const sum = a => a.reduce((x, y) => x + y, 0);

  // Tanggal surat rekomendasi terakhir yang tertulis di keterangan
  const BLN = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'ag', 'sep', 'okt', 'nov', 'des'];
  function tanggalRek(k) {
    let m, h = null; const re = /rekomendasi(?:(?!rekomendasi|usul|jawaban)[^;])*?(?:(\d{1,2})\s+)?(jan|feb|mar|apr|mei|jun|jul|agu|agt|ags|sep|okt|nov|des)[a-z]*\.?\s+(20\d\d)(?!\d)/gi;
    while ((m = re.exec(k))) h = [+m[3], BLN.findIndex(b => m[2].toLowerCase().startsWith(b)) + 1, +m[1] || 0];
    return h;
  }

  function kunci(s) {
    s = s || ''; if (/^\s*pemerintah aceh\s*$/i.test(s)) s = 'Provinsi Aceh';
    let t = s.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[.,\/\-]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^pemerintah\s+/, '');
    const l = /\b(provinsi|prov)\b/.test(t) ? 'prov' : /\b(kabupaten|kab)\b/.test(t) ? 'kab' : /\bkota\b/.test(t) && !/^ibu/.test(t) && !/ibu kota/.test(t) ? 'kota' : '';
    t = t.replace(/\b(provinsi|kabupaten|kota|kab|prov)\b/g, '').replace(/daerah khusus (ibukota )?jakarta/, 'dki jakarta').replace(/daerah istimewa/, 'di').replace(/\s+/g, ' ').trim();
    return l ? l + ':' + t : t;
  }

  function susun(instansi, rekap, padanan, R, PD, profil) {
    const pb = { ...R.padanan_bkn }, luar = { ...R.luar_daftar };
    (padanan || []).forEach(p => { if (p.nama_ref) { pb[p.nama_bkn] = p.nama_ref; delete luar[p.nama_bkn]; } else if (p.kluster) { luar[p.nama_bkn] = { k: p.kluster }; delete pb[p.nama_bkn]; } });
    const RK = {}, RN = {}; R.daftar.forEach(x => { RK[kunci(x.n)] = x; RN[x.n] = x; });
    const M = new Map(), ambil = (k, d) => { if (!M.has(k)) M.set(k, { b: Array(7).fill(0), a: Array(7).fill(0), bkn: 0, pn: 0, pk: 0, us: 0, pe: null, ...d }); return M.get(k); };
    for (const r of instansi) {
      const al = ALIAS[r.nama], f = RN[pb[al]] || RN[al] || RK[kunci(al)] || RN[PD[r.nama]] || RK[kunci(r.nama)];
      const o = ambil(f ? f.n : r.nama, { asli: r.nama, k: f ? f.k : KAT[r.kategori] || 'C', p: f && f.p || r.provinsi });
      J.forEach((j, i) => o.b[i] += +r[j] || 0);
      if (!o.isi || r.total) { o.isi = 1; o.s = r.status === 'Ada Rekomendasi' ? 1 : 0; o.t = r.tahun || null; o.ket = (r.keterangan || '').replace(/\s+/g, ' ').trim(); }
    }
    const cari = new Map(); M.forEach((o, k) => { cari.set(kunci(k), k); if (!cari.has(kunci(o.asli))) cari.set(kunci(o.asli), k); });
    for (const r of rekap.records) {
      const f = RN[pb[r.nama]] || RK[kunci(r.nama)];
      const k = f ? f.n : cari.get(kunci(r.nama)) || r.nama;
      const l = luar[r.nama], o = ambil(k, { asli: r.nama, k: f ? f.k : l && l.k || 'C', p: f && f.p });
      o.bkn = 1; J.forEach((j, i) => o.a[i] += +r[j] || 0);
      const q = profil.inst[r.nama]; if (q) { o.pn += q[0]; o.pk += q[1]; o.us += q[2]; o.pe = (o.pe || [0, 0, 0, 0, 0, 0]).map((v, i) => v + q[3][i]); }
    }
    const D = [...M].map(([k, o]) => {
      const B = sum(o.b), z = o.s ? tanggalRek(o.ket) : null;
      const kl = KODE[o.k] || 'LPNK', n = /^(Kementerian|Kejaksaan)/.test(k) ? k.replace(/ (RI|Republik Indonesia)$/, '') : k;
      return { n, kl, d: o.k === 'G' || o.k === 'H' ? 1 : 0, p: kl === 'Provinsi' ? k.replace('Provinsi ', '') : kl === 'Kabupaten/Kota' ? o.p : null,
        b: o.b, a: o.a, B, A: sum(o.a), bkn: o.bkn, s: o.s || 0, t: o.t || (z && z[0]) || null, z: z && (!o.t || z[0] === +o.t) ? z : null,
        ds: o.s ? 'rek' : !B ? 'kosong' : /2020/.test(o.ket) ? 'm2020' : 'lain', k: o.ket || '', pn: o.pn, pk: o.pk,
        u: o.pn + o.pk ? +(o.us / (o.pn + o.pk)).toFixed(1) : null, pe: o.pe, h: profil.nhp[n] || null, sg: profil.singkat[n] || null };
    });
    const pakai = new Set();
    D.forEach((r, i) => { r.i = i; let s = r.n.toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); while (pakai.has(s)) s += '-2'; pakai.add(s); r.slug = s; });
    return D;
  }

  const BL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const tgl = s => { const d = new Date(s); return isNaN(d) ? '' : `${d.getDate()} ${BL[d.getMonth()]} ${d.getFullYear()}`; };

  async function muat() {
    const U = window.SUPABASE_URL + '/rest/v1/', H = { apikey: window.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + window.SUPABASE_ANON_KEY };
    const j = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
    const [ins, rek, pad, profil, peta] = await Promise.all([
      j(U + 'instansi?select=nama,kategori,provinsi,status,tahun,keterangan,' + J.join(',') + ',total,updated_at&order=id&limit=5000', { headers: H }),
      j(U + 'rpc/bkn_rekap_json', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: '{}' }),
      j(U + 'bkn_padanan?select=nama_bkn,nama_ref,kluster', { headers: H }).catch(() => []),
      j('assets/ekatra/profil.json?v=20261228b'), j('assets/ekatra/peta.json?v=20261228')]);
    if (!ins.length || !rek || !rek.records || !rek.records.length) throw new Error('data kosong');
    const D = susun(ins, rek, pad, window.KLUSTER_REF, window.PADANAN_REKOMENDASI, profil);
    return { D, peta, profil, bkn: rek.label || tgl(rek.date), butuh: tgl(ins.reduce((a, r) => r.updated_at > a ? r.updated_at : a, '')) };
  }
  window.EKATRA_DATA = { muat, susun };
})();
