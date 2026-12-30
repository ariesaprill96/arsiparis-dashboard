/* Profil lengkap pada panel rincian instansi: kebutuhan (sudah ada), data BKN, dan pengawasan.
 * Dipanggil openDetail() di dashboard.html. Data dimuat saat panel pertama kali dibuka. */
window.ProfilInstansi = (() => {
  'use strict';
  const V = '20261230', f = n => Math.round(n).toLocaleString('id'), k2 = n => n.toFixed(2).replace('.', ','), sum = a => a.reduce((s, v) => s + (v || 0), 0);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const KAT = { AA: 'Sangat memuaskan', A: 'Memuaskan', BB: 'Sangat baik', B: 'Baik', CC: 'Cukup', C: 'Kurang', D: 'Sangat kurang' };
  const BL = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const ALIAS = { 'Kejaksaan Agung': 'Kejaksaan', 'Kementerian Badan Usaha Milik Negara': 'Badan Pengelolaan BUMN (BP BUMN)' };
  let siap = null, nomor = 0;
  const json = u => fetch(u).then(r => { if (!r.ok) throw r.status; return r.json(); });
  const skrip = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  function muat() {
    if (!siap) siap = Promise.all([
      json('./assets/profil_instansi.json?v=' + V).catch(() => null),
      json('./assets/pengawasan_instansi.json?v=' + V).catch(() => null),
      (window.BKN_TREN_2026 ? Promise.resolve() : skrip('./assets/data_bkn_tren_2026.js?v=20261202')).then(() => window.BKN_TREN_2026).catch(() => null),
      fetch(SUPABASE_URL + '/rest/v1/rpc/bkn_tren_json', { method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: '{}' }).then(r => r.ok ? r.json() : null).catch(() => null)
    ]);
    return siap;
  }

  /* Tren bulanan: arsip Mei–September 2026, selebihnya langsung dari Supabase. */
  function tren(T, db, nama) {
    const S = {}, ada = Array.isArray(db) && db.length ? new Set(db.map(s => s.key)) : null, himp = new Set(nama);
    if (T) { const baris = T.nama.map((n, i) => himp.has(n) ? T.total[i] : null).filter(Boolean);
      T.snapshot.forEach((s, i) => { if (ada && s.bulan >= 10 && !ada.has(s.key)) return; const v = baris.map(b => b[i]).filter(x => x != null); if (v.length) S[s.key] = { t: (s.tahun || 2026) * 12 + (s.bulan - 1) % 12, v: sum(v) }; }); }
    if (ada) db.forEach(s => { const p = String(s.date || '').split('-').map(Number), v = (s.rows || []).filter(r => himp.has(r[0])).map(r => +r[1] || 0); if (p.length === 3 && v.length) S[s.key] = { t: p[0] * 12 + p[1] - 1, v: sum(v) }; });
    return Object.values(S).sort((a, b) => a.t - b.t).slice(-8);
  }
  function garis(L) {
    const W = 600, H = 132, x0 = 26, x1 = W - 30, lo = Math.min(...L.map(p => p.v)), hi = Math.max(...L.map(p => p.v)), r = Math.max(hi - lo, hi * .04, 2), X = i => x0 + (x1 - x0) * i / (L.length - 1), Y = v => 92 - (v - (lo + hi) / 2) / r * 42 - 8;
    return `<svg class="pi-tren" viewBox="0 0 ${W} ${H}" role="img" aria-label="Jumlah arsiparis per bulan"><polyline points="${L.map((p, i) => X(i).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ')}"/>${L.map((p, i) => { const z = i === L.length - 1; return `<circle cx="${X(i)}" cy="${Y(p.v)}" r="${z ? 5 : 3.5}"${z ? ' class="z"' : ''}/><text x="${X(i)}" y="${Y(p.v) - 12}"${z ? ' class="z"' : ''}>${f(p.v)}</text><text class="bl" x="${X(i)}" y="${H - 6}">${BL[p.t % 12]}</text>`; }).join('')}</svg>`;
  }
  const kolom = (lab, v) => { const m = Math.max(1, ...v); return `<div class="pi-kol">${v.map((n, i) => `<div><b>${f(n)}</b><i style="height:${n ? Math.max(2, n / m * 72) : 0}px"></i><span>${esc(lab[i])}</span></div>`).join('')}</div>`; };
  const batang = l => { const m = Math.max(1, ...l.map(x => x[1])), t = sum(l.map(x => x[1])) || 1; return l.map(x => `<div class="pi-bar"><span>${esc(x[0])}</span><i><u style="width:${x[1] / m * 100}%"></u></i><b>${f(x[1])}</b><em>${(x[1] / t * 100).toFixed(1).replace('.', ',')}%</em></div>`).join(''); };

  function bagianBKN(P, T, db, nama, label) {
    const a = nama.map(n => P && P.inst[n]).filter(Boolean), L = tren(T, db, nama); if (!a.length && L.length < 2) return '';
    let h = `<section class="pi-s" id="pi-bkn"><h3>Data BKN</h3>`;
    if (L.length > 1) { const d = L[L.length - 1].v - L[0].v; h += `<h4>Jumlah arsiparis per bulan</h4><p class="pi-k">${d ? `${d > 0 ? 'Bertambah' : 'Berkurang'} ${f(Math.abs(d))} orang sejak ${BL[L[0].t % 12]} ${Math.floor(L[0].t / 12)}` : `Tidak berubah sejak ${BL[L[0].t % 12]} ${Math.floor(L[0].t / 12)}`}</p>${garis(L)}`; }
    if (a.length) {
      const g = i => a[0][i].map((_, k) => sum(a.map(r => r[i][k]))), pn = sum(a.map(r => r[0])), pk = sum(a.map(r => r[1])), n = pn + pk, us = sum(a.map(r => r[2])) / n, pe = g(3), di = g(5);
      const dk = [['SLTA', di[0]], ['Diploma I–III', di[1] + di[2]], ['S-1/D-IV', di[3] + di[4]], ['S-2', di[5]], ['S-3', di[6]]].filter(x => x[1]);
      h += `<h4>Status pegawai</h4><div class="pi-dua"><i style="flex:${pn}"></i><i class="b" style="flex:${pk}"></i></div><div class="pi-dl"><span><i></i>PNS <b>${f(pn)}</b> ${Math.round(pn / n * 100)}%</span><span><i class="b"></i>PPPK <b>${f(pk)}</b> ${Math.round(pk / n * 100)}%</span></div>
      <h4>Usia</h4><p class="pi-k">Rata-rata ${us.toFixed(1).replace('.', ',')} tahun</p>${kolom(P.usia, g(4))}
      <h4>Pendidikan</h4>${batang(dk)}
      <h4>Mencapai batas usia pensiun</h4><p class="pi-k">${sum(pe) ? `${f(sum(pe))} orang sampai ${P.tahun + 5}` : `Tidak ada sampai ${P.tahun + 5}`}</p>${sum(pe) ? kolom(pe.map((_, i) => P.tahun + i), pe) : ''}
      <p class="md-src">Status, usia, pendidikan, dan pensiun: data BKN per ${esc(P.periode)}.</p>`;
    }
    return h + '</section>';
  }

  function cariPengawasan(W, d) {
    if (!W) return null; const ref = (window.PADANAN_REKOMENDASI || {})[d.nama], c = [norm(d.nama), norm(ref), norm(ALIAS[d.nama])].filter(Boolean);
    return W.data.find(x => (x.d === 1) === (d.kategori === 'Provinsi') && c.includes(norm(x.n))) || null;
  }
  function bagianAwas(W, x) {
    const grup = W.data.filter(y => y.v != null && y.d === x.d && (x.d || y.g === x.g)).sort((a, b) => b.v - a.v), I = W.indikator[x.d];
    const jenis = x.d ? 'pemerintah provinsi' : x.g === 'Kementerian' ? 'kementerian' : x.g === 'LPNK' ? 'lembaga pemerintah nonkementerian' : 'lembaga negara dan lainnya';
    let h = '<section class="pi-s" id="pi-awas"><h3>Pengawasan kearsipan 2025</h3>';
    if (x.v != null) {
      const rt = sum(grup.map(y => y.v)) / grup.length, lo = Math.floor(Math.min(...grup.map(y => y.v)) / 10) * 10, X = v => (v - lo) / (100 - lo) * 100, pos = 1 + grup.filter(y => y.v > x.v).length;
      h += `<div class="pi-nl"><div><span>Nilai hasil pengawasan</span><b>${k2(x.v)}</b><em>${x.k ? esc(x.k) + ' · ' + (KAT[x.k] || '') : ''}</em></div>${x.e != null ? `<div><span>Eksternal</span><b>${k2(x.e)}</b></div><div><span>Internal</span><b>${k2(x.i)}</b></div>` : ''}${x.t != null ? `<div><span>Digitalisasi arsip</span><b>${k2(x.t)}</b><em>${esc(x.tk || '')}</em></div>` : ''}</div>
      <h4>Posisi di antara ${grup.length} ${jenis}</h4><p class="pi-k">Peringkat ${pos}, ${x.v >= rt ? 'di atas' : 'di bawah'} rata-rata ${k2(rt)}</p>
      <div class="pi-pos">${grup.map(y => `<i${y === x ? ' class="z"' : ''} style="left:${X(y.v)}%" title="${esc(y.sg || y.n)}: ${k2(y.v)}"></i>`).join('')}<u style="left:${X(rt)}%"></u></div><div class="pi-sk"><span>${lo}</span><span>100</span></div>`;
    }
    if (x.l) h += `<h4>Aspek SDM kearsipan</h4>${I.map((q, i) => { const l = x.l[i]; return `<div class="pi-as"><span>${esc(q.j)}</span><div class="pi-lv" aria-hidden="true">${[1, 2, 3, 4].map(n => `<i${l >= n ? ' class="on"' : ''}></i>`).join('')}</div><b>${l == null ? '–' : l + ' dari 4'}</b><small>${l == null ? 'Tidak dinilai' : esc(q.l[l])}</small></div>`; }).join('')}`;
    if (x.c) h += `<p class="md-note">${esc(x.c)}</p>`;
    return h + `<p class="md-src">Sumber: ${esc(W.sumber)}.</p></section>`;
  }

  function isi(d, namaBKN) {
    const no = ++nomor, body = document.getElementById('modal-body'), kep = body.closest('.modal').querySelector('.modal-header');
    kep.querySelector('.pi-nav')?.remove();
    muat().then(([P, W, T, db]) => {
      if (no !== nomor || !document.getElementById('overlay').classList.contains('open')) return;
      const nama = namaBKN ? (P && P.inst[namaBKN] ? [namaBKN] : namaBKN.split(' + ')) : [], x = cariPengawasan(W, d);
      const h1 = nama.length ? bagianBKN(P, T, db, nama) : '', h2 = x ? bagianAwas(W, x) : ''; if (!h1 && !h2) return;
      const st = body.querySelector('.md-stats');
      st.id = 'pi-butuh';
      if (x && x.v != null) { st.classList.add('pi-4'); st.insertAdjacentHTML('beforeend', `<div><span>Pengawasan</span><b>${k2(x.v)}</b></div>`); }
      body.insertAdjacentHTML('beforeend', h1 + h2); // tombol admin tetap di bawah bagian Kebutuhan
      const nav = [['pi-butuh', 'Kebutuhan'], h1 && ['pi-bkn', 'Data BKN'], h2 && ['pi-awas', 'Pengawasan']].filter(Boolean);
      kep.insertAdjacentHTML('beforeend', `<nav class="pi-nav" aria-label="Bagian profil">${nav.map((n, i) => `<button type="button" data-ke="${n[0]}"${i ? '' : ' aria-current="true"'}>${n[1]}</button>`).join('')}</nav>`);
      const kotak = body.closest('.modal'), gulir = [kotak, body].find(e => /auto|scroll/.test(getComputedStyle(e).overflowY)) || kotak, tb = [...kep.querySelectorAll('.pi-nav button')];
      const tinggi = () => gulir === kotak ? kep.offsetHeight : 0, atas = e => e.getBoundingClientRect().top - gulir.getBoundingClientRect().top - tinggi();
      const tandai = () => { let a = 0; tb.forEach((b, i) => { if (atas(document.getElementById(b.dataset.ke)) < 60) a = i; }); if (gulir.scrollTop + gulir.clientHeight >= gulir.scrollHeight - 4) a = tb.length - 1; tb.forEach((b, i) => i === a ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); };
      tb.forEach((b, i) => { b.onclick = () => gulir.scrollTo({ top: i ? gulir.scrollTop + atas(document.getElementById(b.dataset.ke)) - 14 : 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });
      gulir.onscroll = tandai;
    }).catch(e => console.error('Profil instansi', e));
  }
  return { isi };
})();
