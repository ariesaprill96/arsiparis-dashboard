/* Sub-tab "Profil arsiparis" di halaman Data BKN.
 * Data: window.BKN_PROFIL (assets/data_bkn_profil.js), angka rekap per instansi dari data BKN per orang.
 * renderProfil(rows) dipanggil dari render() halaman dengan baris instansi yang sedang tersaring.
 */
(function(){
  'use strict';
  const P = window.BKN_PROFIL; if (!P) return;
  const D = P.meta, C = P.c, N = C.i.length, Y = D.tahun;
  const $ = id => document.getElementById(id);
  const fmt = n => (n || 0).toLocaleString('id-ID');
  const pc = (n, t, d = 1) => t ? (n / t * 100).toLocaleString('id-ID', { minimumFractionDigits:d, maximumFractionDigits:d }) + '%' : '–';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const JC = ['--j-terampil','--j-mahir','--j-penyelia','--j-pertama','--j-muda','--j-madya','--j-utama'];
  // label kelompok (dihitung di sini supaya cukup satu sumber)
  const Y0 = 2016, MKE = [1,3,5,10,20], LJE = [2,4,6], USE = [25,30,35,40,45,50,55,60];
  const M = Object.assign({}, D, {
    mk:['< 1 th','1–3 th','3–5 th','5–10 th','10–20 th','≥ 20 th'], th:['< ' + Y0].concat(Array.from({ length:Y - Y0 + 1 }, (_, k) => String(Y0 + k))),
    lj:['< 2 th','2–4 th','4–6 th','≥ 6 th'], us:['< 25','25–29','30–34','35–39','40–44','45–49','50–54','55–59','≥ 60'],
    pj:[Y + ' atau sudah lewat'].concat([1,2,3,4,5].map(k => String(Y + k)), ['Lebih dari 5 tahun']) });
  const ember = (v, e) => { for (let k = 0; k < e.length; k++) if (v < e[k]) return k; return e.length; };
  const MIN = k => Math.min(...C[k].filter(v => v >= 0)), MAX = k => Math.max(...C[k].filter(v => v >= 0));
  const LIM = { u:[MIN('u'), MAX('u')], yc:[MIN('yc'), MAX('yc')], yj:[MIN('yj'), Math.min(Y, MAX('yj'))] };

  /* ---------- filter ---------- */
  const F = { j:new Set(), p:new Set(), g:new Set(), t:new Set(), r:new Set(), lj:new Set(), u:LIM.u.slice(), yc:LIM.yc.slice(), yj:LIM.yj.slice() };
  const aktif = () => F.j.size + F.p.size + F.g.size + F.t.size + F.r.size + F.lj.size
    + (F.u[0] > LIM.u[0] || F.u[1] < LIM.u[1]) + (F.yc[0] > LIM.yc[0] || F.yc[1] < LIM.yc[1]) + (F.yj[0] > LIM.yj[0] || F.yj[1] < LIM.yj[1]);
  function lolos(k){
    if (F.j.size && !F.j.has(C.j[k])) return false;
    if (F.p.size && !F.p.has(C.p[k])) return false;
    if (F.g.size && !F.g.has(C.g[k])) return false;
    if (F.t.size && !F.t.has(C.t[k])) return false;
    if (F.r.size && !F.r.has(C.r[k])) return false;
    if (F.lj.size && (C.lj[k] < 0 || !F.lj.has(ember(C.lj[k] / 10, LJE)))) return false;
    if ((F.u[0] > LIM.u[0] || F.u[1] < LIM.u[1]) && (C.u[k] < F.u[0] || C.u[k] > F.u[1])) return false;
    if ((F.yc[0] > LIM.yc[0] || F.yc[1] < LIM.yc[1]) && (C.yc[k] < F.yc[0] || C.yc[k] > F.yc[1])) return false;
    if ((F.yj[0] > LIM.yj[0] || F.yj[1] < LIM.yj[1]) && (C.yj[k] < F.yj[0] || C.yj[k] > F.yj[1])) return false;
    return true;
  }

  function jumlah(rows){
    const pilih = new Uint8Array(P.inst.length), idx = new Map(P.inst.map((n, k) => [n, k]));
    rows.forEach(r => { const k = idx.get(r.nama); if (k != null) pilih[k] = 1; });
    const z = { st:[0,0], stj:M.jenjang.map(() => [0,0]), kl:[0,0,0,0], mk:M.mk.map(() => 0), th:M.th.map(() => 0),
      lj:M.jenjang.map(() => M.lj.map(() => 0)), gol:M.gol.map(() => 0), lgp:[0,0], tp:M.tp.map(() => 0), rp:M.rp.map(() => 0),
      us:M.us.map(() => [0,0]), usj:M.jenjang.map(() => [0,0]), pj:M.jenjang.map(() => M.pj.map(() => 0)) };
    for (let k = 0; k < N; k++){
      if (!pilih[C.i[k]] || !lolos(k)) continue;
      const j = C.j[k], p = C.p[k];
      z.st[p]++; z.stj[j][p]++;
      if (C.k[k] >= 0) z.kl[C.k[k]]++;
      if (C.mk[k] >= 0) z.mk[ember(C.mk[k] / 10, MKE)]++;
      if (C.yc[k] > 0) z.th[C.yc[k] < Y0 ? 0 : Math.min(C.yc[k], Y) - Y0 + 1]++;
      if (C.lj[k] >= 0) z.lj[j][ember(C.lj[k] / 10, LJE)]++;
      if (C.g[k] >= 0){ z.gol[C.g[k]]++; if (C.g[k] < 3 && C.lg[k] >= 0) z.lgp[C.lg[k] < 40 ? 0 : 1]++; }
      z.tp[C.t[k]]++; z.rp[C.r[k]]++;
      if (C.u[k] > 0){ z.us[ember(C.u[k], USE)][p]++; z.usj[j][0] += C.u[k]; z.usj[j][1]++;
        const sisa = D.bup[j] - C.u[k]; z.pj[j][sisa <= 0 ? 0 : sisa <= 5 ? sisa : 6]++; }
    }
    z.total = z.st[0] + z.st[1];
    return z;
  }

  // baris batang mendatar: label | batang | angka | persen
  const baris = (items, total, opt = {}) => {
    const max = Math.max(1, ...items.map(i => i.v));
    return `<div class="pf-rows">${items.map(i => `<div class="pf-row${i.hl ? ' hl' : ''}"><span class="pf-l">${i.dot ? `<i style="background:var(${i.dot})"></i>` : ''}${esc(i.l)}</span>
      <span class="pf-b"><i style="width:${(i.v / max * 100).toFixed(1)}%${i.c ? ';background:' + i.c : ''}"></i></span>
      <b class="num">${fmt(i.v)}</b><span class="pf-p num">${pc(i.v, total, 1)}</span></div>`).join('')}</div>`;
  };

  function html(z){
    if (!z.total) return '<div class="card pf-empty">Tidak ada arsiparis yang sesuai saringan.</div>';
    const T = z.total;
    const kars = z.rp[0], baru = z.mk[0] + z.mk[1], tahan = z.lj.reduce((s, r) => s + r[2] + r[3], 0);
    const kpi = (l, v, c) => `<div class="pf-kpi"><div class="label">${l}</div><div class="value num">${v}</div><div class="sub">${c}</div></div>`;
    const kl = M.kl.map((l, i) => z.kl[i] ? `${l} ${fmt(z.kl[i])}` : '').filter(Boolean).join(' · ');
    // status per jenjang
    const stj = z.stj.map((v, i) => { const t = v[0] + v[1]; return t ? `<div class="pf-st"><span class="pf-l"><i style="background:var(${JC[i]})"></i>${M.jenjang[i]}</span>
      <span class="pf-sb" title="PNS ${fmt(v[0])} · PPPK ${fmt(v[1])}"><i class="pns" style="width:${(v[0] / t * 100).toFixed(1)}%"></i><i class="pppk" style="width:${(v[1] / t * 100).toFixed(1)}%"></i></span>
      <b class="num">${fmt(v[0])}</b><b class="num">${fmt(v[1])}</b><span class="pf-p num">${pc(v[1], t, 0)}</span></div>` : ''; }).join('');
    // lama di jenjang
    const LC = ['#d9e6f2','#9cc3e4','#e3a34a','#b5542c'];
    const lj = z.lj.map((v, i) => { const t = v.reduce((a, b) => a + b, 0); return t ? `<div class="pf-st pf-lj"><span class="pf-l"><i style="background:var(${JC[i]})"></i>${M.jenjang[i]}</span>
      <span class="pf-sb">${v.map((x, k) => `<i style="width:${(x / t * 100).toFixed(1)}%;background:${LC[k]}" title="${M.lj[k]}: ${fmt(x)}"></i>`).join('')}</span>
      <b class="num">${fmt(t)}</b><b class="num">${fmt(v[2] + v[3])}</b><span class="pf-p num">${pc(v[2] + v[3], t, 0)}</span></div>` : ''; }).join('');
    // tahun masuk: kolom
    const thMax = Math.max(1, ...z.th);
    const th = `<div class="pf-cols">${z.th.map((v, i) => `<div class="pf-col" title="${M.th[i]}: ${fmt(v)}"><span class="num">${v ? fmt(v) : ''}</span><i style="height:${(v / thMax * 100).toFixed(1)}%"></i><em>${i ? "'" + M.th[i].slice(2) : M.th[i]}</em></div>`).join('')}</div>`;
    const golP = z.gol.slice(0, 3).reduce((a, b) => a + b, 0), golK = z.gol.slice(3).reduce((a, b) => a + b, 0);
    return `
    <section class="pf-kpis" aria-label="Ringkasan profil">
      ${kpi('PPPK', pc(z.st[1], T), `${fmt(z.st[1])} PPPK · ${fmt(z.st[0])} PNS`)}
      ${kpi('Masa kerja &lt; 3 tahun', pc(baru, T), `${fmt(baru)} arsiparis`)}
      ${kpi('4 tahun atau lebih di jenjang', pc(tahan, T), `${fmt(tahan)} arsiparis`)}
      ${kpi('Latar pendidikan kearsipan', pc(kars, T), `${fmt(kars)} arsiparis`)}
    </section>

    <section class="block"><div class="block-head"><div><h2>Status kepegawaian</h2><span class="ctx-tag" data-ctx hidden></span>
      <p>PNS dan PPPK pada tiap jenjang.</p></div></div>
      <div class="card pf-card">
        <div class="pf-st pf-h"><span>Jenjang</span><span class="pf-leg"><i class="pns"></i>PNS <i class="pppk"></i>PPPK</span><span class="num">PNS</span><span class="num">PPPK</span><span class="num">% PPPK</span></div>
        ${stj}
        <div class="pf-st pf-t"><span class="pf-l">Jumlah</span><span></span><b class="num">${fmt(z.st[0])}</b><b class="num">${fmt(z.st[1])}</b><span class="pf-p num">${pc(z.st[1], T, 0)}</span></div>
        ${kl ? `<p class="pf-note">Kedudukan khusus: ${kl}.</p>` : ''}
      </div></section>

${D.usia ? usiaHTML(z, T) : ''}
    <section class="block"><div class="block-head"><div><h2>Masa kerja dan tahun masuk</h2><span class="ctx-tag" data-ctx hidden></span>
      <p>Masa kerja dihitung dari TMT CPNS/PPPK sampai ${esc(M.acuan_label)}.</p></div></div>
      <div class="grid-2 pf-g"><div class="card pf-card"><div class="pf-ch">Tahun masuk (TMT CPNS/PPPK)</div>${th}</div>
      <div class="card pf-card"><div class="pf-ch">Masa kerja</div>${baris(M.mk.map((l, i) => ({ l, v:z.mk[i] })), T)}</div></div></section>

    <section class="block"><div class="block-head"><div><h2>Lama di jenjang</h2><span class="ctx-tag" data-ctx hidden></span>
      <p>Dihitung dari TMT jabatan sampai ${esc(M.acuan_label)}.</p></div></div>
      <div class="card pf-card">
        <div class="pf-st pf-lj pf-h"><span>Jenjang</span><span class="pf-leg">${M.lj.map((l, k) => `<i style="background:${LC[k]}"></i>${l}`).join(' ')}</span><span class="num">Jumlah</span><span class="num">≥ 4 th</span><span class="num">%</span></div>
        ${lj}
      </div></section>

    <section class="block"><div class="block-head"><div><h2>Pendidikan</h2><span class="ctx-tag" data-ctx hidden></span>
      <p>Tingkat pendidikan dan rumpun jurusan.</p></div></div>
      <div class="grid-2 pf-g pf-g2"><div class="card pf-card"><div class="pf-ch">Rumpun jurusan</div>${baris(M.rp.map((l, i) => ({ l, v:z.rp[i], hl:i === 0 })).sort((a, b) => b.v - a.v), T)}</div>
      <div class="card pf-card"><div class="pf-ch">Tingkat pendidikan</div>${baris(M.tp.map((l, i) => ({ l, v:z.tp[i] })).filter(x => x.v), T)}</div></div></section>

    <section class="block"><div class="block-head"><div><h2>Golongan</h2><span class="ctx-tag" data-ctx hidden></span>
      <p>Golongan ruang PNS dan golongan PPPK.</p></div></div>
      <div class="grid-2 pf-g pf-g3"><div class="card pf-card"><div class="pf-ch">PNS · ${fmt(golP)}</div>${baris(M.gol.slice(0, 3).map((l, i) => ({ l:'Golongan ' + l, v:z.gol[i], c:'var(--ink)' })), golP)}
        ${z.lgp[1] ? `<p class="pf-note">${fmt(z.lgp[1])} PNS (${pc(z.lgp[1], golP, 0)}) berada 4 tahun atau lebih di golongan yang sama.</p>` : ''}</div>
      <div class="card pf-card"><div class="pf-ch">PPPK · ${fmt(golK)}</div>${baris(M.gol.slice(3).map((l, i) => ({ l:'Golongan ' + l, v:z.gol[i + 3], c:'var(--accent)' })).filter(x => x.v), golK)}</div></div></section>

    <p class="pf-src">Sumber: data BKN per arsiparis ${esc(M.periode)} (${esc(M.sumber)}), tanpa nama dan NIP; ditampilkan dalam bentuk rekap. Diperbarui per triwulan.</p>`;
  }

  function usiaHTML(z, T){
    const tot = z.us.reduce((a, v) => a + v[0] + v[1], 0); if (!tot) return '';
    const mx = Math.max(1, ...z.us.map(v => v[0] + v[1]));
    const cols = `<div class="pf-cols pf-cols-us">${z.us.map((v, i) => { const t = v[0] + v[1];
      return `<div class="pf-col" title="${M.us[i]} tahun: ${fmt(t)} (PNS ${fmt(v[0])}, PPPK ${fmt(v[1])})"><span class="num">${t ? fmt(t) : ''}</span>
        <div class="pf-stk" style="height:${(t / mx * 100).toFixed(1)}%"><i class="pppk" style="flex:${v[1]}"></i><i class="pns" style="flex:${v[0]}"></i></div><em>${M.us[i]}</em></div>`; }).join('')}</div>`;
    const sumU = z.usj.reduce((a, v) => a + v[0], 0), nU = z.usj.reduce((a, v) => a + v[1], 0);
    const rata = z.usj.map((v, i) => ({ l:M.jenjang[i], v:v[1] ? v[0] / v[1] : 0, n:v[1], dot:JC[i] })).filter(x => x.n);
    const rataH = `<div class="pf-rows">${rata.map(x => `<div class="pf-row pf-row-u"><span class="pf-l"><i style="background:var(${x.dot})"></i>${x.l}</span>
      <span class="pf-b"><i style="width:${(x.v / 65 * 100).toFixed(1)}%"></i></span><b class="num">${x.v.toLocaleString('id-ID', { maximumFractionDigits:1, minimumFractionDigits:1 })}</b><span class="pf-p num">${fmt(x.n)} org</span></div>`).join('')}</div>`;
    // perkiraan pensiun
    const pt = M.pj.map((_, k) => z.pj.reduce((a, r) => a + r[k], 0));
    const lima = pt.slice(0, 6).reduce((a, b) => a + b, 0), pmx = Math.max(1, ...pt.slice(0, 6));
    const pcols = `<div class="pf-cols pf-cols-p">${pt.slice(0, 6).map((v, k) => `<div class="pf-col"><span class="num">${fmt(v)}</span><i style="height:${(v / pmx * 100).toFixed(1)}%"></i><em>${k ? M.pj[k] : M.pj[0].replace(' atau sudah lewat', '*')}</em></div>`).join('')}</div>`;
    const ptab = `<div class="pf-pt"><div class="pf-pr pf-h"><span>Jenjang</span>${M.pj.slice(0, 6).map((l, k) => `<span class="num">${k ? l : l.split(' ')[0] + '*'}</span>`).join('')}<span class="num">Jumlah</span></div>
      ${z.pj.map((r, i) => { const s5 = r.slice(0, 6).reduce((a, b) => a + b, 0); return s5 ? `<div class="pf-pr"><span class="pf-l"><i style="background:var(${JC[i]})"></i>${M.jenjang[i]}</span>${r.slice(0, 6).map(v => `<span class="num">${v ? fmt(v) : '–'}</span>`).join('')}<b class="num">${fmt(s5)}</b></div>` : ''; }).join('')}</div>`;
    return `
    <section class="block"><div class="block-head"><div><h2>Usia</h2><span class="ctx-tag" data-ctx hidden></span>
      <p>Kelompok usia PNS dan PPPK, dan rata-rata usia per jenjang.</p></div></div>
      <div class="grid-2 pf-g"><div class="card pf-card"><div class="pf-ch">Kelompok usia (tahun) <span class="pf-leg"><i class="pns"></i>PNS <i class="pppk"></i>PPPK</span></div>${cols}</div>
      <div class="card pf-card"><div class="pf-ch">Rata-rata usia · ${(sumU / nU).toLocaleString('id-ID', { maximumFractionDigits:1, minimumFractionDigits:1 })} tahun</div>${rataH}</div></div></section>

    <section class="block"><div class="block-head"><div><h2>Perkiraan pensiun</h2><span class="ctx-tag" data-ctx hidden></span>
      <p>Arsiparis yang mencapai batas usia pensiun (BUP) dalam lima tahun: Ahli Utama 65, Ahli Madya 60, jenjang lain 58 tahun.</p></div></div>
      <div class="grid-2 pf-g"><div class="card pf-card"><div class="pf-ch">Per tahun · ${fmt(lima)} arsiparis (${pc(lima, tot, 1)})</div>${pcols}
        <p class="pf-note">* ${esc(M.pj[0])}. Perkiraan dari usia dalam tahun penuh pada data ${esc(M.periode)}.</p></div>
      <div class="card pf-card"><div class="pf-ch">Per jenjang</div>${ptab}</div></div></section>`;
  }

  /* ---------- panel filter ---------- */
  const chip = (grp, v, l) => `<button type="button" class="pf-chip" data-f="${grp}" data-v="${v}" aria-pressed="false">${esc(l)}</button>`;
  const rentang = (key, lbl, step = 1) => `<div class="pf-fg pf-fr"><div class="pf-fl">${lbl} <b id="pf-${key}-t"></b></div>
    <div class="pf-dr" data-r="${key}"><span class="pf-dr-tr"><i id="pf-${key}-fill"></i></span>
    <input type="range" min="${LIM[key][0]}" max="${LIM[key][1]}" step="${step}" value="${LIM[key][0]}" data-ri="0" aria-label="${lbl} minimum">
    <input type="range" min="${LIM[key][0]}" max="${LIM[key][1]}" step="${step}" value="${LIM[key][1]}" data-ri="1" aria-label="${lbl} maksimum"></div></div>`;
  function panel(){
    return `<div class="card pf-filter" id="pf-filter">
      <div class="pf-fh"><div><span class="pf-ft">Saring data</span><span class="pf-fn" id="pf-fn"></span></div><button type="button" class="btn-link" id="pf-reset" hidden>Reset saringan</button></div>
      <div class="pf-fgrid">
        <div class="pf-fg pf-wide"><div class="pf-fl">Jenjang</div><div class="pf-chips">${M.jenjang.map((l, k) => chip('j', k, l)).join('')}</div></div>
        <div class="pf-fg"><div class="pf-fl">Status</div><div class="pf-chips">${chip('p', 0, 'PNS')}${chip('p', 1, 'PPPK')}</div></div>
        ${D.usia ? rentang('u', 'Usia') : ''}
      </div>
      <details class="pf-more" id="pf-more"><summary>Saringan lain <span id="pf-more-n"></span></summary>
        <div class="pf-fgrid">
          ${rentang('yc', 'Tahun TMT CPNS/PPPK')}
          ${rentang('yj', 'Tahun TMT jabatan')}
          <div class="pf-fg"><div class="pf-fl">Lama di jenjang</div><div class="pf-chips">${M.lj.map((l, k) => chip('lj', k, l)).join('')}</div></div>
          <div class="pf-fg pf-wide"><div class="pf-fl">Golongan</div><div class="pf-chips">${M.gol.map((l, k) => chip('g', k, (k < 3 ? 'PNS ' : 'PPPK ') + l)).join('')}</div></div>
          <div class="pf-fg pf-wide"><div class="pf-fl">Tingkat pendidikan</div><div class="pf-chips">${M.tp.map((l, k) => chip('t', k, l)).join('')}</div></div>
          <div class="pf-fg pf-full"><div class="pf-fl">Rumpun jurusan</div><div class="pf-chips">${M.rp.map((l, k) => chip('r', k, l)).join('')}</div></div>
        </div></details>
    </div><div id="pf-out"></div>`;
  }
  let ROWS = [], deb = 0;
  const ulang = () => { clearTimeout(deb); deb = setTimeout(() => tulis(), 60); };
  function teksRentang(key){
    const [a, b] = F[key], t = $('pf-' + key + '-t'); if (!t) return;
    const ub = key === 'u' ? ' th' : '';
    t.textContent = (a === LIM[key][0] && b === LIM[key][1]) ? 'semua' : (a === b ? a + ub : `${a}–${b}${ub}`);
    const f = $('pf-' + key + '-fill'), L = LIM[key][1] - LIM[key][0] || 1;
    if (f){ f.style.left = ((a - LIM[key][0]) / L * 100) + '%'; f.style.right = ((LIM[key][1] - b) / L * 100) + '%'; }
  }
  function pasang(el){
    el.addEventListener('click', e => {
      const b = e.target.closest('.pf-chip');
      if (b){ const set = F[b.dataset.f], v = +b.dataset.v; set.has(v) ? set.delete(v) : set.add(v); b.setAttribute('aria-pressed', set.has(v)); ulang(); return; }
      if (e.target.closest('#pf-reset')){
        ['j','p','g','t','r','lj'].forEach(k => F[k].clear()); ['u','yc','yj'].forEach(k => { F[k] = LIM[k].slice(); });
        el.querySelectorAll('.pf-chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
        el.querySelectorAll('.pf-dr').forEach(r => { const k = r.dataset.r, [a, b2] = r.querySelectorAll('input'); a.value = LIM[k][0]; b2.value = LIM[k][1]; teksRentang(k); });
        ulang();
      }
    });
    el.addEventListener('input', e => {
      const r = e.target.closest('.pf-dr'); if (!r) return;
      const k = r.dataset.r, [a, b] = r.querySelectorAll('input'); let lo = +a.value, hi = +b.value;
      if (lo > hi){ if (e.target === a) { lo = hi; a.value = lo; } else { hi = lo; b.value = hi; } }
      F[k] = [lo, hi]; teksRentang(k); ulang();
    });
    ['u','yc','yj'].forEach(teksRentang);
  }
  function tulis(){
    const z = jumlah(ROWS), n = aktif();
    $('pf-out').innerHTML = html(z);
    $('pf-fn').innerHTML = `<b class="num">${fmt(z.total)}</b> arsiparis${n ? ' sesuai saringan' : ''}`;
    $('pf-reset').hidden = !n;
    const lain = F.g.size + F.t.size + F.r.size + F.lj.size + (F.yc[0] > LIM.yc[0] || F.yc[1] < LIM.yc[1]) + (F.yj[0] > LIM.yj[0] || F.yj[1] < LIM.yj[1]);
    $('pf-more-n').textContent = lain ? `· ${lain} aktif` : '';
    window.dispatchEvent(new Event('profil:render'));
  }
  window.renderProfil = function(rows){
    const el = $('profil-view'); if (!el || el.hidden) return;
    if (!$('pf-filter')){ el.innerHTML = panel(); pasang(el); }
    ROWS = rows; tulis();
  };
  window.PROFIL_META = M;
})();
