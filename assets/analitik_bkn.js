/* Analisis tambahan halaman Data BKN:
 *  1. Pergerakan per instansi antarperiode + penanda perubahan besar (dari BKN_TREN_2026).
 *  2. Kesesuaian komposisi jenjang dengan kebutuhan yang direkomendasikan ANRI (Supabase: public.instansi).
 */
(function(){
  'use strict';
  const ASSET = 'v=20261207c';
  const J = [
    ['terampil','Terampil'],['mahir','Mahir'],['penyelia','Penyelia'],
    ['ahli_pertama','Ahli Pertama'],['ahli_muda','Ahli Muda'],['ahli_madya','Ahli Madya'],['ahli_utama','Ahli Utama']
  ];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const fmt = n => n == null ? '—' : Number(n).toLocaleString('id-ID');
  const sgn = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n).toLocaleString('id-ID');
  const pc = p => p == null || !isFinite(p) ? '—' : (Math.abs(p) >= 10 || p === 0 ? Math.round(p) : p.toFixed(1).replace('.', ',')) + '%';
  const tampil = n => String(n || '').replace(/^Pemerintah\s+/i, '').replace(/^Kab\.\s*/, 'Kabupaten ');
  function unduhCSV(nama, head, rows){
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const blob = new Blob(['﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n')], { type:'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* =================== 1. Pergerakan per instansi =================== */
  const GS = { i:null, semua:false };
  const AMBANG_INST = { abs:50, rel:.3 };
  // Penjelasan perubahan yang sudah diketahui sebabnya, menurut kunci periode akhir.
  const KETERANGAN = {
    'agustus-2026':'Kenaikan ini berasal dari sinkronisasi data PPPK ke data BKN.',
    'september-2026':'September 2026 tidak ada penarikan tersendiri; datanya mengikuti Agustus 2026.'
  };

  function periode(){
    const T = window.BKN_TREN_2026; if (!T || !T.snapshot || T.snapshot.length < 2) return null;
    const S = T.snapshot, out = [];
    for (let i = 1; i < S.length; i++) out.push({ i, a:S[i - 1], b:S[i], d:S[i].jenjang.total - S[i - 1].jenjang.total });
    const abs = out.map(p => Math.abs(p.d)).sort((x, y) => x - y), med = abs[Math.floor(abs.length / 2)] || 0;
    out.forEach(p => { p.ket = KETERANGAN[p.b.key] || p.b.catatan || ''; p.flag = !p.ket && Math.abs(p.d) >= 500 && Math.abs(p.d) > 3 * Math.max(med, 50); });
    return { T, P:out, med };
  }
  function bedah(T, p){
    const ia = p.i - 1, ib = p.i, rows = [];
    T.nama.forEach((n, k) => {
      const A = T.total[k][ia], B = T.total[k][ib];
      if (A == null && B == null) return;
      const a = A || 0, b = B || 0, d = b - a;
      rows.push({ n, a, b, d, baru:A == null || (a === 0 && b > 0), hilang:B == null || (b === 0 && a > 0),
        flag:!p.ket && Math.abs(d) >= AMBANG_INST.abs && Math.abs(d) >= AMBANG_INST.rel * Math.max(a, 1) });
    });
    return rows;
  }
  const lbl = s => s.tanggal || s.label;

  function gerakHTML(){
    const X = periode(); if (!X) return '<p class="ab-muted">Data tren belum cukup untuk dibandingkan.</p>';
    const { T, P, med } = X;
    if (GS.i == null || !P.find(p => p.i === GS.i)) GS.i = P[P.length - 1].i;
    const p = P.find(q => q.i === GS.i), R = bedah(T, p);
    const naik = R.filter(r => r.d > 0 && !r.baru).sort((x, y) => y.d - x.d), turun = R.filter(r => r.d < 0 && !r.hilang).sort((x, y) => x.d - y.d);
    const baru = R.filter(r => r.baru), hilang = R.filter(r => r.hilang), tw = R.filter(r => r.flag);
    const maxAbs = Math.max(...P.map(q => Math.abs(q.d)), 1);
    const gap = (p.b.bulan - p.a.bulan) > 1 ? ` <span class="ab-gap">selang ${p.b.bulan - p.a.bulan} bulan</span>` : '';
    // kontributor terbesar searah perubahan nasional
    const searah = R.filter(r => Math.sign(r.d) === Math.sign(p.d)).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 5);
    const porsi = p.d ? searah.reduce((s, r) => s + r.d, 0) / p.d * 100 : 0;
    const baris = r => `<li><span class="ab-n">${esc(tampil(r.n))}${r.flag ? ' <i class="ab-flag" title="Perubahan besar">berubah besar</i>' : ''}<small>${fmt(r.a)} → ${fmt(r.b)}</small></span><b class="${r.d > 0 ? 'up' : 'dn'}">${sgn(r.d)}</b></li>`;
    const lim = GS.semua ? 1e9 : 8;
    return `<div class="ab-strip" role="group" aria-label="Pilih periode">${P.map(q => `<button type="button" data-gp="${q.i}" aria-pressed="${q.i === GS.i}" class="${q.flag ? 'fl' : ''}">
        <span class="ab-sl">${esc(q.a.label)} → ${esc(q.b.label)}</span><span class="ab-sb"><i style="width:${Math.max(3, Math.abs(q.d) / maxAbs * 100)}%" class="${q.d >= 0 ? 'up' : 'dn'}"></i></span><b class="${q.d >= 0 ? 'up' : 'dn'}">${sgn(q.d)}</b>${q.flag ? '<em>perubahan besar</em>' : ''}</button>`).join('')}</div>
      <div class="ab-gk">
        <div class="ab-lead"><p>Antara <b>${esc(lbl(p.a))}</b> dan <b>${esc(lbl(p.b))}</b>${gap}, jumlah arsiparis ${p.d === 0 ? '<b>tidak berubah</b>' : (p.d > 0 ? 'naik' : 'turun') + ` <b>${fmt(Math.abs(p.d))} orang</b>`}: ${fmt(naik.length + baru.length)} instansi bertambah, ${fmt(turun.length + hilang.length)} berkurang${baru.length ? `, ${baru.length} instansi baru tercatat` : ''}${hilang.length ? `, ${hilang.length} tidak tercatat lagi` : ''}.</p>
          ${p.ket ? `<p class="ab-ket">${esc(p.ket)}</p>` : ''}${p.flag ? `<p class="ab-warn"><b>Perubahan besar.</b> Besarnya lebih dari tiga kali perubahan biasa antarperiode (median ±${fmt(med)}). Lima instansi terbesar menyumbang ${pc(porsi)} dari perubahan ini.</p>` : ''}
          ${searah.length && p.d ? `<p class="ab-kontrib">Penyumbang terbesar: ${searah.map(r => `${esc(tampil(r.n))} (${sgn(r.d)})`).join(', ')}.</p>` : ''}
          ${tw.length ? `<p class="ab-muted">${tw.length} instansi berubah besar pada periode ini (selisih ≥ ${AMBANG_INST.abs} orang dan ≥ ${AMBANG_INST.rel * 100}% dari jumlah sebelumnya).</p>` : ''}
        </div>
        <div class="ab-cols">
          <div><h3>Bertambah terbanyak</h3><ol class="ab-list">${naik.slice(0, lim).map(baris).join('') || '<li class="ab-muted">Tidak ada.</li>'}</ol></div>
          <div><h3>Berkurang terbanyak</h3><ol class="ab-list">${turun.slice(0, lim).map(baris).join('') || '<li class="ab-muted">Tidak ada.</li>'}</ol></div>
        </div>
        ${baru.length || hilang.length ? `<div class="ab-bh">${baru.length ? `<details><summary>${baru.length} instansi baru tercatat</summary><p>${baru.map(r => `${esc(tampil(r.n))} (${fmt(r.b)})`).join(', ')}</p></details>` : ''}${hilang.length ? `<details><summary>${hilang.length} instansi tidak tercatat lagi</summary><p>${hilang.map(r => `${esc(tampil(r.n))} (sebelumnya ${fmt(r.a)})`).join(', ')}</p></details>` : ''}</div>` : ''}
        <div class="ab-foot">${naik.length > 8 || turun.length > 8 ? `<button type="button" class="btn" data-gall>${GS.semua ? 'Tampilkan 8 teratas' : 'Tampilkan semua'}</button>` : ''}<button type="button" class="btn" data-gcsv>Unduh CSV periode ini</button></div>
      </div>`;
  }
  function gerakCSV(){
    const X = periode(); if (!X) return; const p = X.P.find(q => q.i === GS.i), R = bedah(X.T, p);
    unduhCSV(`pergerakan_bkn_${p.a.key}_${p.b.key}.csv`, ['Instansi', lbl(p.a), lbl(p.b), 'Selisih', 'Keterangan'],
      R.sort((x, y) => y.d - x.d).map(r => [r.n, r.a, r.b, r.d, [r.baru ? 'baru tercatat' : '', r.hilang ? 'tidak tercatat lagi' : '', r.flag ? 'perubahan besar' : ''].filter(Boolean).join(', ')]));
  }
  function gambarGerak(){ const el = document.getElementById('ab-gerak'); if (el) el.innerHTML = gerakHTML(); }

  /* =================== 2. Kesesuaian komposisi jenjang =================== */
  const KS = { mode:'cukup', semua:false, buka:null };
  let REKOM = null, KGALAT = null, KROWS = null;
  const AB = { 'kep.':'kepulauan', kep:'kepulauan', 'kab.':'kabupaten', kab:'kabupaten', 'di.':'daerah istimewa', setjen:'sekretariat jenderal', ri:'' };
  const norm = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[\/\-]/g, ' ').replace(/[^a-z0-9. ]/g, ' ')
    .split(/\s+/).map(t => AB[t] ?? t).join(' ').replace(/\./g, ' ').replace(/\bpemerintah\b/g, ' ').replace(/\s+/g, ' ').trim();
  function muat(src){ return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); }); }
  async function persiapan(){
    if (!window.SUPABASE_URL) await muat('./config.js?' + ASSET).catch(() => null);
    if (!window.PADANAN_REKOMENDASI) await muat('./assets/padanan_rekomendasi.js?' + ASSET).catch(() => null);
    try {
      const r = await fetch(window.SUPABASE_URL + '/rest/v1/instansi?select=nama,status,tahun,total,' + J.map(j => j[0]).join(',') + '&limit=5000',
        { headers:{ apikey:window.SUPABASE_ANON_KEY, Authorization:'Bearer ' + window.SUPABASE_ANON_KEY } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      REKOM = await r.json();
    } catch (e) { REKOM = []; KGALAT = 'Data rekomendasi ANRI tidak dapat dimuat (' + e.message + ').'; }
  }
  function susunK(){
    const REF = window.KLUSTER_REF || { daftar:[], padanan_bkn:{} };
    const byName = new Map(REF.daftar.map(d => [d.n, d])), byNorm = new Map();
    REF.daftar.forEach(d => { if (!byNorm.has(norm(d.n))) byNorm.set(norm(d.n), d); });
    const vec = () => J.map(() => 0);
    const bkn = new Map(), keb = new Map();
    ((window.BKN_REKAP_2026 || {}).records || []).forEach(r => {
      const pd = REF.padanan_bkn[r.nama] || r.nama, d = byName.get(pd) || byNorm.get(norm(pd)); if (!d) return;
      const v = bkn.get(d.n) || vec(); J.forEach((j, i) => { v[i] += r[j[0]] || 0; }); bkn.set(d.n, v);
    });
    const P = window.PADANAN_REKOMENDASI || {};
    (REKOM || []).forEach(r => {
      if (r.status !== 'Ada Rekomendasi' || !(r.total > 0)) return;
      let d; if (Object.prototype.hasOwnProperty.call(P, r.nama)) { if (!P[r.nama]) return; d = byName.get(P[r.nama]); } else d = byNorm.get(norm(r.nama));
      if (!d) return; const x = keb.get(d.n) || { v:vec(), tahun:0 }; J.forEach((j, i) => { x.v[i] += r[j[0]] || 0; }); x.tahun = Math.max(x.tahun, r.tahun || 0); keb.set(d.n, x);
    });
    const rows = [];
    keb.forEach((k, n) => {
      const a = bkn.get(n) || vec(), K = k.v.reduce((s, x) => s + x, 0), A = a.reduce((s, x) => s + x, 0); if (!K) return;
      const sel = A ? J.reduce((s, _, i) => s + Math.abs(a[i] / A - k.v[i] / K), 0) / 2 * 100 : null;
      const per = J.map((j, i) => ({ j:j[1], a:a[i], k:k.v[i], g:a[i] - k.v[i] }));
      const kurang = per.filter(x => x.g < 0).sort((x, y) => x.g - y.g)[0];
      const lebih = per.filter(x => x.g > 0).sort((x, y) => y.g - x.g)[0];
      rows.push({ n, kode:(byName.get(n) || {}).k, a, k:k.v, A, K, p:A / K * 100, sel, per, kurang, lebih, tahun:k.tahun });
    });
    return rows;
  }
  function kesesuaianHTML(){
    if (!KROWS) return '<p class="ab-muted">Memuat rekomendasi kebutuhan ANRI…</p>';
    if (KGALAT && !KROWS.length) return `<p class="ab-err">${esc(KGALAT)}</p>`;
    if (!KROWS.length) return '<p class="ab-muted">Belum ada instansi dengan rekomendasi yang dapat dipadankan.</p>';
    const R = KROWS, nA = J.map((_, i) => R.reduce((s, r) => s + r.a[i], 0)), nK = J.map((_, i) => R.reduce((s, r) => s + r.k[i], 0));
    const TA = nA.reduce((s, x) => s + x, 0), TK = nK.reduce((s, x) => s + x, 0);
    const pj = J.map((j, i) => ({ j:j[1], a:nA[i], k:nK[i], p:nK[i] ? nA[i] / nK[i] * 100 : null }));
    const urut = pj.filter(x => x.p != null).slice().sort((x, y) => x.p - y.p), rendah = urut.slice(0, 2), tinggi = urut[urut.length - 1];
    const maxV = Math.max(...nA, ...nK, 1);
    const cukup = R.filter(r => r.p >= 80 && r.sel >= 30);
    const list = (KS.mode === 'cukup' ? cukup : R.filter(r => r.A > 0)).slice().sort((x, y) => y.sel - x.sel);
    const lim = KS.semua ? list.length : 12;
    const det = r => `<tr class="ab-kd"><td colspan="5"><div class="ab-kj">${r.per.map(x => `<div><span>${x.j}</span><b>${fmt(x.a)}<small> / ${fmt(x.k)}</small></b><i class="${x.g > 0 ? 'up' : x.g < 0 ? 'dn' : ''}">${x.g ? sgn(x.g) : 'sesuai'}</i></div>`).join('')}</div></td></tr>`;
    return `<div class="ab-ks">
      <div class="ab-lead"><p>Di <b>${fmt(R.length)} instansi</b> yang punya rekomendasi kebutuhan, arsiparis yang tersedia ${pc(TA / TK * 100)} dari kebutuhan. Tetapi keterisiannya tidak merata antarjenjang: <b>${rendah.map(x => `${x.j} ${pc(x.p)}`).join('</b> dan <b>')}</b>, sementara <b>${tinggi.j} ${pc(tinggi.p)}</b>.</p>
        <p class="ab-muted">Dihitung hanya untuk instansi yang punya rekomendasi, dengan data BKN terkini.</p></div>
      <div class="ab-jt" role="table" aria-label="Kebutuhan dan ketersediaan per jenjang">
        <div class="ab-jr ab-jh" role="row"><span role="columnheader">Jenjang</span><span role="columnheader">Tersedia dan kebutuhan</span><span role="columnheader" class="n">Tersedia</span><span role="columnheader" class="n">Kebutuhan</span><span role="columnheader" class="n">Keterisian</span></div>
        ${pj.map(x => `<div class="ab-jr" role="row"><span role="cell">${x.j}</span><span role="cell" class="ab-jb"><i class="a" style="width:${x.a / maxV * 100}%"></i><i class="k" style="width:${x.k / maxV * 100}%"></i></span><span role="cell" class="n">${fmt(x.a)}</span><span role="cell" class="n">${fmt(x.k)}</span><span role="cell" class="n"><b class="${x.p >= 100 ? 'up' : x.p < 50 ? 'dn' : ''}">${pc(x.p)}</b></span></div>`).join('')}
        <div class="ab-leg"><span><i class="a"></i>Tersedia (BKN)</span><span><i class="k"></i>Kebutuhan (rekomendasi)</span></div>
      </div>
      <div class="ab-kh"><div><h3>${KS.mode === 'cukup' ? `${cukup.length} instansi jumlahnya cukup, jenjangnya tidak sesuai` : 'Semua instansi menurut selisih komposisi'}</h3>
        <p class="ab-muted">${KS.mode === 'cukup' ? 'Keterisian total ≥ 80%, tetapi selisih komposisi ≥ 30%. ' : ''}Selisih komposisi = bagian arsiparis yang harus "berpindah" jenjang agar susunannya sama dengan kebutuhan (0% berarti sama persis). Klik baris untuk rincian per jenjang.</p></div>
        <div class="ab-seg" role="group" aria-label="Tampilkan"><button type="button" data-km="cukup" aria-pressed="${KS.mode === 'cukup'}">Jumlah cukup</button><button type="button" data-km="semua" aria-pressed="${KS.mode === 'semua'}">Semua instansi</button></div></div>
      <div class="ab-tw"><table class="ab-kt"><thead><tr><th>Instansi</th><th class="n">Keterisian total</th><th class="n">Selisih komposisi</th><th>Paling kurang</th><th>Paling berlebih</th></tr></thead><tbody>
        ${list.slice(0, lim).map(r => `<tr data-kb="${esc(r.n)}" class="${KS.buka === r.n ? 'on' : ''}"><td><b>${esc(r.n)}</b><small>rekomendasi ${r.tahun || '—'}</small></td><td class="n">${pc(r.p)}<small>${fmt(r.A)} / ${fmt(r.K)}</small></td><td class="n"><span class="ab-sel"><i style="width:${Math.min(100, r.sel)}%"></i></span>${pc(r.sel)}</td>
          <td>${r.kurang ? `${r.kurang.j}<small>${sgn(r.kurang.g)} · ada ${fmt(r.kurang.a)} dari ${fmt(r.kurang.k)}</small>` : '—'}</td><td>${r.lebih ? `${r.lebih.j}<small>${sgn(r.lebih.g)} dari kebutuhan</small>` : '—'}</td></tr>${KS.buka === r.n ? det(r) : ''}`).join('') || '<tr><td colspan="5" class="ab-muted">Tidak ada.</td></tr>'}
      </tbody></table></div>
      <div class="ab-foot">${list.length > 12 ? `<button type="button" class="btn" data-kall>${KS.semua ? 'Tampilkan 12 teratas' : `Tampilkan semua (${list.length})`}</button>` : ''}<button type="button" class="btn" data-kcsv>Unduh CSV</button></div>
    </div>`;
  }
  function kesesuaianCSV(){
    if (!KROWS) return;
    unduhCSV('kesesuaian_jenjang_bkn_vs_rekomendasi.csv',
      ['Instansi', 'Tahun rekomendasi', 'Tersedia total', 'Kebutuhan total', 'Keterisian (%)', 'Selisih komposisi (%)', ...J.flatMap(j => [j[1] + ' tersedia', j[1] + ' kebutuhan'])],
      KROWS.slice().sort((x, y) => (y.sel ?? -1) - (x.sel ?? -1)).map(r => [r.n, r.tahun, r.A, r.K, r.p.toFixed(1), r.sel == null ? '' : r.sel.toFixed(1), ...J.flatMap((_, i) => [r.a[i], r.k[i]])]));
  }
  function gambarK(){ const el = document.getElementById('ab-sesuai'); if (el) el.innerHTML = kesesuaianHTML(); }

  /* =================== pasang =================== */
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-gp]'); if (g) { GS.i = +g.dataset.gp; GS.semua = false; return gambarGerak(); }
    if (e.target.closest('[data-gall]')) { GS.semua = !GS.semua; return gambarGerak(); }
    if (e.target.closest('[data-gcsv]')) return gerakCSV();
    const m = e.target.closest('[data-km]'); if (m) { KS.mode = m.dataset.km; KS.semua = false; KS.buka = null; return gambarK(); }
    if (e.target.closest('[data-kall]')) { KS.semua = !KS.semua; return gambarK(); }
    if (e.target.closest('[data-kcsv]')) return kesesuaianCSV();
    const b = e.target.closest('[data-kb]'); if (b) { KS.buka = KS.buka === b.dataset.kb ? null : b.dataset.kb; return gambarK(); }
  });
  function mulai(){
    gambarGerak(); gambarK();
    persiapan().then(() => { KROWS = susunK(); gambarK(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
  window.ANALITIK_BKN = { periode, bedah, susunK: () => susunK(), rows: () => KROWS };
})();
