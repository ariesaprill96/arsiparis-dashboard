/* Pengawasan × SDM: membandingkan Nilai Hasil Pengawasan (NHP) 2025 dan skor aspek SDM LAKE 2025
 * dengan ketersediaan arsiparis (data BKN terkini) dan kebutuhan yang direkomendasikan ANRI.
 * Dipakai di pengawasan_sdm_kearsipan.html (sub-tab "Pengawasan × SDM").
 * Ambang kuadran: keterisian 50% dan NHP 80 (batas bawah kategori A "Memuaskan").
 */
(function(){
  'use strict';
  const ASSET = 'v=20261207d';
  const AMBANG_P = 50, AMBANG_NHP = 80;
  const KUADRAN = {
    selaras:  { label:'Kuadran I',   sub:'SDM memadai, nilai tinggi', c:'#11845b' },
    verif:    { label:'Kuadran II',  sub:'SDM kurang, nilai tinggi',  c:'#b96a00' },
    prioritas:{ label:'Kuadran III', sub:'SDM kurang, nilai rendah',  c:'#c43a3a' },
    bukansdm: { label:'Kuadran IV',  sub:'SDM memadai, nilai rendah', c:'#3d7fcc' }
  };
  const URUT_K = ['selaras','verif','prioritas','bukansdm'];
  const nmK = k => KUADRAN[k].label + ' · ' + KUADRAN[k].sub;
  const LV = ['Belum tersedia arsiparis','Analisis sedang disusun','Rekomendasi sedang diproses','Analisis telah direkomendasikan','Dalam upaya penambahan'];

  // Nama di data pengawasan yang tidak cocok otomatis dengan Daftar Tujuan Surat.
  const PADANAN = {
    'Kementerian PPN/Bappenas':'Kementerian Perencanaan Pembangunan Nasional/ Badan Perencanaan Pembangunan Nasional (BAPPENAS)',
    'Kementerian Perencanaan Pembangunan Nasional/ Badan Perencanaan Pembangunan Nasional':'Kementerian Perencanaan Pembangunan Nasional/ Badan Perencanaan Pembangunan Nasional (BAPPENAS)',
    'Badan Nasional Pengelolaan Perbatasan':'Badan Nasional Pengelola Perbatasan (BNPP)',
    'Kementerian Agraria dan Tata Ruang/BPN':'Kementerian Agraria dan Tata Ruang/ Badan Pertanahan Nasional',
    'Kementerian Investasi dan Hilirisasi/BKPM':'Kementerian Investasi dan Hilirisasi/Badan Koordinasi Penanaman Modal',
    'Kementerian Kependudukan dan Pembangunan Keluarga/BKKBN':'Kementerian Kependudukan dan Pembangunan Keluarga/Badan Kependudukan dan Keluarga Berencana Nasional',
    'Kementerian Koordinator Bidang Hukum, HAM, Imigrasi, dan Pemasyarakatan':'Kementerian Koordinator Bidang Hukum, Hak Asasi Manusia, Imigrasi, dan Pemasyarakatan',
    'Kementerian Lingkungan Hidup':'Kementerian Lingkungan Hidup/Badan Pengendalian Lingkungan Hidup',
    'Kementerian Ekonomi Kreatif':'Kementerian Ekonomi Kreatif/Badan Ekonomi Kreatif',
    'Kementerian Pelindungan Pekerja Migran Indonesia':'Kementerian Pelindungan Pekerja Migran Indonesia/ Badan Pelindungan Pekerja Migran Indonesia',
    'Pusat Pelaporan dan Analisis Transaksi Keuangan':'Pusat Pelaporan Analisis Transaksi Keuangan (PPATK)',
    'Badan Pengusahaan Batam':'Badan Pengusahaan Kawasan Perdagangan Bebas dan Pelabuhan Bebas Batam',
    'Badan Nasional Pencarian dan Pertolongan':'Badan SAR Nasional (Basarnas)',
    'Kementerian Badan Usaha Milik Negara':'Badan Pengelolaan BUMN (BP BUMN)',
    'Badan Pemeriksa Keuangan':'Badan Pemeriksaan Keuangan (BPK)',
    'Sekretariat Jenderal Badan Pemeriksa Keuangan':'Badan Pemeriksaan Keuangan (BPK)',
    'Sekretariat Jenderal DPR RI':'Dewan Perwakilan Rakyat (DPR)',
    'Sekretariat Jenderal DPD RI':'Dewan Perwakilan Daerah (DPD)'
  };

  const AB = { 'kep.':'kepulauan', kep:'kepulauan', 'kab.':'kabupaten', kab:'kabupaten', 'di.':'daerah istimewa', setjen:'sekretariat jenderal', ri:'' };
  const norm = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[\/\-]/g, ' ').replace(/[^a-z0-9. ]/g, ' ')
    .split(/\s+/).map(t => AB[t] ?? t).join(' ').replace(/\./g, ' ').replace(/\bpemerintah\b/g, ' ').replace(/\s+/g, ' ').trim();
  const varian = s => { const a = norm(s); const b = a.replace(/^sekretariat jenderal /, '').replace(/^lpp /, ''); return [a, b, b.replace(/ republik indonesia$/, '')]; };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const fmt = n => n == null ? '—' : Number(n).toLocaleString('id-ID');
  const pct = p => p == null ? '—' : (p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1).replace('.', ',')) + '%';

  function muat(src){ return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); }); }
  let siap = null, REKOM = null, galat = null;
  function persiapan(){
    if (siap) return siap;
    siap = (async () => {
      if (!window.SUPABASE_URL) await muat('./config.js?' + ASSET).catch(() => null);
      if (!window.BKN_REKAP_2026) await muat('./assets/data_bkn_rekap_2026.js?' + ASSET);
      await muat('./assets/bkn_live.js?' + ASSET).catch(() => null);
      if (!window.KLUSTER_REF) await muat('./assets/referensi_kluster_instansi.js?' + ASSET);
      if (!window.PADANAN_REKOMENDASI) await muat('./assets/padanan_rekomendasi.js?' + ASSET).catch(() => null);
      try {
        const r = await fetch(window.SUPABASE_URL + '/rest/v1/instansi?select=nama,status,tahun,total&limit=5000',
          { headers:{ apikey:window.SUPABASE_ANON_KEY, Authorization:'Bearer ' + window.SUPABASE_ANON_KEY } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        REKOM = await r.json();
      } catch (e) { REKOM = []; galat = 'Data rekomendasi ANRI tidak dapat dimuat (' + e.message + '). Keterisian tidak dapat dihitung.'; }
    })();
    return siap;
  }

  /* ---------- indeks acuan ---------- */
  let IDX = null;
  function indeks(){
    if (IDX) return IDX;
    const REF = window.KLUSTER_REF || { daftar:[], padanan_bkn:{} };
    const byName = new Map(REF.daftar.map(d => [d.n, d]));
    const byNorm = new Map(); REF.daftar.forEach(d => { if (!byNorm.has(norm(d.n))) byNorm.set(norm(d.n), d); });
    const ALIAS = { 'BPJS Kesehatan':'Badan Penyelenggara Jaminan Sosial Kesehatan' };
    const cari = nama => {
      if (PADANAN[nama]) return byName.get(PADANAN[nama]) || null;
      if (byName.has(nama)) return byName.get(nama);
      for (const v of varian(nama)) if (byNorm.has(v)) return byNorm.get(v);
      return null;
    };
    // kunci: nama acuan bila ada, selain itu nama ternormalisasi
    const kunci = nama => { nama = ALIAS[nama] || nama; const d = cari(nama); return d ? 'r:' + d.n : 'n:' + varian(nama)[2]; };
    const bkn = new Map();
    const rec = (window.BKN_REKAP_2026 || {}).records || [];
    rec.forEach(r => {
      const pd = REF.padanan_bkn[r.nama];
      const d = pd ? byName.get(pd) || byNorm.get(norm(pd)) : null;
      const k = d ? 'r:' + d.n : kunci(r.nama);
      bkn.set(k, (bkn.get(k) || 0) + (r.total || 0));
    });
    const keb = new Map();
    const P = window.PADANAN_REKOMENDASI || {};
    (REKOM || []).forEach(r => {
      if (r.status !== 'Ada Rekomendasi' || !(r.total > 0)) return;
      let k;
      if (Object.prototype.hasOwnProperty.call(P, r.nama)) { if (!P[r.nama]) return; k = 'r:' + P[r.nama]; }
      else k = kunci(r.nama);
      const x = keb.get(k) || { total:0, tahun:0 }; x.total += r.total; x.tahun = Math.max(x.tahun, r.tahun || 0); keb.set(k, x);
    });
    return (IDX = { cari, kunci, bkn, keb });
  }

  /* ---------- susun data ---------- */
  function susun(scope){
    const I = indeks(), m = new Map();
    const ambil = (nama, isi) => { const k = I.kunci(nama); const x = m.get(k) || { k, nama }; Object.assign(x, isi); m.set(k, x); };
    if (scope === 'prov') {
      (window.PENGAWASAN_NHP_PROV_2025 || []).forEach(p => ambil('Provinsi ' + p.prov, { tampil:'Provinsi ' + p.prov, grp:null, nhp:p.nhp, kat:p.kategori }));
      (window.PENGAWASAN_SDM_PROV_2025 || []).forEach(p => ambil(p.institution, { grp:p.group, avail:p.availability }));
    } else {
      (window.PENGAWASAN_NHP_PUSAT_2025 || []).forEach(p => ambil(p.nama, { tampil:p.nama, singkat:p.singkat, grp:p.grp, nhp:p.nhp, kat:p.kategori }));
      (window.PENGAWASAN_SDM_2025 || []).forEach(p => ambil(p.institution, { grpL:p.group, avail:p.availability }));
    }
    return [...m.values()].map(x => {
      const ada = I.bkn.has(x.k) ? I.bkn.get(x.k) : 0;
      const kb = I.keb.get(x.k) || null;
      const p = kb ? ada / kb.total * 100 : null;
      const r = { nama:x.tampil || x.nama, singkat:x.singkat, grp:x.grp || x.grpL || '', nhp:x.nhp ?? null, kat:x.kat || null,
        avail:x.avail ?? null, ada, keb:kb ? kb.total : null, tahun:kb ? kb.tahun : null, p };
      r.q = r.p == null || r.nhp == null ? null : r.nhp >= AMBANG_NHP ? (r.p >= AMBANG_P ? 'selaras' : 'verif') : (r.p >= AMBANG_P ? 'bukansdm' : 'prioritas');
      r.cek = cekSilang(r);
      return r;
    });
  }

  // Verifikasi silang LAKE (penilaian 2025) dengan data BKN dan tabel rekomendasi ANRI.
  function cekSilang(r){
    const out = [];
    if (r.avail === 0 && r.ada > 0) out.push({ t:'Di LAKE dinilai belum ada arsiparis, data BKN mencatat ' + fmt(r.ada) + ' arsiparis.', b:2 });
    if (r.avail >= 3 && r.keb == null) out.push({ t:'Di LAKE dinilai sudah punya rekomendasi ANRI, tetapi rekomendasinya belum tercatat di data ANRI.', b:2 });
    if (r.avail != null && r.avail <= 2 && r.tahun && r.tahun <= 2025) out.push({ t:'Rekomendasi ANRI sudah terbit ' + r.tahun + ', tetapi di LAKE dinilai Level ' + r.avail + ' (belum direkomendasikan).', b:1 });
    return out;
  }

  function spearman(xs, ys){
    const rank = a => { const s = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]); const r = new Array(a.length); let i = 0;
      while (i < s.length) { let j = i; while (j + 1 < s.length && s[j + 1][0] === s[i][0]) j++; for (let t = i; t <= j; t++) r[s[t][1]] = (i + j) / 2; i = j + 1; } return r; };
    const a = rank(xs), b = rank(ys), n = a.length; if (n < 3) return null;
    const ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
    let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); va += (a[i] - ma) ** 2; vb += (b[i] - mb) ** 2; }
    return va && vb ? c / Math.sqrt(va * vb) : null;
  }
  const kataRho = r => { const a = Math.abs(r); return a < .1 ? 'hampir tidak ada' : a < .3 ? 'lemah' : a < .5 ? 'sedang' : 'kuat'; };

  /* ---------- tampilan ---------- */
  const ST = { scope:'kl', pilih:null, q:'all', urut:'q' };
  let ROWS = [], EL = null;

  function sebar(rows){
    const W = 760, H = 446, L = 54, R = 18, T = 34, B = 46;
    const pts = rows.filter(r => r.q);
    const ymin = Math.min(50, Math.floor(Math.min(...pts.map(r => r.nhp), 100) / 10) * 10);
    const X = p => L + Math.sqrt(Math.min(p, 150) / 150) * (W - L - R);
    const Y = v => T + (100 - v) / (100 - ymin) * (H - T - B);
    const xt = [0, 10, 25, 50, 100, 150], yt = []; for (let v = ymin; v <= 100; v += 10) yt.push(v);
    const zona = (x1, x2, y1, y2, k) => `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="${KUADRAN[k].c}" opacity=".06"/>`;
    const xa = X(AMBANG_P), ya = Y(AMBANG_NHP);
    const tl = (x, y, k, a) => `<text x="${x}" y="${y}" text-anchor="${a}" class="sx-zl" fill="${KUADRAN[k].c}">${KUADRAN[k].label.replace('Kuadran ', '')}<tspan class="sx-zs" dx="6">${KUADRAN[k].sub}</tspan></text>`;
    return `<svg class="sx" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik sebar keterisian arsiparis terhadap nilai hasil pengawasan">
      ${zona(L, xa, T, ya, 'verif')}${zona(xa, W - R, T, ya, 'selaras')}${zona(L, xa, ya, H - B, 'prioritas')}${zona(xa, W - R, ya, H - B, 'bukansdm')}
      ${yt.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="sx-g"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" class="sx-t">${v}</text>`).join('')}
      ${xt.map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}" class="sx-g"/><text x="${X(v)}" y="${H - B + 17}" text-anchor="middle" class="sx-t">${v}%${v === 150 ? '+' : ''}</text>`).join('')}
      <line x1="${xa}" x2="${xa}" y1="${T}" y2="${H - B}" class="sx-a"/><line x1="${L}" x2="${W - R}" y1="${ya}" y2="${ya}" class="sx-a"/>
      ${tl(L + 2, T - 12, 'verif', 'start')}${tl(W - R - 2, T - 12, 'selaras', 'end')}${tl(L + 8, H - B - 8, 'prioritas', 'start')}${tl(W - R - 8, H - B - 8, 'bukansdm', 'end')}
      <text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" class="sx-at">Keterisian arsiparis (BKN ÷ kebutuhan rekomendasi) →</text>
      <text transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" class="sx-at">NHP 2025 →</text>
      ${pts.map((r, i) => { const on = ST.pilih === r.nama, dim = ST.q !== 'all' && ST.q !== r.q;
        return `<circle cx="${X(r.p).toFixed(1)}" cy="${Y(r.nhp).toFixed(1)}" r="${on ? 8 : 5.5}" fill="${KUADRAN[r.q].c}" fill-opacity="${dim ? .12 : .78}" stroke="${on ? '#152033' : '#fff'}" stroke-width="${on ? 2.5 : 1.2}" class="sx-p" data-sx="${esc(r.nama)}" tabindex="0"><title>${esc(r.nama)} · NHP ${String(r.nhp).replace('.', ',')} · keterisian ${pct(r.p)}</title></circle>`; }).join('')}
    </svg>`;
  }

  function kalimat(r){
    if (!r.q) return r.keb == null ? 'Belum ada rekomendasi kebutuhan ANRI yang tercatat, sehingga keterisian tidak dapat dihitung.' : 'Nilai pengawasan tidak tersedia.';
    return { selaras:'Keterisian arsiparis sudah 50% atau lebih dari kebutuhan, dan nilai pengawasan termasuk kategori A ke atas.',
      verif:'Nilai pengawasan termasuk kategori A ke atas, sedangkan keterisian arsiparis masih di bawah 50% dari kebutuhan.',
      bukansdm:'Keterisian arsiparis sudah 50% atau lebih dari kebutuhan, tetapi nilai pengawasan masih di bawah kategori A.',
      prioritas:'Keterisian arsiparis di bawah 50% dari kebutuhan dan nilai pengawasan di bawah kategori A.' }[r.q] + (r.ada === 0 ? ' Data BKN tidak mencatat arsiparis pada instansi ini.' : '');
  }

  function detail(){
    const r = ROWS.find(x => x.nama === ST.pilih);
    if (!r) return `<div class="sx-det sx-empty"><p>Klik titik pada grafik atau baris tabel untuk melihat rincian instansi.</p></div>`;
    const k = r.q ? KUADRAN[r.q] : null;
    return `<div class="sx-det">${k ? `<div class="sx-dq" style="color:${k.c}">${k.label} · ${k.sub}</div>` : ''}<h3>${esc(r.nama)}</h3><p class="sx-dg">${esc(r.grp)}</p>
      <dl class="sx-dl"><div><dt>NHP 2025</dt><dd>${r.nhp == null ? '—' : String(r.nhp).replace('.', ',')}${r.kat ? ` <small>${r.kat}</small>` : ''}</dd></div>
      <div><dt>Keterisian</dt><dd>${pct(r.p)}</dd></div><div><dt>Arsiparis BKN</dt><dd>${fmt(r.ada)}</dd></div><div><dt>Kebutuhan</dt><dd>${fmt(r.keb)}${r.tahun ? ` <small>rek. ${r.tahun}</small>` : ''}</dd></div></dl>
      <p class="sx-dk">${kalimat(r)}</p>
      <p class="sx-dlv"><b>LAKE 2025 · ketersediaan:</b> ${r.avail == null ? 'tidak dinilai' : 'Level ' + r.avail + ' — ' + LV[r.avail]}</p>
      ${r.cek.length ? `<ul class="sx-dc">${r.cek.map(c => `<li>${esc(c.t)}</li>`).join('')}</ul>` : ''}</div>`;
  }

  function ringkas(rows){
    const pts = rows.filter(r => r.q), rho = spearman(pts.map(r => r.p), pts.map(r => r.nhp));
    const rata = a => a.length ? (a.reduce((s, r) => s + r.nhp, 0) / a.length).toFixed(1).replace('.', ',') : '—';
    const lo = pts.filter(r => r.p < 25), md = pts.filter(r => r.p >= 25 && r.p < AMBANG_P), hi = pts.filter(r => r.p >= AMBANG_P);
    const cnt = k => pts.filter(r => r.q === k).length;
    const tanpa = rows.filter(r => r.nhp != null && r.keb == null).length;
    const U = ST.scope === 'prov' ? 'provinsi' : 'instansi';
    return `<div class="sx-sum">
      <div class="sx-lead"><p>Dari <b>${pts.length} ${U}</b> yang punya nilai pengawasan dan rekomendasi kebutuhan, hubungan keterisian arsiparis dengan NHP <b>${rho == null ? 'tidak dapat dihitung' : kataRho(rho) + (rho < 0 ? ' dan berlawanan arah' : '')}</b>${rho == null ? '' : ` (korelasi peringkat ${rho.toFixed(2).replace('.', ',')})`}.</p>
      <p class="sx-note">Korelasi menunjukkan kecenderungan, bukan sebab-akibat. ${tanpa ? `${tanpa} ${U} belum punya rekomendasi kebutuhan sehingga tidak masuk grafik.` : ''}</p></div>
      <div class="sx-bands">${[['Keterisian < 25%', lo], ['25–50%', md], ['≥ 50%', hi]].map(([l, a]) => `<div><span>${l}</span><b>${rata(a)}</b><small>rata-rata NHP · ${a.length} ${U}</small></div>`).join('')}</div>
      <div class="sx-qs">${URUT_K.map(k => `<button type="button" class="sx-q${ST.q === k ? ' on' : ''}" data-sxq="${k}" style="--c:${KUADRAN[k].c}"><b>${cnt(k)}</b><span>${KUADRAN[k].label}</span><small>${KUADRAN[k].sub}</small></button>`).join('')}</div>
    </div>`;
  }

  function silangHTML(rows){
    const f = rows.filter(r => r.cek.length).sort((a, b) => Math.max(...b.cek.map(c => c.b)) - Math.max(...a.cek.map(c => c.b)) || a.nama.localeCompare(b.nama));
    const U = ST.scope === 'prov' ? 'provinsi' : 'instansi';
    return `<section class="panel-x"><div class="px-head"><div><h2>Verifikasi silang LAKE dengan data ANRI dan BKN</h2>
      <p>Penilaian ketersediaan arsiparis di LAKE 2025 dibandingkan dengan tabel rekomendasi ANRI dan data BKN terkini. Selisih bisa karena perubahan setelah penilaian, jadi gunakan sebagai bahan klarifikasi.</p></div>
      <div class="sx-badge">${f.length} ${U} perlu klarifikasi</div></div>
      ${f.length ? `<ul class="sx-cl">${f.map(r => `<li><button type="button" data-sx="${esc(r.nama)}"><span class="sx-cn">${esc(r.nama)}<small>LAKE Level ${r.avail} · ${fmt(r.ada)} arsiparis · ${r.keb ? 'rekomendasi ' + r.tahun : 'tanpa rekomendasi'}</small></span><span class="sx-ct">${r.cek.map(c => esc(c.t)).join('<br>')}</span></button></li>`).join('')}</ul>` : '<p class="empty-s">Tidak ada selisih yang terdeteksi.</p>'}
    </section>`;
  }

  function tabel(rows){
    const ord = { selaras:0, verif:1, prioritas:2, bukansdm:3 };
    const s = rows.filter(r => ST.q === 'all' || r.q === ST.q).slice();
    const by = { q:(a, b) => (ord[a.q] ?? 9) - (ord[b.q] ?? 9) || (a.p ?? 1e9) - (b.p ?? 1e9), nhp:(a, b) => (b.nhp ?? -1) - (a.nhp ?? -1), p:(a, b) => (a.p ?? 1e9) - (b.p ?? 1e9), az:(a, b) => a.nama.localeCompare(b.nama) };
    s.sort(by[ST.urut]);
    const opt = (k, l) => `<button type="button" aria-pressed="${ST.urut === k}" data-sxu="${k}">${l}</button>`;
    return `<section class="table-panel sx-tp"><div class="table-head"><div><h2>Data lengkap ${ST.q === 'all' ? '' : '· ' + nmK(ST.q)}</h2><p>${s.length} baris. Ambang: keterisian ${AMBANG_P}% dan NHP ${AMBANG_NHP} (kategori A).</p></div>
      <div class="sx-tools"><div class="sort-seg" role="group" aria-label="Urutkan">${opt('q', 'Kuadran')}${opt('nhp', 'NHP')}${opt('p', 'Keterisian')}${opt('az', 'A–Z')}</div><button type="button" class="sx-dl-btn" data-sx-unduh>Unduh CSV</button></div></div>
      <div class="table-wrap"><table class="sx-tb"><thead><tr><th>Instansi</th><th>Kuadran</th><th class="n">NHP</th><th class="n">Arsiparis</th><th class="n">Kebutuhan</th><th class="n">Keterisian</th><th class="n">LAKE</th></tr></thead><tbody>
      ${s.map(r => `<tr data-sx="${esc(r.nama)}" class="${ST.pilih === r.nama ? 'on' : ''}"><td><b>${esc(r.nama)}</b><small>${esc(r.grp)}</small></td><td>${r.q ? `<span class="sx-tag" style="--c:${KUADRAN[r.q].c}" title="${KUADRAN[r.q].sub}">${KUADRAN[r.q].label.replace('Kuadran ','')}</span>` : '<span class="sx-na">—</span>'}</td><td class="n">${r.nhp == null ? '—' : String(r.nhp).replace('.', ',')}</td><td class="n">${fmt(r.ada)}</td><td class="n">${fmt(r.keb)}</td><td class="n">${pct(r.p)}</td><td class="n">${r.avail == null ? '—' : r.avail}${r.cek.length ? ' <span class="sx-warn" title="Perlu klarifikasi">!</span>' : ''}</td></tr>`).join('')}
      </tbody></table></div></section>`;
  }

  function unduh(){
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const head = ['Instansi','Kelompok','Kuadran','NHP 2025','Kategori NHP','Arsiparis BKN','Kebutuhan rekomendasi','Tahun rekomendasi','Keterisian (%)','LAKE ketersediaan (level)','Catatan verifikasi'];
    const body = ROWS.map(r => [r.nama, r.grp, r.q ? nmK(r.q) : '', r.nhp, r.kat, r.ada, r.keb, r.tahun, r.p == null ? '' : r.p.toFixed(1), r.avail, r.cek.map(c => c.t).join(' | ')].map(q).join(';'));
    const blob = new Blob(['﻿' + [head.map(q).join(';'), ...body].join('\r\n')], { type:'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pengawasan_x_sdm_${ST.scope === 'prov' ? 'provinsi' : 'pusat'}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function gambar(){
    if (!EL) return;
    const per = ((window.BKN_REKAP_2026 || {}).source || '').match(/(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+\d{4}/);
    EL.innerHTML = `${galat ? `<p class="sx-err">${esc(galat)}</p>` : ''}
      <section class="panel-x sx-main"><div class="px-head"><div><h2>Keterisian arsiparis dan nilai hasil pengawasan</h2>
        <p>Setiap titik satu ${ST.scope === 'prov' ? 'pemerintah provinsi' : 'kementerian/lembaga'}. Sumbu mendatar keterisian arsiparis (data BKN${per ? ' ' + per[0] : ''} dibanding kebutuhan yang direkomendasikan ANRI), sumbu tegak Nilai Hasil Pengawasan 2025.</p></div></div>
        ${ringkas(ROWS)}
        <div class="sx-grid"><div class="sx-plot">${sebar(ROWS)}</div>${detail()}</div></section>
      ${silangHTML(ROWS)}${tabel(ROWS)}`;
  }

  function pasang(el){
    if (el.dataset.sxOn) return; el.dataset.sxOn = '1';
    el.addEventListener('click', e => {
      if (e.target.closest('[data-sx-unduh]')) return unduh();
      const q = e.target.closest('[data-sxq]'); if (q) { ST.q = ST.q === q.dataset.sxq ? 'all' : q.dataset.sxq; return gambar(); }
      const u = e.target.closest('[data-sxu]'); if (u) { ST.urut = u.dataset.sxu; return gambar(); }
      const p = e.target.closest('[data-sx]'); if (p) { ST.pilih = ST.pilih === p.dataset.sx ? null : p.dataset.sx; gambar();
        if (!p.closest('.sx')) el.querySelector('.sx-grid')?.scrollIntoView({ behavior:'smooth', block:'nearest' }); }
    });
    el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.sx-p')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles:true })); } });
  }

  window.renderSilang = function(el, scope){
    EL = el; pasang(el);
    if (ST.scope !== scope) { ST.scope = scope; ST.pilih = null; ST.q = 'all'; }
    if (!REKOM) el.innerHTML = '<section class="panel-x"><p class="sx-load">Memuat data BKN dan rekomendasi ANRI…</p></section>';
    persiapan().then(() => { IDX = null; ROWS = susun(ST.scope); gambar(); })
      .catch(e => { el.innerHTML = `<section class="panel-x"><p class="sx-err">Data pendukung gagal dimuat: ${esc(e.message)}</p></section>`; });
  };
  window.SILANG_API = { susun, indeks, persiapan, reset:() => { IDX = null; } };
})();
