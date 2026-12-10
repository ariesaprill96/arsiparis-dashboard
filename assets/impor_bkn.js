/* Impor rekap JF Arsiparis BKN dari Excel (khusus admin).
   Format yang diterima: ekspor "Rekapitulasi JF Arsiparis" dari manajemen-jf.bkn.go.id, yaitu tabel dengan kolom
   NAMA INSTANSI, TERAMPIL, MAHIR, PENYELIA, AHLI PERTAMA, AHLI MUDA, AHLI MADYA, AHLI UTAMA (dan TOTAL/JUMLAH).
   Data disimpan ke Supabase (tabel bkn_eksisting) lewat fungsi bkn_import_snapshot. */
(function () {
  const BULAN = ['januari','februari','maret','april','mei','juni','juli','agustus','september','oktober','november','desember'];
  const BULAN_T = BULAN.map(b => b[0].toUpperCase() + b.slice(1));
  const KOLOM = [
    ['terampil', 'TERAMPIL'], ['mahir', 'MAHIR'], ['penyelia', 'PENYELIA'], ['ahli_pertama', 'AHLI PERTAMA'],
    ['ahli_muda', 'AHLI MUDA'], ['ahli_madya', 'AHLI MADYA'], ['ahli_utama', 'AHLI UTAMA']
  ];
  const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  let HASIL = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const nf = n => Number(n || 0).toLocaleString('id-ID');
  const norm = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().toUpperCase();
  const $ = id => document.getElementById(id);

  function muatXLSX() {
    if (window.XLSX) return Promise.resolve();
    return new Promise((ok, gagal) => {
      const s = document.createElement('script'); s.src = XLSX_URL;
      s.onload = () => ok(); s.onerror = () => gagal(new Error('Pustaka pembaca Excel gagal dimuat. Periksa koneksi internet.'));
      document.head.appendChild(s);
    });
  }

  function cariTanggal(teks) {
    const m = String(teks || '').toLowerCase().replace(/[_\-.]+/g, ' ').match(/(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(\d{4})/);
    if (!m) return null;
    const bl = BULAN.indexOf(m[2]) + 1;
    return `${m[3]}-${String(bl).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}`;
  }

  function bacaLembar(rows, namaFile) {
    // 1. cari baris judul kolom
    let h = -1, cNama = -1;
    for (let i = 0; i < Math.min(rows.length, 20); i++) {
      const j = (rows[i] || []).findIndex(v => /NAMA\s*INSTANSI|^INSTANSI$/.test(norm(v)));
      if (j >= 0) { h = i; cNama = j; break; }
    }
    if (h < 0) throw new Error('Kolom "NAMA INSTANSI" tidak ditemukan. Pastikan file adalah rekap JF Arsiparis dari BKN.');
    const kepala = [rows[h] || [], rows[h + 1] || []];
    const cari = label => { for (const r of kepala) { const j = r.findIndex(v => norm(v) === label); if (j >= 0) return j; } return -1; };
    const kol = {}, hilang = [];
    KOLOM.forEach(([k, label]) => { kol[k] = cari(label); if (kol[k] < 0) hilang.push(label); });
    if (hilang.length) throw new Error('Kolom berikut tidak ditemukan: ' + hilang.join(', ') + '.');
    let cTot = cari('TOTAL'); if (cTot < 0) cTot = cari('JUMLAH');
    const awal = kepala[1].some(v => norm(v) === 'TERAMPIL') ? h + 2 : h + 1;

    // 2. baca baris data
    const data = [], selisih = [], dobel = [], lihat = new Set();
    let totalBaris = null;
    for (let i = awal; i < rows.length; i++) {
      const r = rows[i] || [], nama = String(r[cNama] == null ? '' : r[cNama]).replace(/\s+/g, ' ').trim();
      if (!nama) {
        if (cTot >= 0 && r[cTot] != null && r.some((v, j) => j !== cNama && norm(v) === 'JUMLAH')) totalBaris = +r[cTot] || null;
        continue;
      }
      if (/^(JUMLAH|TOTAL)\b/.test(norm(nama))) { if (cTot >= 0) totalBaris = +r[cTot] || null; continue; }
      const o = { nama };
      KOLOM.forEach(([k]) => { const v = Number(String(r[kol[k]] == null ? 0 : r[kol[k]]).replace(/\./g, '').replace(',', '.')); o[k] = Number.isFinite(v) ? Math.round(v) : 0; });
      o.total = KOLOM.reduce((a, [k]) => a + o[k], 0);
      if (cTot >= 0 && r[cTot] != null && +r[cTot] !== o.total) selisih.push(`${nama} (kolom total ${nf(r[cTot])}, jumlah jenjang ${nf(o.total)})`);
      const kunci = nama.toUpperCase();
      if (lihat.has(kunci)) { dobel.push(nama); continue; }
      lihat.add(kunci); data.push(o);
    }
    if (!data.length) throw new Error('Tidak ada baris instansi yang terbaca di bawah judul kolom.');

    // 3. tanggal penarikan dari judul atau nama file
    let judul = '';
    for (let i = 0; i < h; i++) { const t = (rows[i] || []).find(v => v != null && String(v).trim()); if (t) { judul = String(t).trim(); break; } }
    const tanggal = cariTanggal(judul) || cariTanggal(namaFile) || '';
    return { data, selisih, dobel, judul, tanggal, totalBaris };
  }

  function labelDari(tanggal) {
    const p = String(tanggal || '').split('-'); if (p.length !== 3) return { label:'', key:'' };
    const m = +p[1], y = +p[0];
    return { label: `${BULAN_T[m - 1]} ${y}`, key: `${BULAN[m - 1]}-${y}` };
  }


  /* ---------- padanan nama ---------- */
  const KODE = [['A','Kementerian'],['B','Alat Negara'],['C','LPNK/Badan'],['D','Setjen Lembaga Negara'],['E','Lembaga Penyiaran'],['F','Lembaga Non Struktural'],['G','Pemerintah Provinsi'],['H','Kabupaten/Kota']];
  const SINGKAT = { 'kab.':'kabupaten', kab:'kabupaten', 'kep.':'kepulauan', kep:'kepulauan', setjen:'sekretariat jenderal', prov:'provinsi', 'prov.':'provinsi', ri:'', pemerintah:'' };
  const kunci = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[\/\-,]/g, ' ').replace(/[^a-z0-9. ]/g, ' ')
    .split(/\s+/).map(t => SINGKAT[t] ?? t).join(' ').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();

  function muatRef() {
    if (window.KLUSTER_REF && window.KLUSTER_REF.daftar) return Promise.resolve(window.KLUSTER_REF);
    return new Promise((ok, gagal) => {
      const s = document.createElement('script'); s.src = './assets/referensi_kluster_instansi.js?v=20261021';
      s.onload = () => ok(window.KLUSTER_REF); s.onerror = () => gagal(new Error('Daftar acuan instansi gagal dimuat.'));
      document.head.appendChild(s);
    });
  }
  function belumDipadankan(namaList) {
    const R = window.KLUSTER_REF; if (!R) return [];
    const ref = new Set(R.daftar.map(d => d.n));
    return namaList.filter(n => !ref.has(n) && !(R.padanan_bkn || {})[n] && !(R.luar_daftar || {})[n]);
  }
  function tebak(nama) {
    const R = window.KLUSTER_REF; if (!R) return { ref:'', k:'' };
    const k = kunci(nama), sama = R.daftar.find(d => kunci(d.n) === k);
    if (sama) return { ref: sama.n, k: '' };
    const tok = k.split(' ').filter(t => t.length > 2);
    const calon = R.daftar.filter(d => { const dk = kunci(d.n); return tok.length && tok.every(t => dk.includes(t)); });
    if (calon.length === 1) return { ref: calon[0].n, k: '' };
    const n = String(nama);
    return { ref: '', k: /^Pemerintah (Kab|Kota)/i.test(n) ? 'H' : /^Pemerintah (Provinsi|Aceh|Daerah)/i.test(n) ? 'G' : /^Kementerian/i.test(n) ? 'A' : '' };
  }
  function editorPadanan(nama, idPrefix, totalMap) {
    if (!nama.length) return '';
    return `<div class="imp-pad">${nama.map((n, i) => { const g = tebak(n); return `
      <div class="imp-pad-row" data-nama="${esc(n)}">
        <div class="imp-pad-nm">${esc(n)}${totalMap && totalMap[n] != null ? `<small>${nf(totalMap[n])} arsiparis</small>` : ''}</div>
        <input type="text" list="imp-ref-list" class="imp-pad-ref" id="${idPrefix}-r${i}" value="${esc(g.ref)}" placeholder="Padankan dengan nama di daftar acuan" aria-label="Padanan untuk ${esc(n)}">
        <select class="imp-pad-k" aria-label="Klaster untuk ${esc(n)}"><option value="">atau pilih klaster…</option>${KODE.map(([c, l]) => `<option value="${c}"${!g.ref && g.k === c ? ' selected' : ''}>${l}</option>`).join('')}</select>
      </div>`; }).join('')}</div>`;
  }
  function ambilPadanan(wadah) {
    const R = window.KLUSTER_REF, ref = new Set((R ? R.daftar : []).map(d => d.n)), out = [], salah = [];
    wadah.querySelectorAll('.imp-pad-row').forEach(row => {
      const nama = row.dataset.nama, r = row.querySelector('.imp-pad-ref').value.trim(), k = row.querySelector('.imp-pad-k').value;
      if (r) { if (!ref.has(r)) salah.push(r); else out.push({ nama_bkn: nama, nama_ref: r, kluster: null, catatan: 'Diatur admin' }); }
      else if (k) out.push({ nama_bkn: nama, nama_ref: null, kluster: k, catatan: 'Tidak ada di daftar acuan' });
    });
    return { out, salah };
  }
  function pasangDatalist() {
    if ($('imp-ref-list') || !window.KLUSTER_REF) return;
    document.body.insertAdjacentHTML('beforeend', `<datalist id="imp-ref-list">${window.KLUSTER_REF.daftar.map(d => `<option value="${esc(d.n)}"></option>`).join('')}</datalist>`);
  }

  /* ---------- akses Supabase ---------- */
  async function api(path, opts = {}) {
    const token = await Auth.token();
    if (!token) throw new Error('Sesi admin sudah habis. Silakan login lagi.');
    const res = await fetch(SB_URL + '/rest/v1/' + path, { ...opts,
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    const teks = await res.text(); let out = null; try { out = teks ? JSON.parse(teks) : null; } catch (e) { out = teks; }
    if (!res.ok) throw new Error((out && (out.message || out.hint)) || ('Gagal (' + res.status + ')'));
    return out;
  }
  const rpc = (nama, body) => api('rpc/' + nama, { method: 'POST', body: JSON.stringify(body || {}) });
  async function simpanPadanan(rows) {
    if (!rows.length) return 0;
    const n = await rpc('bkn_simpan_padanan', { p_rows: rows });
    (window.BKN_PADANAN_DB = window.BKN_PADANAN_DB || []).push(...rows);
    if (window.terapkanPadananBKN && window.KLUSTER_REF) window.terapkanPadananBKN(window.KLUSTER_REF);
    return n;
  }

  /* ---------- tab Impor ---------- */
  function tampilkan() {
    const H = HASIL, el = $('imp-hasil');
    if (!H) { el.innerHTML = ''; $('imp-simpan').disabled = true; return; }
    const total = H.data.reduce((a, r) => a + r.total, 0);
    const B = window.BKN_REKAP_2026 || {}, lama = B.records || [];
    const namaLama = new Set(lama.map(r => r.nama.toUpperCase())), namaBaru = new Set(H.data.map(r => r.nama.toUpperCase()));
    const hilang = lama.filter(r => !namaBaru.has(r.nama.toUpperCase())).map(r => r.nama);
    const belum = belumDipadankan(H.data.map(r => r.nama));
    const tot = Object.fromEntries(H.data.map(r => [r.nama, r.total]));
    const d = total - (B.total_arsiparis || 0);
    const key = $('imp-key').value.trim();
    const timpa = (window.__bknRiwayat || []).some(s => s.key === key) || B.snapshot_key === key;
    const daftar = (arr, n = 8) => arr.slice(0, n).map(esc).join('; ') + (arr.length > n ? `; dan ${arr.length - n} lainnya` : '');
    let html = `<div class="imp-ring"><div><span>Instansi</span><b>${nf(H.data.length)}</b></div><div><span>Arsiparis</span><b>${nf(total)}</b></div>`
      + `<div><span>Dibanding data sekarang</span><b class="${d > 0 ? 'imp-naik' : d < 0 ? 'imp-turun' : ''}">${d > 0 ? '+' : ''}${nf(d)}</b></div></div>`;
    if (H.judul) html += `<p class="imp-ket">Judul di file: <i>${esc(H.judul)}</i></p>`;
    if (H.totalBaris && H.totalBaris !== total) html += `<p class="imp-warn">Baris JUMLAH di file tertulis ${nf(H.totalBaris)}, sedangkan penjumlahan per instansi ${nf(total)}.</p>`;
    if (H.selisih.length) html += `<p class="imp-warn">${H.selisih.length} baris kolom totalnya berbeda dengan jumlah per jenjang (yang dipakai jumlah per jenjang): ${daftar(H.selisih, 3)}</p>`;
    if (H.dobel.length) html += `<p class="imp-warn">${H.dobel.length} nama instansi muncul lebih dari sekali, hanya baris pertama yang dipakai: ${daftar(H.dobel, 5)}</p>`;
    if (hilang.length) html += `<p class="imp-ket"><b>${hilang.length} instansi tidak ada lagi</b> di file ini: ${daftar(hilang)}.</p>`;
    if (timpa) html += `<p class="imp-warn">Periode <b>${esc(key)}</b> sudah ada. Menyimpan akan <b>mengganti</b> data periode itu.</p>`;
    if (belum.length) html += `<div class="imp-sub">${belum.length} nama belum dipadankan</div><p class="imp-ket">Nama di bawah belum ada di daftar acuan, jadi belum masuk klaster/provinsi yang tepat dan belum terhubung ke rekomendasi. Pilih padanannya (terisi otomatis bila ada nama yang mirip) atau klasternya. Yang dikosongkan tetap diimpor.</p>` + editorPadanan(belum, 'imp-b', tot);
    else html += `<p class="imp-ok">Semua nama instansi sudah dikenali.</p>`;
    el.innerHTML = html;
    $('imp-simpan').disabled = false;
  }

  function pesan(teks, jenis, id = 'imp-pesan') { const e = $(id); if (!e) return; e.className = 'imp-pesan ' + (jenis || ''); e.textContent = teks || ''; }

  async function bacaFile(file) {
    HASIL = null; tampilkan(); pesan('Membaca file…');
    try {
      await Promise.all([muatXLSX(), muatRef()]); pasangDatalist();
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      let hasil = null, galat = null;
      for (const nm of wb.SheetNames) {
        try { hasil = bacaLembar(XLSX.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: true, defval: null }), file.name); break; }
        catch (e) { galat = galat || e; }
      }
      if (!hasil) throw galat || new Error('File tidak bisa dibaca.');
      HASIL = hasil;
      $('imp-tgl').value = hasil.tanggal;
      const l = labelDari(hasil.tanggal); $('imp-label').value = l.label; $('imp-key').value = l.key;
      pesan(hasil.tanggal ? '' : 'Tanggal penarikan tidak terbaca dari judul atau nama file. Isi tanggalnya dulu.', hasil.tanggal ? '' : 'warn');
      tampilkan();
    } catch (e) { pesan(e.message || String(e), 'err'); }
  }

  async function simpan() {
    if (!HASIL) return;
    const tanggal = $('imp-tgl').value, label = $('imp-label').value.trim(), key = $('imp-key').value.trim();
    if (!tanggal) return pesan('Isi tanggal penarikan data.', 'err');
    if (!/^[a-z0-9-]{3,40}$/.test(key)) return pesan('Kode periode hanya boleh huruf kecil, angka, dan tanda minus (contoh: januari-2027).', 'err');
    const pad = ambilPadanan($('imp-hasil'));
    if (pad.salah.length) return pesan('Nama padanan berikut tidak ada di daftar acuan, pilih dari saran yang muncul: ' + pad.salah.join('; '), 'err');
    const btn = $('imp-simpan'); btn.disabled = true; pesan('Menyimpan ke database…');
    try {
      const f = $('imp-file').files[0];
      const out = await rpc('bkn_import_snapshot', { p_key: key, p_label: label, p_date: tanggal, p_source: f ? f.name : 'impor Excel', p_rows: HASIL.data });
      const np = await simpanPadanan(pad.out);
      pesan(`Tersimpan: ${nf(out.instansi)} instansi, ${nf(out.total)} arsiparis sebagai ${label || key}${np ? `, plus ${np} padanan nama` : ''}. Halaman dimuat ulang…`, 'ok');
      setTimeout(() => location.reload(), 1800);
    } catch (e) { pesan(e.message || String(e), 'err'); btn.disabled = false; }
  }

  /* ---------- tab Riwayat ---------- */
  const fmtTgl = d => { const p = String(d || '').slice(0, 10).split('-'); return p.length === 3 ? `${+p[2]} ${BULAN_T[+p[1] - 1]} ${p[0]}` : ''; };
  const fmtWaktu = t => { try { return new Date(t).toLocaleString('id-ID', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }); } catch (e) { return ''; } };
  async function muatRiwayat() {
    const el = $('imp-riwayat'); el.innerHTML = '<p class="imp-ket">Memuat…</p>';
    try {
      const [per, log] = await Promise.all([rpc('bkn_riwayat_json'), api('bkn_impor_log?select=aksi,snapshot_key,keterangan,instansi,total,oleh,waktu&order=waktu.desc&limit=15')]);
      window.__bknRiwayat = per || [];
      const terkini = per && per[0] ? per[0].key : '';
      let html = `<div class="imp-sub">Periode tersimpan</div><div class="imp-tab">${(per || []).map(s => `
        <div class="imp-tr" data-key="${esc(s.key)}">
          <div><b>${esc(s.label)}</b>${s.key === terkini ? ' <span class="imp-badge">dipakai situs</span>' : ''}<small>ditarik ${esc(fmtTgl(s.date))} · ${esc(s.source || '')}</small></div>
          <div class="imp-num">${nf(s.total)}<small>${nf(s.instansi)} instansi</small></div>
          <div><button class="imp-hapus" data-key="${esc(s.key)}" data-label="${esc(s.label)}">Hapus</button></div>
        </div>`).join('')}</div>`;
      html += `<div class="imp-sub">Catatan aktivitas</div>` + (log && log.length ? `<div class="imp-log">${log.map(l => `<div><span>${esc(fmtWaktu(l.waktu))}</span><b>${esc(l.aksi)}</b> ${esc(l.snapshot_key || '')} ${l.total != null ? '· ' + nf(l.total) + ' arsiparis' : ''} ${l.keterangan ? '· ' + esc(l.keterangan) : ''}${l.oleh ? ` <i>oleh ${esc(String(l.oleh).split('@')[0])}</i>` : ''}</div>`).join('')}</div>` : '<p class="imp-ket">Belum ada aktivitas tercatat. Aktivitas impor, hapus, dan padanan mulai dicatat sejak fitur ini dipasang.</p>');
      el.innerHTML = html;
      el.querySelectorAll('.imp-hapus').forEach(b => b.addEventListener('click', () => hapus(b)));
    } catch (e) { el.innerHTML = `<p class="imp-warn">${esc(e.message || e)}</p>`; }
  }
  async function hapus(btn) {
    const key = btn.dataset.key, label = btn.dataset.label;
    if (!btn.classList.contains('yakin')) {
      document.querySelectorAll('.imp-hapus.yakin').forEach(b => { b.classList.remove('yakin'); b.textContent = 'Hapus'; });
      btn.classList.add('yakin'); btn.textContent = 'Yakin hapus?';
      pesan(`Klik "Yakin hapus?" sekali lagi untuk menghapus ${label}. Data periode ini dihapus permanen dari database.`, 'warn', 'imp-pesan-r');
      return;
    }
    btn.disabled = true; pesan('Menghapus…', '', 'imp-pesan-r');
    try {
      const out = await rpc('bkn_hapus_snapshot', { p_key: key });
      pesan(`${label} dihapus (${nf(out.instansi)} instansi, ${nf(out.total)} arsiparis). Halaman dimuat ulang…`, 'ok', 'imp-pesan-r');
      setTimeout(() => location.reload(), 1800);
    } catch (e) { pesan(e.message || String(e), 'err', 'imp-pesan-r'); btn.disabled = false; }
  }

  /* ---------- tab Padanan ---------- */
  async function muatPadanan() {
    const el = $('imp-padanan'); el.innerHTML = '<p class="imp-ket">Memuat…</p>';
    try {
      await muatRef(); pasangDatalist();
      const daftar = await api('bkn_padanan?select=nama_bkn,nama_ref,kluster,catatan,updated_at&order=updated_at.desc');
      const recs = (window.BKN_REKAP_2026 || {}).records || [];
      const belum = belumDipadankan(recs.map(r => r.nama));
      const tot = Object.fromEntries(recs.map(r => [r.nama, r.total]));
      const lab = Object.fromEntries(KODE);
      let html = `<div class="imp-sub">Belum dipadankan di data ${esc((window.BKN_REKAP_2026 || {}).updated_at || 'sekarang')} (${belum.length})</div>`;
      html += belum.length ? editorPadanan(belum, 'imp-p', tot) + '<button class="btn-login-submit" id="imp-pad-simpan">Simpan padanan</button>' : '<p class="imp-ok">Semua nama instansi di data sekarang sudah dikenali.</p>';
      html += `<div class="imp-sub">Padanan yang diatur admin (${(daftar || []).length})</div>`;
      html += (daftar && daftar.length) ? `<div class="imp-tab">${daftar.map(p => `
        <div class="imp-tr"><div><b>${esc(p.nama_bkn)}</b><small>→ ${p.nama_ref ? esc(p.nama_ref) : 'klaster ' + esc(lab[p.kluster] || p.kluster)}</small></div><div></div>
        <div><button class="imp-hapus imp-hapus-pad" data-nama="${esc(p.nama_bkn)}">Hapus</button></div></div>`).join('')}</div>`
        : '<p class="imp-ket">Belum ada.</p>';
      el.innerHTML = html;
      const sv = $('imp-pad-simpan');
      if (sv) sv.addEventListener('click', async () => {
        const pad = ambilPadanan(el);
        if (pad.salah.length) return pesan('Nama padanan berikut tidak ada di daftar acuan: ' + pad.salah.join('; '), 'err', 'imp-pesan-p');
        if (!pad.out.length) return pesan('Belum ada padanan atau klaster yang dipilih.', 'warn', 'imp-pesan-p');
        sv.disabled = true;
        try { const n = await simpanPadanan(pad.out); pesan(`${n} padanan disimpan. Halaman dimuat ulang…`, 'ok', 'imp-pesan-p'); setTimeout(() => location.reload(), 1500); }
        catch (e) { pesan(e.message || String(e), 'err', 'imp-pesan-p'); sv.disabled = false; }
      });
      el.querySelectorAll('.imp-hapus-pad').forEach(b => b.addEventListener('click', async () => {
        if (!b.classList.contains('yakin')) { b.classList.add('yakin'); b.textContent = 'Yakin?'; return; }
        b.disabled = true;
        try { await api('bkn_padanan?nama_bkn=eq.' + encodeURIComponent(b.dataset.nama), { method: 'DELETE' }); pesan('Padanan dihapus. Halaman dimuat ulang…', 'ok', 'imp-pesan-p'); setTimeout(() => location.reload(), 1500); }
        catch (e) { pesan(e.message || String(e), 'err', 'imp-pesan-p'); b.disabled = false; }
      }));
    } catch (e) { el.innerHTML = `<p class="imp-warn">${esc(e.message || e)}</p>`; }
  }

  /* ---------- jendela ---------- */
  function gantiTab(t) {
    document.querySelectorAll('.imp-tabs button').forEach(b => { const on = b.dataset.tab === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    ['impor', 'riwayat', 'padanan'].forEach(x => { $('imp-panel-' + x).hidden = x !== t; });
    if (t === 'riwayat') muatRiwayat();
    if (t === 'padanan') muatPadanan();
  }
  function pasang() {
    if ($('imp-overlay')) return;
    document.body.insertAdjacentHTML('beforeend', `
<div class="login-overlay imp-overlay" id="imp-overlay" role="dialog" aria-modal="true" aria-labelledby="imp-judul">
  <div class="login-box imp-box">
    <div class="login-rule"></div>
    <div class="login-header"><div class="login-title" id="imp-judul">Kelola data BKN</div>
      <div class="login-sub">Impor rekap JF Arsiparis dari BKN, lihat riwayat periode, dan atur padanan nama instansi.</div>
      <div class="imp-tabs" role="tablist">
        <button role="tab" data-tab="impor" aria-selected="true">Impor file</button>
        <button role="tab" data-tab="riwayat" aria-selected="false" tabindex="-1">Riwayat</button>
        <button role="tab" data-tab="padanan" aria-selected="false" tabindex="-1">Padanan nama</button>
      </div></div>
    <div class="login-body" id="imp-panel-impor" role="tabpanel">
      <div class="login-field"><label for="imp-file">File Excel (.xlsx)</label><input type="file" id="imp-file" accept=".xlsx,.xls"></div>
      <p class="imp-ket">Judul kolom wajib: NAMA INSTANSI, TERAMPIL, MAHIR, PENYELIA, AHLI PERTAMA, AHLI MUDA, AHLI MADYA, AHLI UTAMA.</p>
      <div class="imp-grid">
        <div class="login-field"><label for="imp-tgl">Tanggal penarikan</label><input type="date" id="imp-tgl"></div>
        <div class="login-field"><label for="imp-label">Nama periode</label><input type="text" id="imp-label" placeholder="Januari 2027"></div>
        <div class="login-field"><label for="imp-key">Kode periode</label><input type="text" id="imp-key" placeholder="januari-2027"></div>
      </div>
      <div id="imp-hasil"></div>
      <div class="imp-pesan" id="imp-pesan" aria-live="polite"></div>
      <button class="btn-login-submit" id="imp-simpan" disabled>Simpan ke database</button>
      <button class="btn-login-cancel imp-batal">Tutup</button>
    </div>
    <div class="login-body" id="imp-panel-riwayat" role="tabpanel" hidden>
      <div id="imp-riwayat"></div>
      <div class="imp-pesan" id="imp-pesan-r" aria-live="polite"></div>
      <button class="btn-login-cancel imp-batal">Tutup</button>
    </div>
    <div class="login-body" id="imp-panel-padanan" role="tabpanel" hidden>
      <div id="imp-padanan"></div>
      <div class="imp-pesan" id="imp-pesan-p" aria-live="polite"></div>
      <button class="btn-login-cancel imp-batal">Tutup</button>
    </div>
  </div>
</div>`);
    $('imp-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) bacaFile(f); });
    $('imp-tgl').addEventListener('change', () => { const l = labelDari($('imp-tgl').value); if (l.key) { $('imp-label').value = l.label; $('imp-key').value = l.key; } if (HASIL) tampilkan(); });
    $('imp-key').addEventListener('input', () => { if (HASIL) tampilkan(); });
    $('imp-simpan').addEventListener('click', simpan);
    document.querySelectorAll('.imp-batal').forEach(b => b.addEventListener('click', tutup));
    document.querySelectorAll('.imp-tabs button').forEach(b => b.addEventListener('click', () => gantiTab(b.dataset.tab)));
    $('imp-overlay').addEventListener('click', e => { if (e.target.id === 'imp-overlay') tutup(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('imp-overlay').classList.contains('open')) tutup(); });
  }
  function tutup() { $('imp-overlay').classList.remove('open'); }

  window.openImporBKN = function (tab) {
    if (typeof IS_ADMIN !== 'undefined' && !IS_ADMIN) return;
    pasang(); HASIL = null; $('imp-file').value = ''; ['imp-tgl', 'imp-label', 'imp-key'].forEach(id => $(id).value = '');
    pesan(''); tampilkan(); gantiTab(typeof tab === 'string' ? tab : 'impor');
    $('imp-overlay').classList.add('open'); setTimeout(() => $('imp-file').focus(), 50);
    rpc('bkn_riwayat_json').then(r => { window.__bknRiwayat = r || []; }).catch(() => {});
    muatRef().then(pasangDatalist).catch(() => {});
  };
  window.__imporBKN = { bacaLembar, cariTanggal, labelDari, tebak, belumDipadankan };
})();
