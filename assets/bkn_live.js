/* Data BKN terkini dari Supabase.
   File data statis (data_bkn_rekap_2026.js, data_bkn_tren_2026.js) tetap dimuat lebih dulu sebagai cadangan.
   Skrip ini mengambil periode terbaru hasil impor admin dan menimpa window.BKN_REKAP_2026, lalu menambahkan
   periode baru ke window.BKN_TREN_2026. Bila Supabase tidak terjangkau, halaman tetap memakai file statis. */
(function () {
  var URL = window.SUPABASE_URL || 'https://rhdegjdncazdixurpsnl.supabase.co';
  var KEY = window.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJoZGVnamRuY2F6ZGl4dXJwc25sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyMDg3NzAsImV4cCI6MjA4ODc4NDc3MH0.BvN5E1UYMbCqEYuyXn7hLslWJHhXteFWJ6AIx7XoIqs';
  var BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  var SINGKAT = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  var J = ['terampil','mahir','penyelia','ahli_pertama','ahli_muda','ahli_madya','ahli_utama'];
  window.BKN_SUMBER = 'file';

  function rpc(name) {
    try {
      if (navigator.onLine === false) return null;
      var x = new XMLHttpRequest();
      x.open('POST', URL + '/rest/v1/rpc/' + name, false); // sinkron: halaman memakai data saat dimuat
      x.setRequestHeader('apikey', KEY);
      x.setRequestHeader('Authorization', 'Bearer ' + KEY);
      x.setRequestHeader('Content-Type', 'application/json');
      x.send('{}');
      if (x.status >= 200 && x.status < 300) return JSON.parse(x.responseText);
    } catch (e) { /* pakai file statis */ }
    return null;
  }
  function ambil(path) {
    try {
      if (navigator.onLine === false) return null;
      var x = new XMLHttpRequest();
      x.open('GET', URL + '/rest/v1/' + path, false);
      x.setRequestHeader('apikey', KEY);
      x.setRequestHeader('Authorization', 'Bearer ' + KEY);
      x.send();
      if (x.status >= 200 && x.status < 300) return JSON.parse(x.responseText);
    } catch (e) { /* abaikan */ }
    return null;
  }

  /* Padanan nama yang diatur admin (tabel bkn_padanan) digabung ke KLUSTER_REF,
     baik KLUSTER_REF sudah dimuat maupun dimuat belakangan. */
  var PAD = ambil('bkn_padanan?select=nama_bkn,nama_ref,kluster,catatan') || [];
  window.BKN_PADANAN_DB = PAD;
  function terapkanPadanan(REF) {
    if (!REF || !PAD.length) return REF;
    REF.padanan_bkn = REF.padanan_bkn || {}; REF.luar_daftar = REF.luar_daftar || {};
    PAD.forEach(function (p) {
      if (p.nama_ref) { REF.padanan_bkn[p.nama_bkn] = p.nama_ref; delete REF.luar_daftar[p.nama_bkn]; }
      else if (p.kluster) { REF.luar_daftar[p.nama_bkn] = { k: p.kluster, catatan: p.catatan || 'Diatur admin' }; delete REF.padanan_bkn[p.nama_bkn]; }
    });
    return REF;
  }
  window.terapkanPadananBKN = terapkanPadanan;
  if (window.KLUSTER_REF) terapkanPadanan(window.KLUSTER_REF);
  else {
    var _ref;
    try {
      Object.defineProperty(window, 'KLUSTER_REF', { configurable: true, enumerable: true,
        get: function () { return _ref; }, set: function (v) { _ref = terapkanPadanan(v); } });
    } catch (e) { /* abaikan */ }
  }

  function tgl(d) { var p = String(d || '').split('-'); return p.length === 3 ? { y:+p[0], m:+p[1], d:+p[2] } : null; }

  var rek = rpc('bkn_rekap_json');
  if (rek && rek.records && rek.records.length) {
    var totals = {}; J.concat('total').forEach(function (k) { totals[k] = 0; });
    var recs = rek.records.map(function (r, i) {
      var o = { no: i + 1, nama: r.nama };
      J.forEach(function (k) { o[k] = +r[k] || 0; totals[k] += o[k]; });
      o.total = +r.total || 0; totals.total += o.total; return o;
    });
    var t = tgl(rek.date);
    window.BKN_REKAP_2026 = {
      title: 'Eksisting JF Arsiparis per Instansi',
      source: rek.source || 'Supabase',
      updated_at: rek.label || (t ? BULAN[t.m - 1] + ' ' + t.y : ''),
      tanggal: t ? t.d + ' ' + BULAN[t.m - 1] + ' ' + t.y : '',
      snapshot_key: rek.key,
      total_instansi: recs.length,
      total_arsiparis: totals.total,
      totals: totals,
      records: recs
    };
    window.BKN_SUMBER = 'supabase';
  }

  var T = window.BKN_TREN_2026;
  var db = T ? rpc('bkn_tren_json') : null;
  if (T && Array.isArray(db) && db.length) {
    // Periode sejak Oktober 2026 dikelola di Supabase: yang sudah dihapus admin tidak ikut ditampilkan.
    var adaDiDB = {}; db.forEach(function (s) { adaDiDB[s.key] = true; });
    var buang = T.snapshot.map(function (s, i) { return s.bulan >= 10 && !adaDiDB[s.key] ? i : -1; }).filter(function (i) { return i >= 0; });
    if (buang.length) {
      T.snapshot = T.snapshot.filter(function (s, i) { return buang.indexOf(i) < 0; });
      T.total = T.total.map(function (row) { return row.filter(function (v, i) { return buang.indexOf(i) < 0; }); });
    }
    var known = {}; T.snapshot.forEach(function (s) { known[s.key] = true; });
    var idx = {}; T.nama.forEach(function (n, i) { idx[n] = i; });
    db.forEach(function (s) {
      if (known[s.key] || !s.rows || !s.rows.length) return;
      var t = tgl(s.date); if (!t) return;
      var col = T.snapshot.length;
      T.snapshot.push({ key: s.key, label: SINGKAT[t.m - 1], tanggal: t.d + ' ' + BULAN[t.m - 1] + ' ' + t.y,
        bulan: (t.y - 2026) * 12 + t.m, tahun: t.y, instansi: s.instansi, jenjang: s.jenjang });
      T.total.forEach(function (row) { row.push(null); });
      s.rows.forEach(function (r) {
        var i = idx[r[0]];
        if (i === undefined) { i = idx[r[0]] = T.nama.length; T.nama.push(r[0]); T.total.push(new Array(col + 1).fill(null)); }
        T.total[i][col] = +r[1] || 0;
      });
      known[s.key] = true;
    });
    // urutkan periode menurut waktu
    var order = T.snapshot.map(function (s, i) { return i; }).sort(function (a, b) { return T.snapshot[a].bulan - T.snapshot[b].bulan; });
    if (order.some(function (v, i) { return v !== i; })) {
      T.snapshot = order.map(function (i) { return T.snapshot[i]; });
      T.total = T.total.map(function (row) { return order.map(function (i) { return row[i]; }); });
    }
  }
})();
