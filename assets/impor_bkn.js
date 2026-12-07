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

  function tampilkan() {
    const H = HASIL, el = $('imp-hasil');
    if (!H) { el.innerHTML = ''; $('imp-simpan').disabled = true; return; }
    const total = H.data.reduce((a, r) => a + r.total, 0);
    const B = window.BKN_REKAP_2026 || {}, lama = B.records || [];
    const namaLama = new Set(lama.map(r => r.nama.toUpperCase())), namaBaru = new Set(H.data.map(r => r.nama.toUpperCase()));
    const baru = H.data.filter(r => !namaLama.has(r.nama.toUpperCase())).map(r => r.nama);
    const hilang = lama.filter(r => !namaBaru.has(r.nama.toUpperCase())).map(r => r.nama);
    const d = total - (B.total_arsiparis || 0);
    const T = window.BKN_TREN_2026, key = $('imp-key').value.trim();
    const timpa = (T && T.snapshot.some(s => s.key === key)) || (B.snapshot_key === key);
    const daftar = (arr, n = 8) => arr.slice(0, n).map(esc).join('; ') + (arr.length > n ? `; dan ${arr.length - n} lainnya` : '');
    let html = `<div class="imp-ring"><div><span>Instansi</span><b>${nf(H.data.length)}</b></div><div><span>Arsiparis</span><b>${nf(total)}</b></div>`
      + `<div><span>Dibanding data sekarang</span><b class="${d > 0 ? 'imp-naik' : d < 0 ? 'imp-turun' : ''}">${d > 0 ? '+' : ''}${nf(d)}</b></div></div>`;
    if (H.judul) html += `<p class="imp-ket">Judul di file: <i>${esc(H.judul)}</i></p>`;
    if (H.totalBaris && H.totalBaris !== total) html += `<p class="imp-warn">Baris JUMLAH di file tertulis ${nf(H.totalBaris)}, sedangkan penjumlahan per instansi ${nf(total)}.</p>`;
    if (H.selisih.length) html += `<p class="imp-warn">${H.selisih.length} baris kolom totalnya berbeda dengan jumlah per jenjang (yang dipakai jumlah per jenjang): ${daftar(H.selisih, 3)}</p>`;
    if (H.dobel.length) html += `<p class="imp-warn">${H.dobel.length} nama instansi muncul lebih dari sekali, hanya baris pertama yang dipakai: ${daftar(H.dobel, 5)}</p>`;
    if (baru.length) html += `<p class="imp-ket"><b>${baru.length} nama instansi baru</b> dibanding data sekarang: ${daftar(baru)}. Bila hanya beda penulisan, instansi itu tidak akan terhubung ke rekomendasinya sampai daftar padanan diperbarui.</p>`;
    if (hilang.length) html += `<p class="imp-ket"><b>${hilang.length} instansi tidak ada lagi</b> di file ini: ${daftar(hilang)}.</p>`;
    if (timpa) html += `<p class="imp-warn">Periode <b>${esc(key)}</b> sudah ada. Menyimpan akan <b>mengganti</b> data periode itu.</p>`;
    el.innerHTML = html;
    $('imp-simpan').disabled = false;
  }

  function pesan(teks, jenis) { const e = $('imp-pesan'); e.className = 'imp-pesan ' + (jenis || ''); e.textContent = teks || ''; }

  async function bacaFile(file) {
    HASIL = null; tampilkan(); pesan('Membaca file…');
    try {
      await muatXLSX();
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
    const btn = $('imp-simpan'); btn.disabled = true; pesan('Menyimpan ke database…');
    try {
      const token = await Auth.token();
      if (!token) throw new Error('Sesi admin sudah habis. Silakan login lagi.');
      const res = await fetch(SB_URL + '/rest/v1/rpc/bkn_import_snapshot', {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_key: key, p_label: label, p_date: tanggal, p_source: $('imp-file').files[0] ? $('imp-file').files[0].name : 'impor Excel', p_rows: HASIL.data })
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.message || out.hint || ('Gagal menyimpan (' + res.status + ')'));
      pesan(`Tersimpan: ${nf(out.instansi)} instansi, ${nf(out.total)} arsiparis sebagai ${label || key}. Halaman dimuat ulang…`, 'ok');
      setTimeout(() => location.reload(), 1600);
    } catch (e) { pesan(e.message || String(e), 'err'); btn.disabled = false; }
  }

  function pasang() {
    if ($('imp-overlay')) return;
    document.body.insertAdjacentHTML('beforeend', `
<div class="login-overlay imp-overlay" id="imp-overlay" role="dialog" aria-modal="true" aria-labelledby="imp-judul">
  <div class="login-box imp-box">
    <div class="login-rule"></div>
    <div class="login-header"><div class="login-title" id="imp-judul">Impor data BKN</div>
      <div class="login-sub">Unggah file Excel rekapitulasi JF Arsiparis dari BKN. Dashboard, Data BKN, tren bulanan, dan API ikut diperbarui.</div></div>
    <div class="login-body">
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
      <button class="btn-login-cancel" id="imp-batal">Batal</button>
    </div>
  </div>
</div>`);
    $('imp-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) bacaFile(f); });
    $('imp-tgl').addEventListener('change', () => { const l = labelDari($('imp-tgl').value); if (l.key) { $('imp-label').value = l.label; $('imp-key').value = l.key; } tampilkan(); });
    $('imp-key').addEventListener('input', tampilkan);
    $('imp-simpan').addEventListener('click', simpan);
    $('imp-batal').addEventListener('click', tutup);
    $('imp-overlay').addEventListener('click', e => { if (e.target.id === 'imp-overlay') tutup(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('imp-overlay').classList.contains('open')) tutup(); });
  }
  function tutup() { $('imp-overlay').classList.remove('open'); }

  window.openImporBKN = function () {
    if (typeof IS_ADMIN !== 'undefined' && !IS_ADMIN) return;
    pasang(); HASIL = null; $('imp-file').value = ''; ['imp-tgl', 'imp-label', 'imp-key'].forEach(id => $(id).value = '');
    pesan(''); tampilkan();
    $('imp-overlay').classList.add('open'); setTimeout(() => $('imp-file').focus(), 50);
  };
  // untuk pengujian
  window.__imporBKN = { bacaLembar, cariTanggal, labelDari };
})();
