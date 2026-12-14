/* Sub-tab "Profil arsiparis" di halaman Data BKN.
 * Data: window.BKN_PROFIL (assets/data_bkn_profil.js), angka rekap per instansi dari data BKN per orang.
 * renderProfil(rows) dipanggil dari render() halaman dengan baris instansi yang sedang tersaring.
 */
(function(){
  'use strict';
  const P = window.BKN_PROFIL; if (!P) return;
  const M = P.meta;
  const $ = id => document.getElementById(id);
  const fmt = n => (n || 0).toLocaleString('id-ID');
  const pc = (n, t, d = 1) => t ? (n / t * 100).toLocaleString('id-ID', { minimumFractionDigits:d, maximumFractionDigits:d }) + '%' : '–';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const JC = ['--j-terampil','--j-mahir','--j-penyelia','--j-pertama','--j-muda','--j-madya','--j-utama'];

  function jumlah(rows){
    const z = { st:[0,0], stj:M.jenjang.map(() => [0,0]), kl:[0,0,0,0], mk:M.mk.map(() => 0), th:M.th.map(() => 0),
      lj:M.jenjang.map(() => M.lj.map(() => 0)), gol:M.gol.map(() => 0), lgp:[0,0], tp:M.tp.map(() => 0), rp:M.rp.map(() => 0), n:0,
      us:(M.us || []).map(() => [0,0]), usj:M.jenjang.map(() => [0,0]), pj:M.jenjang.map(() => (M.pj || []).map(() => 0)) };
    const add = (a, b) => b.forEach((v, i) => Array.isArray(v) ? add(a[i], v) : (a[i] += v));
    rows.forEach(r => { const x = P.inst[r.nama]; if (!x) return; z.n++; ['st','stj','kl','mk','th','lj','gol','lgp','tp','rp','us','usj','pj'].forEach(k => x[k] && add(z[k], x[k])); });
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
    if (!z.total) return '<div class="card pf-empty">Instansi yang dipilih belum ada di data profil.</div>';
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

${M.usia ? usiaHTML(z, T) : ''}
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

  window.renderProfil = function(rows){
    const el = $('profil-view'); if (!el || el.hidden) return;
    el.innerHTML = html(jumlah(rows));
  };
  window.PROFIL_META = M;
})();
