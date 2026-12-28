/* Halaman Pengawasan dan Sertifikasi di Beranda ekatra.
 * Data: assets/ekatra/pengawasan.json dan assets/ekatra/sertifikasi.json.
 * Jadwal sertifikasi diubah di sertifikasi.json; status angkatan dihitung sendiri dari tanggal hari ini (WIB). */
(function () {
  'use strict';
  const { $, esc, f, pc, bar, cols, tot, noB } = EK;
  const dua = v => v == null ? '–' : v.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const simpan = {}, muat = n => simpan[n] || (simpan[n] = fetch(`assets/ekatra/${n}.json?v=20261228d`).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); }).catch(e => { delete simpan[n]; throw e; }));
  const gagal = (id, ulang) => { $(id).innerHTML = '<div class="gagal" style="padding:40px 0"><p>Data gagal dimuat. Periksa koneksi internet.</p><button>Muat ulang</button></div>'; $(id).querySelector('button').onclick = ulang; };
  const pilihan = (a, now, k) => `<div class="fil">${a.map(([v, t]) => `<button data-${k}="${esc(v)}" aria-pressed="${v === now}">${esc(t)}</button>`).join('')}</div>`;

  /* ---------------- Pengawasan ---------------- */
  const KAT = [['AA', 'Sangat Memuaskan', 'j6'], ['A', 'Memuaskan', 'j5'], ['BB', 'Sangat Baik', 'j4'], ['B', 'Baik', 'j3'], ['CC', 'Cukup', 'j2'], ['C', 'Kurang', 'j1'], ['D', 'Sangat Kurang', 'j0']];
  const NK = Object.fromEntries(KAT.map(k => [k[0], k])), terang = k => ['j0', 'j1', 'j2'].includes(NK[k][2]);
  const KW = [['I', 'SDM memadai, nilai tinggi', 'mi'], ['II', 'SDM kurang, nilai tinggi', 'hot'], ['III', 'SDM kurang, nilai rendah', 'hot'], ['IV', 'SDM memadai, nilai rendah', 'mi']];
  let P = null, w = 0, m = 'v', kat = '', grp = '', cari = '', batas = 24, buka = '';
  const nilai = r => m === 'v' ? r.v : r.t, kt = r => m === 'v' ? r.k : r.tk;
  const D_ = n => EK.D().find(r => r.n === n);
  const nama = r => r.d ? r.n.replace('Provinsi ', '') : r.n;
  const kuadran = r => { const x = r.D; if (!x || !x.s || !x.B || r.v == null) return null; const p = x.A / x.B * 100; return r.v >= 80 ? (p >= 50 ? 0 : 1) : (p >= 50 ? 3 : 2); };
  const cekSilang = r => { const x = r.D, a = r.l && r.l[0], o = []; if (!x || a == null) return o;
    if (a === 0 && x.A > 0) o.push(`LAKE: belum ada arsiparis. Data BKN: ${f(x.A)} arsiparis.`);
    if (a >= 3 && !x.s) o.push(`LAKE: sudah memiliki rekomendasi ANRI (Level ${a}). Data ANRI: rekomendasi belum tercatat.`);
    if (a <= 2 && x.s && x.t && x.t <= 2025) o.push(`Data ANRI: rekomendasi ${x.t}. LAKE: Level ${a}, belum direkomendasikan.`); return o; };

  function pengawasan() {
    if (!P) { $('pengawasan').innerHTML = '<p class="mut" style="padding:40px 0">Memuat data…</p>'; return muat('pengawasan').then(x => { P = x; P.data.forEach(r => { r.D = D_(r.n); }); if (!$('pengawasan').hidden) pengawasan(); }).catch(() => gagal('pengawasan', pengawasan)); }
    const L = P.data.filter(r => r.d === w), N = L.filter(r => nilai(r) != null), rata = N.reduce((a, r) => a + nilai(r), 0) / N.length, c = KAT.map(k => [k, N.filter(r => kt(r) === k[0]).length]).filter(x => x[1]), tk = N.filter(r => !kt(r)).length, mx = Math.max(...c.map(x => x[1]));
    const sebut = w ? 'provinsi' : 'instansi pusat';
    $('pengawasan').innerHTML = `<div class="hero" style="align-items:end"><div><h1>Hasil pengawasan kearsipan 2025</h1>
      <div class="fil besar">${[[0, 'Instansi pusat'], [1, 'Provinsi']].map(x => `<button data-pw="${x[0]}" aria-pressed="${x[0] === w}">${x[1]}</button>`).join('')}</div></div>
      <div><div class="big"><b>${dua(rata)}</b><span class="mut">rata-rata ${m === 'v' ? 'nilai hasil pengawasan' : 'nilai digitalisasi arsip'}, ${N.length} ${sebut}</span></div></div></div>
      <div class="g"><div class="card s12">${pilihan([['v', 'Nilai hasil pengawasan'], ['t', 'Digitalisasi arsip']], m, 'pm')}</div>
      <div class="s8" id="ppeta">${w ? petaP() : ''}</div>
      <div class="card ${w ? 's4' : 's12'} polos"><h2>Kategori</h2><div class="${w ? '' : 'kat2'}">${c.map(([k, n]) => `<button class="row" data-pk="${k[0]}" aria-pressed="${kat === k[0]}"><b><i class="cip" style="background:var(--${k[2]})"></i>${k[0]} · ${k[1]}</b><em>${n}</em><small>${pc(n, N.length)} dari ${sebut} yang dinilai</small>${bar(n, mx)}</button>`).join('')}</div>${tk ? `<p class="mut kecil">${tk} instansi tidak diberi kategori.</p>` : ''}</div>
      <div class="s12" id="pdaf"></div>
      <div class="card s12"><h2>Aspek sumber daya manusia kearsipan</h2><p class="mut" style="margin:-10px 0 24px">Level 0 sampai 4 menurut LAKE 2025, ${L.filter(r => r.l).length} ${sebut}. Klik bagian grafik untuk melihat daftarnya.</p><div id="pasp"></div></div>
      <div class="card s12"><h2>Nilai pengawasan dan keterisian arsiparis</h2><div id="psil"></div></div>
      <p class="s12 mut kecil">Sumber: ${esc(P.sumber)}. NHP = 60% nilai eksternal + 40% nilai internal. Nilai digitalisasi = 70% ASKE + 30% kebijakan. Instrumen instansi pusat dan provinsi berbeda, sehingga tidak digabung.${w ? '' : ' Perguruan tinggi negeri tidak ditampilkan.'}</p></div>`;
    daftar(); aspek(); silang();
  }
  function petaP() {
    const by = Object.fromEntries(P.data.filter(r => r.d).map(r => [nama(r), r]));
    return `<svg class="map pp" viewBox="0 0 1000 400" role="img" aria-label="Peta kategori hasil pengawasan per provinsi">${EK.PP().map(p => { const r = by[p.n], k = r && kt(r); return `<path class="w" d="${p.d}" ${r && r.D ? `data-i="${r.D.i}"` : ''} style="fill:${k ? `var(--${NK[k][2]})` : 'var(--cx)'};${kat && k !== kat ? 'opacity:.25' : ''}" data-x="${esc(p.n)}|${k ? dua(nilai(r)) : '–'}|${k ? k + ', ' + NK[k][1] : 'Belum dinilai'}"/>`; }).join('')}</svg>`;
  }
  function daftar() {
    const G = [...new Set(P.data.filter(r => r.d === w && r.g).map(r => r.g))];
    const L = P.data.filter(r => r.d === w && nilai(r) != null && (!kat || kt(r) === kat) && (!grp || r.g === grp) && (r.n + ' ' + (r.sg || '')).toLowerCase().includes(cari.toLowerCase())).sort((a, b) => nilai(b) - nilai(a));
    if (!$('pq')) $('pdaf').innerHTML = `<div class="alat pg"><input id="pq" placeholder="Cari instansi" aria-label="Cari instansi" autocomplete="off" value="${esc(cari)}"><select id="pgr" aria-label="Kelompok"><option value="">Semua kelompok</option>${G.map(g => `<option>${esc(g)}</option>`).join('')}</select><select id="pkt" aria-label="Kategori"><option value="">Semua kategori</option>${KAT.map(k => `<option value="${k[0]}">${k[0]} · ${k[1]}</option>`).join('')}</select><span id="pn" role="status"></span></div><div class="dk" id="pl"></div><p style="padding:26px 0 0"><button class="pri" id="plagi">Tampilkan lagi</button></p>`;
    $('pgr').value = grp; $('pkt').value = kat; $('pn').textContent = `${L.length} ${w ? 'provinsi' : 'instansi'}`; $('plagi').hidden = L.length <= batas;
    $('pl').innerHTML = L.slice(0, batas).map(r => { const k = kt(r); return `<button class="kt nl2" ${r.D ? `data-i="${r.D.i}"` : 'disabled'}><span class="ju">${dua(nilai(r))}</span><span class="bar"><i style="width:${Math.min(100, nilai(r))}%"></i></span><b>${esc(r.sg || nama(r))}</b>${r.sg && r.sg !== r.n ? `<span class="nl">${esc(r.n)}</span>` : ''}<span class="nk">${k ? `<strong>${k}</strong> ${NK[k][1]}` : 'Tidak diberi kategori'}</span></button>`; }).join('') || '<p class="mut">Tidak ada instansi yang cocok.</p>';
    document.querySelectorAll('[data-pk]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pk === kat)); if (w) $('ppeta').innerHTML = petaP();
  }
  function aspek() {
    const L = P.data.filter(r => r.d === w && r.l), I = P.indikator[w], j = ['j0', 'j1', 'j3', 'j4', 'j6'];
    $('pasp').innerHTML = I.map((x, i) => { const n = [0, 1, 2, 3, 4].map(v => L.filter(r => r.l[i] === v)), na = L.filter(r => r.l[i] == null); const [bi, bv] = buka.split('-'), pil = +bi === i && buka ? (bv === 'x' ? na : n[bv]) : null;
      return `<div class="asp"><div><h3>${esc(x.j)}</h3><p class="mut">${esc(x.q)}</p></div><div><div class="lajur">${n.map((a, v) => a.length ? `<button style="flex:${a.length};background:var(--${j[v]});color:var(--${v > 1 ? 'bg' : 'ink'})" data-pa="${i}-${v}" aria-pressed="${buka === i + '-' + v}" aria-label="Level ${v}, ${esc(x.l[v])}: ${a.length}" data-x="Level ${v}|${a.length}|${esc(x.l[v])}">${a.length / L.length > .05 ? a.length : ''}</button>` : '').join('')}${na.length ? `<button style="flex:${na.length};background:var(--bg);box-shadow:inset 0 0 0 1px var(--line)" data-pa="${i}-x" aria-label="Tidak dinilai: ${na.length}" data-x="Tidak dinilai|${na.length}|">${na.length}</button>` : ''}</div>
        <div class="lv">${x.l.map((t, v) => `<span><i class="cip" style="background:var(--${j[v]})"></i>${v}. ${esc(t)} <b>${n[v].length}</b></span>`).join('')}${na.length ? `<span><i class="cip" style="background:var(--bg)"></i>Tidak dinilai <b>${na.length}</b></span>` : ''}</div>
        ${pil ? `<div class="ldf"><p>${bv === 'x' ? 'Tidak dinilai pada indikator ini.' : `<b>Level ${bv}.</b> ${esc(x.p[bv])}`}</p>${pil.map(r => r.D ? `<button data-i="${r.D.i}">${esc(r.sg || nama(r))}</button>` : `<span>${esc(r.sg || nama(r))}</span>`).join('')}</div>` : ''}</div></div>`; }).join('');
  }
  function silang() {
    const L = P.data.filter(r => r.d === w), T = L.filter(r => kuadran(r) != null), W = 1000, H = 470, X = p => 50 + Math.sqrt(Math.min(150, p) / 150) * 930, y0 = Math.min(50, Math.floor(Math.min(...T.map(r => r.v)) / 10) * 10), Y = v => 20 + (100 - v) / (100 - y0) * 400;
    const n = [0, 1, 2, 3].map(k => T.filter(r => kuadran(r) === k)), cs = L.map(r => [r, cekSilang(r)]).filter(x => x[1].length), yt = []; for (let v = y0; v <= 100; v += 10) yt.push(v);
    $('psil').innerHTML = `<p class="mut" style="margin:-10px 0 18px">${T.length} ${w ? 'provinsi' : 'instansi pusat'} yang sudah dinilai dan sudah direkomendasi. Batas: keterisian 50% dan nilai 80.</p>
      <div class="sil"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sebaran keterisian arsiparis dan nilai hasil pengawasan">${yt.map(v => `<line x1="50" x2="980" y1="${Y(v)}" y2="${Y(v)}" class="${v === 80 ? 'bts' : 'gr'}"/><text x="40" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('')}<line y1="20" y2="420" x1="${X(50)}" x2="${X(50)}" class="bts"/>${[0, 5, 10, 25, 50, 100, 150].map(p => `<text x="${X(p)}" y="444" text-anchor="middle">${p}%${p === 150 ? '+' : ''}</text>`).join('')}<text x="515" y="466" text-anchor="middle">Keterisian arsiparis</text>${T.map(r => { const k = kuadran(r); return `<circle cx="${X(r.D.A / r.D.B * 100).toFixed(1)}" cy="${Y(r.v).toFixed(1)}" r="7" class="${KW[k][2]}" data-i="${r.D.i}" data-x="${esc(r.sg || nama(r))}|${dua(r.v)}|Keterisian ${pc(r.D.A, r.D.B)}. Kuadran ${KW[k][0]}: ${KW[k][1]}"/>`; }).join('')}</svg></div>
      <div class="kw4">${KW.map((k, i) => `<div><h3>${k[1]}</h3><p class="mut">Kuadran ${k[0]}, ${n[i].length} ${w ? 'provinsi' : 'instansi'}</p><div class="ldf">${n[i].sort((a, b) => a.v - b.v).slice(0, 60).map(r => `<button data-i="${r.D.i}">${esc(r.sg || nama(r))}</button>`).join('') || '<span class="mut">–</span>'}</div></div>`).join('')}</div>
      ${cs.length ? `<details class="buka"><summary>Perlu dicek: laporan pengawasan dan data ANRI/BKN tidak sejalan <em>${cs.length}</em></summary>${cs.map(([r, o]) => `<div class="kv"><span>${o.map(esc).join('<br>')}</span><b>${r.D ? `<button data-i="${r.D.i}">${esc(r.sg || nama(r))}</button>` : esc(r.sg || nama(r))}</b></div>`).join('')}</details>` : ''}`;
  }
  /* Dipakai halaman instansi */
  function rinci(r) {
    const el = $('pgw'); if (!el) return;
    muat('pengawasan').then(p => { const x = p.data.find(q => q.n === r.n), e = $('pgw'); if (!e || !x || EK.cur() !== r) return; const I = p.indikator[x.d], k = (l, v) => `<div class="kv"><span>${l}</span><b>${v}</b></div>`;
      e.innerHTML = (x.v != null ? k('Nilai hasil pengawasan 2025', `${dua(x.v)}${x.k ? ' (' + x.k + ')' : ''}`) + (x.e != null ? k('Eksternal / internal', `${dua(x.e)} / ${dua(x.i)}`) : '') + k('Digitalisasi arsip', `${dua(x.t)}${x.tk ? ' (' + x.tk + ')' : ''}`) : '') + (x.l ? I.map((q, i) => k(esc(q.j), x.l[i] == null ? 'Tidak dinilai' : `Level ${x.l[i]}<br><span class="mut" style="font-weight:400">${esc(q.l[x.l[i]])}</span>`)).join('') : '') + (x.c ? `<p class="mut kecil">${esc(x.c)}</p>` : ''); }).catch(() => {});
  }

  /* ---------------- Sertifikasi ---------------- */
  const TAB = [['jadwal', 'Jadwal'], ['persyaratan', 'Persyaratan'], ['dokumen', 'Dokumen dan tarif'], ['metode', 'Metode dan bobot nilai'], ['hasil', 'Hasil'], ['kompetensi', 'Standar kompetensi'], ['tautan', 'Tautan']];
  const BL = { jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, jun: 5, jul: 6, ags: 7, agu: 7, agt: 7, sep: 8, okt: 9, nov: 10, des: 11 }, HR = 864e5;
  let S = null, tab = 'jadwal', th = '', jj = 'ahli_pertama', kq = '';
  const hariIni = () => { const [y, b, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date()).split('-').map(Number); return Date.UTC(y, b - 1, d); };
  function rentang(t) { const x = /(\d{1,2})(?:\s+([A-Za-z]+))?\s*[–-]\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(t); if (!x) return null; const b2 = BL[x[4].slice(0, 3).toLowerCase()], b1 = x[2] ? BL[x[2].slice(0, 3).toLowerCase()] : b2; return [Date.UTC(+x[5] - (b1 > b2 ? 1 : 0), b1, +x[1]), Date.UTC(+x[5], b2, +x[3])]; }
  function status(a) { const t = hariIni(), d = rentang(a[1]), l = rentang(a[2]), h = n => n === 0 ? 'hari ini' : n === 1 ? 'besok' : n + ' hari lagi'; if (!l) return ['', '']; if (t > l[1]) return ['selesai', 'Selesai']; if (t >= l[0]) return ['kini', 'Berlangsung']; if (d && t >= d[0] && t <= d[1]) return ['kini', 'Pendaftaran dibuka, ditutup ' + h((d[1] - t) / HR)]; if (d && t < d[0]) return ['nanti', 'Pendaftaran dibuka ' + h((d[0] - t) / HR)]; return ['kini', 'Pelaksanaan ' + h((l[0] - t) / HR)]; }
  const blok = B => { let s = '', no = 0; B.forEach(b => { if (b[0] === 'h') s += `<h2 class="bh">${esc(b[1])}</h2>`;
    else if (b[0] === 'l') s += `<details class="buka"${no++ < 1 ? ' open' : ''}><summary>${esc(b[1])}</summary>${b[2].map(x => `<p class="mut">${x}</p>`).join('')}<ol>${b[3].map(x => `<li>${x}</li>`).join('')}</ol></details>`;
    else if (b[0] === 't') s += tabel(b[1]);
    else if (b[0] === 'k') s += `<div class="kc">${b[1].map(x => `<div><small class="mut">${esc(x[0])}${x[2] ? ', nilai ' + esc(x[2]) : ''}</small><b>${esc(x[1])}</b><span class="mut">${x[3]}</span></div>`).join('')}</div>`;
    else if (b[0] === 's') s += `<div class="kc">${b[1].map(x => `<div><b class="bsr">${esc(x[0])}</b><span class="mut">${esc(x[1])}</span></div>`).join('')}</div>`;
    else if (b[0] === 'n') s += `<ol class="alur">${b[1].map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
    else if (b[0] === 'a') s += b[1].map(x => `<a class="tk" href="${esc(x[0])}" target="_blank" rel="noopener"><b>${esc(x[1])}</b><span class="mut">${esc(x[2])}</span></a>`).join('');
    else s += `<p class="mut" style="max-width:75ch">${b[1]}</p>`; }); return s; };
  const tabel = a => `<div class="tbg"><table><thead><tr>${a[0].map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${a.slice(1).map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  function sertifikasi(sub) {
    if (sub != null) { tab = TAB.some(x => x[0] === sub) ? sub : 'jadwal'; }
    if (!S) { $('sertifikasi').innerHTML = '<p class="mut" style="padding:40px 0">Memuat data…</p>'; return muat('sertifikasi').then(x => { S = x; if (!$('sertifikasi').hidden) sertifikasi(); }).catch(() => gagal('sertifikasi', () => sertifikasi())); }
    const A = S.jadwal.flatMap(p => p.l.map(a => [p, a, status(a)])), kini = A.filter(x => x[2][0] === 'kini'), nanti = A.filter(x => x[2][0] === 'nanti').sort((a, b) => rentang(a[1][1])[0] - rentang(b[1][1])[0]), sel = A.filter(x => x[2][0] === 'selesai').length;
    $('sertifikasi').innerHTML = `<div class="hero" style="align-items:end"><div><h1>Sertifikasi dan uji kompetensi ${S.tahun}</h1></div><div><div class="big"><b>${sel}</b><span class="mut">dari ${A.length} angkatan selesai</span></div>${(kini.length ? kini : nanti.slice(0, 1)).map(x => `<div class="kv"><span>${esc(x[0].n)}, ${esc(x[1][0])}</span><b>${x[2][1]}</b></div>`).join('')}</div></div>
      <div class="fil tabs" role="group" aria-label="Bagian">${TAB.map(x => `<button data-st="${x[0]}" aria-pressed="${x[0] === tab}">${x[1]}</button>`).join('')}</div><div id="sisi2"></div>`;
    ({ jadwal: tJadwal, persyaratan: () => isi(blok(S.syarat)), dokumen: () => isi(blok(S.dokumen)), metode: () => isi(blok(S.metode)), hasil: tHasil, kompetensi: tKomp, tautan: () => isi(blok(S.tautan)) })[tab]();
    const nv = $('sertifikasi').querySelector('.tabs'), ak = nv.querySelector('[aria-pressed=true]'); nv.scrollLeft = ak.offsetLeft - nv.offsetLeft - 20;
  }
  const isi = h => { $('sisi2').innerHTML = h; };
  const tJadwal = () => isi(S.jadwal.map(p => `<h2 class="bh">${esc(p.n)}</h2>` + `<div class="tj"><div class="tr2 th" aria-hidden="true"><span>Angkatan</span><span>Pendaftaran</span><span>Pelaksanaan</span><span>Tempat</span><span>Kuota</span><span>Status</span></div>${p.l.map(a => { const s = status(a); return `<div class="tr2 ${s[0]}"><b>${esc(a[0])}</b><span data-l="Pendaftaran">${esc(a[1])}</span><span data-l="Pelaksanaan">${esc(a[2])}</span><span data-l="Tempat">${esc(a[3])}</span><span data-l="Kuota">${a[4] ?? '–'}</span><span class="sts">${s[1]}</span></div>`; }).join('')}</div>`).join('') + `<h2 class="bh">Jenis uji kompetensi</h2>${tabel(S.jenis)}<p class="mut kecil">${esc(S.sumber)}. Jadwal dapat berubah sewaktu-waktu. Pendaftaran melalui siarsiparis.anri.go.id, surat usulan melalui SRIKANDI.</p><p style="margin-top:14px"><a class="pri" href="${esc(S.unduh)}" target="_blank" rel="noopener">Unduh jadwal</a></p>`);
  function tHasil() {
    const H = S.hasil, Y = Object.keys(H).sort(); th = th || Y[Y.length - 1]; const h = H[th], mx = Math.max(...Y.map(y => H[y].n)), baris = (a, n = 12) => { const M = Math.max(...a.map(x => x[1])); return a.slice(0, n).map(x => `<div class="row diam"><b>${esc(x[0])}</b><em>${f(x[1])}</em>${bar(x[1], M)}</div>`).join(''); };
    isi(`<div class="g" style="padding-top:34px"><div class="card s7"><h2>Peserta per tahun</h2><div class="cols thn">${Y.map(y => `<button data-sy="${y}" aria-pressed="${y === th}"><b>${f(H[y].n)}</b><i class="${y === th ? 'l' : ''}" style="height:${H[y].n / mx * 76}%"></i><span class="t">${y}</span></button>`).join('')}</div></div>
      <div class="card s5"><h2>Hasil ${th}</h2><div class="big"><b style="font-size:64px">${pc(h.l, h.n)}</b><span class="mut">lulus</span></div><div style="margin:16px 0">${bar(h.l, h.n)}</div><div class="kv"><span>Peserta</span><b>${f(h.n)}</b></div><div class="kv"><span>Lulus atau berkompeten</span><b>${f(h.l)}</b></div><div class="kv"><span>Tidak lulus</span><b>${f(h.x)}</b></div>${h.n - h.l - h.x > 0 ? `<div class="kv"><span>Tanpa keterangan hasil</span><b>${f(h.n - h.l - h.x)}</b></div>` : ''}${h.keg ? `<div class="kv"><span>Kegiatan</span><b>${f(h.keg)}</b></div>` : ''}${h.avg ? `<div class="kv"><span>Rata-rata nilai</span><b>${dua(h.avg)}</b></div>` : ''}</div>
      <div class="card s6"><h2>Tujuan sertifikasi</h2>${baris(h.tujuan)}</div><div class="card s6"><h2>Jabatan yang dituju${th < 2025 ? ' (peserta lulus)' : ''}</h2>${baris(h.jab, 16)}</div>
      ${h.inst ? `<div class="card s12"><h2>10 instansi dengan peserta terbanyak</h2><div class="kat2">${baris(h.inst)}</div></div>` : ''}
      ${h.angk ? `<div class="card s12"><h2>Per angkatan</h2>${tabel([['Angkatan', 'Sumber dana', 'Tanggal', 'Metode', 'Peserta', 'Uji kompetensi', 'Arsip dinamis', 'Berkompeten'], ...h.angk.map(a => [`<strong>${esc(a.a)}</strong>`, a.s, esc(a.t), a.m, f(a.n), f(a.u), a.p ? f(a.p) : '–', a.bk != null ? f(a.bk) + ` <span class="mut">(${pc(a.bk, a.u, 0)})</span>` : '*'])])}<p class="mut kecil">Baru memuat angkatan yang hasilnya sudah masuk. * Hasil tidak ditampilkan karena peserta kurang dari 10 orang.</p></div>` : ''}</div>`);
  }
  // Singkatan ditulis lengkap; pencarian menerima keduanya
  const PJ = [[/\bSKJ\.?10\b/gi,'Standar Kompetensi Jabatan Nomor 10'],[/\bSKJ\b/gi,'Standar Kompetensi Jabatan'],[/\bNSPK\b/g,'Norma, Standar, Prosedur, dan Kriteria'],[/\bDPA\b/g,'Daftar Pencarian Arsip'],[/\bSIKN\b/g,'Sistem Informasi Kearsipan Nasional'],[/\bJIKN\b/g,'Jaringan Informasi Kearsipan Nasional'],[/\bSOP\b/g,'Standar Operasional Prosedur'],[/\bJRA\b/g,'Jadwal Retensi Arsip'],[/\bSPBE\b/g,'Sistem Pemerintahan Berbasis Elektronik'],[/\bBimkos\b/g,'Bimbingan dan Konsultasi'],[/\bMonev\b/g,'Monitoring dan Evaluasi']];
  const lengkap = v => PJ.reduce((o, p) => o.replace(p[0], p[1]), String(v ?? '')), ek = v => esc(lengkap(v));
  let KM = null;
  function tKomp() {
    if (!window.KOMPETENSI_TEKNIS_ARSIPARIS) { isi('<p class="mut" style="padding:40px 0">Memuat data…</p>'); KM = KM || new Promise((o, x) => { const s = document.createElement('script'); s.src = 'assets/kompetensi_teknis_schema.js'; s.onload = o; s.onerror = () => { KM = null; x(); }; document.head.append(s); }); return KM.then(() => { if (tab === 'kompetensi' && !$('sertifikasi').hidden) tKomp(); }).catch(() => gagal('sisi2', tKomp)); }
    const K = window.KOMPETENSI_TEKNIS_ARSIPARIS, r = K.records[jj];
    isi(`<div class="fil" style="padding-top:30px">${K.jenjangOrder.map(k => `<button data-kj="${k}" aria-pressed="${k === jj}">${esc(K.records[k].jenjangLabel.replace('Arsiparis ', ''))}</button>`).join('')}</div><div class="kpl"><div><h2>${esc(r.jenjangLabel)}</h2><p>${ek(r.ikhtisarJabatan)}</p></div><div class="kv"><span>${esc(r.kelompokJabatan)}</span><b>${esc(r.levelKompetensi.label)}</b></div></div><div class="alat" style="margin-top:20px"><input id="kq" placeholder="Cari istilah atau aktivitas" aria-label="Cari istilah atau aktivitas" autocomplete="off" value="${esc(kq)}"><span id="kn2" role="status"></span></div><div id="kis"></div><p class="mut kecil">Sumber: ${esc(K.meta.source)}, kompetensi teknis saja. Bunyi indikator dari standar kompetensi. Uraian, contoh, dan penjelasan istilah disusun untuk membantu pemahaman.</p>`); isiK();
  }
  function isiK() {
    const r = window.KOMPETENSI_TEKNIS_ARSIPARIS.records[jj], q = kq.trim().toLowerCase(); let n = 0;
    $('kis').innerHTML = r.kompetensiTeknis.map(a => { const l = a.indikator.filter(i => { if (!q) return true; const j = JSON.stringify([i.bunyiAturan, i.penjelasanPraktis, i.contohAktivitas, i.istilahTeknis]); return (j + lengkap(j)).toLowerCase().includes(q); }); n += l.length; return l.length ? `<h2 class="bh">${ek(a.areaLabel)}</h2><p class="mut">${ek(a.deskripsiAturan)}</p>${l.map(i => `<details class="buka"${q ? ' open' : ''}><summary>${esc(i.kode)} ${ek(i.bunyiAturan)}</summary><p>${ek(i.penjelasanPraktis)}</p><div class="dual"><div><h3>Contoh aktivitas</h3><ul>${(i.contohAktivitas || []).map(x => `<li>${ek(x)}</li>`).join('')}</ul></div>${(i.istilahTeknis || []).length ? `<div><h3>Istilah</h3>${i.istilahTeknis.map(t => `<p><b>${ek(t.istilah)}</b><br><span class="mut">${ek(t.penjelasan)}</span></p>`).join('')}</div>` : ''}</div></details>`).join('')}` : ''; }).join('') || '<p class="mut" style="padding:30px 0">Tidak ada indikator yang cocok.</p>'; $('kn2').textContent = n + ' indikator';
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('#pengawasan button,#sertifikasi button'); if (!t) return; const d = t.dataset; $('tip').style.opacity = 0;
    if (d.pw != null) { w = +d.pw; kat = grp = cari = buka = ''; batas = 24; pengawasan(); EK.catat(alamatP()); }
    else if (d.pm) { m = d.pm; kat = ''; const y = scrollY; pengawasan(); scrollTo(0, y); }
    else if (d.pk) { kat = kat === d.pk ? '' : d.pk; batas = 24; daftar(); }
    else if (d.pa) { buka = buka === d.pa ? '' : d.pa; aspek(); }
    else if (t.id === 'plagi') { batas += 48; daftar(); }
    else if (d.st) { tab = d.st; const y = scrollY; sertifikasi(); scrollTo(0, y); EK.catat(alamatS()); }
    else if (d.sy) { th = d.sy; tHasil(); } else if (d.kj) { jj = d.kj; tKomp(); }
  });
  document.addEventListener('input', e => { const v = e.target.value; if (e.target.id === 'pq') { cari = v; batas = 24; daftar(); } else if (e.target.id === 'pgr') { grp = v; daftar(); } else if (e.target.id === 'pkt') { kat = v; daftar(); } else if (e.target.id === 'kq') { kq = v; isiK(); } });
  const alamatP = () => 'pengawasan' + (w ? '/provinsi' : ''), alamatS = () => 'sertifikasi' + (tab === 'jadwal' ? '' : '/' + tab);
  window.LY = {
    pengawasan: { buka: s => { if (s != null) w = s === 'provinsi' ? 1 : 0; pengawasan(); }, alamat: alamatP },
    sertifikasi: { buka: s => sertifikasi(s), alamat: alamatS }, rinci
  };
})();
