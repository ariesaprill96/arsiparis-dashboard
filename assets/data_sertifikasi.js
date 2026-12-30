/* Data Sertifikasi (sertifikasi.html): perbandingan antartahun dan rincian per tahun.
 * Angka di assets/data_sertifikasi.json, hanya rekap tanpa data per orang. */
window.DataSertifikasi = (() => {
  'use strict';
  const f = n => Math.round(n).toLocaleString('id'), p = (a, b) => b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '–', sum = (l, k) => l.reduce((s, x) => s + (k ? x[k] : x[1]), 0);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PAD = 'Pengelolaan Arsip Dinamis', gab = l => { const o = {}; l.forEach(([k, v]) => { o[k] = (o[k] || 0) + v; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  let D, el, th, sar = { s: '', j: '', a: '' };
  const batang = l => { const m = Math.max(1, ...l.map(x => x[1])); return l.map(x => `<div class="ds-b"><span>${esc(x[0])}</span><i><u style="width:${x[1] / m * 100}%"></u></i><b>${f(x[1])}</b></div>`).join(''); };

  function olah() {
    const y = D[th]; if (!y.angkatan) return { ...y, jt: 'lulus', ket: '' };
    const A = y.angkatan.filter((a, i) => (!sar.s || a.s === sar.s) && (sar.a === '' || i === +sar.a)), u = sar.j !== 'pad', pd = sar.j !== 'ujikom';
    const n = (u ? sum(A, 'u') : 0) + (pd ? sum(A, 'p') : 0), l = (u ? sum(A, 'bk') : 0) + (pd ? sum(A, 'p') - sum(A, 'pt') : 0), x = (u ? sum(A, 'tbk') : 0) + (pd ? sum(A, 'pt') : 0), np = sum(A, 'p');
    return { n, l, x, A: A.filter(a => (u && a.u) || (pd && a.p)), u, pd, tujuan: gab([...(u ? A.flatMap(a => a.tujuan) : []), ...(pd && np ? [[PAD, np]] : [])]), jab: u ? gab(A.flatMap(a => a.jab)) : [], inst: gab(A.flatMap(a => [...(u ? a.inst : []), ...(pd ? a.pinst : [])])).slice(0, 10) };
  }
  function rinci() {
    const d = olah(), y = D[th], sisa = d.n - d.l - d.x, s4 = y.angkatan ? ['Angkatan', d.A.length] : y.avg ? ['Rata-rata nilai', String(y.avg).replace('.', ',')] : ['Kegiatan', y.keg];
    const opt = (l, v) => l.map(o => `<option value="${o[0]}"${String(o[0]) === String(v) ? ' selected' : ''}>${esc(o[1])}</option>`).join('');
    el.querySelector('.ds-r').innerHTML = `<div class="ds-h"><h3>Tahun ${th}</h3>${y.angkatan ? `<div class="ds-f"><label>Sumber dana<select data-f="s">${opt([['', 'Semua'], ['PNBP', 'PNBP'], ['APBN', 'APBN (RM)']], sar.s)}</select></label><label>Jenis<select data-f="j">${opt([['', 'Semua'], ['ujikom', 'Uji kompetensi JFA'], ['pad', PAD]], sar.j)}</select></label><label>Angkatan<select data-f="a">${opt([['', 'Semua'], ...y.angkatan.map((a, i) => [i, a, a.s]).filter(a => !sar.s || a[2] === sar.s).map(a => [a[0], `${a[1].a} (${a[2]})`])], sar.a)}</select></label></div>` : ''}</div>
    <div class="ds-s"><div><span>Peserta</span><b>${f(d.n)}</b></div><div><span>Lulus</span><b>${f(d.l)}</b><em>${p(d.l, d.n)}</em></div><div><span>Tidak lulus</span><b>${f(d.x)}</b><em>${p(d.x, d.n)}</em></div><div><span>${s4[0]}</span><b>${s4[1]}</b></div></div>
    ${sisa > 0 ? `<p class="ds-k">${f(sisa)} peserta belum ada hasilnya.</p>` : ''}
    <div class="ds-g"><section><h4>Tujuan sertifikasi</h4>${batang(d.tujuan)}</section>${d.jab.length ? `<section><h4>Jabatan yang dituju${d.jt ? ', peserta lulus' : ''}</h4>${batang(d.jab)}</section>` : ''}</div>
    ${d.A ? `<section class="ds-t"><h4>Hasil per angkatan</h4><table><thead><tr><th>Angkatan</th><th>Sumber</th><th>Pelaksanaan</th><th>Metode</th><th class="n">Peserta</th><th class="n">Lulus</th><th class="n">Persen lulus</th></tr></thead><tbody>${d.A.map(a => { const n = (d.u ? a.u : 0) + (d.pd ? a.p : 0), l = (d.u ? a.bk : 0) + (d.pd ? a.p - a.pt : 0); return `<tr><td><b>${esc(a.a)}</b></td><td>${a.s}</td><td>${esc(a.t)}</td><td>${a.m}</td><td class="n">${f(n)}</td><td class="n">${f(l)}</td><td class="n">${p(l, n)}</td></tr>`; }).join('')}</tbody></table></section>` : ''}
    ${d.inst && d.inst.length ? `<section class="ds-i"><h4>Instansi dengan peserta terbanyak</h4><div>${batang(d.inst)}</div>${d.A ? '<p class="ds-k">Dijumlah dari daftar instansi terbanyak pada laporan tiap angkatan.</p>' : ''}</section>` : ''}`;
    el.querySelectorAll('.ds-f select').forEach(s => { s.onchange = () => { sar[s.dataset.f] = s.value; if (s.dataset.f === 's') sar.a = ''; rinci(); }; });
    el.querySelectorAll('.ds-y').forEach(b => b.setAttribute('aria-pressed', b.dataset.y === th));
  }
  function mulai(e, awal) {
    el = e;
    return fetch('assets/data_sertifikasi.json?v=20261230').then(r => r.json()).then(j => {
      D = j; const Y = Object.keys(D).sort(), m = Math.max(...Y.map(y => D[y].n)); th = awal || Y[Y.length - 1];
      el.innerHTML = `<h2>Peserta dan kelulusan, <em>${Y[0]}–${Y[Y.length - 1]}</em></h2><div class="ds-l"><span><i></i>Lulus</span><span><i class="x"></i>Tidak lulus</span></div>
      <div class="ds-c">${Y.map(y => { const d = D[y]; return `<button type="button" class="ds-y" data-y="${y}" aria-label="${y}: ${f(d.n)} peserta, ${p(d.l, d.n)} lulus"><b>${f(d.n)}</b><i class="x" style="height:${d.x / m * 170}px"></i><i style="height:${d.l / m * 170}px"></i><strong>${y}</strong><span>${p(d.l, d.n)} lulus</span></button>`; }).join('')}</div><p class="ds-k">Data 2026 sampai Angkatan VI (PNBP).</p><div class="ds-r" aria-live="polite"></div>`;
      el.querySelectorAll('.ds-y').forEach(b => { b.onclick = () => { th = b.dataset.y; sar = { s: '', j: '', a: '' }; rinci(); }; }); rinci();
    });
  }
  return { mulai };
})();
