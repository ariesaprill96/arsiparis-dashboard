/* ekatra · saran pencarian: daftar pilihan di bawah kotak cari.
 * Saran.pasang({ input, ambil(q) -> [{ nama, sub, nilai }], pilih(item | 'all', q), maks, minHuruf, labelNilai })
 * - "Semua hasil" di paling atas bila cocok lebih dari satu.
 * - Urutan: nama yang diawali ketikan, lalu kata yang diawali ketikan, lalu nilai terbesar.
 * - Panah atas/bawah, Enter, Esc. Klik di luar menutup.
 */
(function(){
  'use strict';
  if (window.Saran) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const fmt = n => n == null ? '' : Number(n).toLocaleString('id-ID');
  let cssOk = false;
  function css(){
    if (cssOk) return; cssOk = true;
    const st = document.createElement('style');
    st.textContent = `.saran-box{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:80;background:#fff;border:1px solid rgba(20,24,31,.14);border-radius:14px;box-shadow:0 18px 40px -18px rgba(20,24,31,.35);padding:6px;max-height:min(420px,60vh);overflow:auto;animation:saranIn .22s cubic-bezier(.22,1,.36,1);text-align:left}
@keyframes saranIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.saran-box[hidden]{display:none}
.saran-box button{display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px;border:0;background:none;text-align:left;padding:9px 10px;border-radius:9px;color:#111722;font:inherit;font-size:13.5px;cursor:pointer;min-height:0}
.saran-box button:hover,.saran-box button.on{background:#f2f3f1}
.saran-box b{font-weight:600;font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}
.saran-n{min-width:0}.saran-n small{display:block;font-size:11.5px;color:#6b7280;margin-top:1px}
.saran-n mark{background:none;color:#0b5d96;font-weight:600}
.saran-all{border-bottom:1px solid rgba(20,24,31,.09)!important;border-radius:9px 9px 0 0!important;margin-bottom:4px;color:#0b5d96!important;font-weight:600}
.saran-ket{font-size:12px;color:#6b7280;padding:8px 10px}`;
    document.head.appendChild(st);
  }
  function pasang(o){
    const inp = o.input; if (!inp || inp.__saran) return; inp.__saran = true; css();
    const maks = o.maks || 8, minH = o.minHuruf || 2;
    const wadah = inp.parentElement; if (getComputedStyle(wadah).position === 'static') wadah.style.position = 'relative';
    const box = document.createElement('div'); box.className = 'saran-box'; box.setAttribute('role', 'listbox'); box.hidden = true;
    box.id = (inp.id || 'cari') + '-saran'; wadah.appendChild(box);
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-controls', box.id); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('autocomplete', 'off');
    let daftar = [], idx = -1, terpilih = false;
    function tutup(){ box.hidden = true; inp.setAttribute('aria-expanded', 'false'); idx = -1; }
    function buka(){
      const q = inp.value.trim(), ql = q.toLowerCase();
      if (terpilih || ql.length < minH){ tutup(); return; }
      const semua = o.ambil(ql) || [];
      const skor = r => { const n = String(r.nama).toLowerCase(); return n.startsWith(ql) ? 0 : n.split(/[\s/(]+/).some(w => w.startsWith(ql)) ? 1 : 2; };
      daftar = semua.slice().sort((a, b) => skor(a) - skor(b) || (b.nilai || 0) - (a.nilai || 0) || String(a.nama).localeCompare(String(b.nama), 'id')).slice(0, maks); idx = -1;
      if (!semua.length){ box.innerHTML = '<div class="saran-ket">Tidak ada instansi yang cocok.</div>'; box.hidden = false; return; }
      const re = new RegExp('(' + ql.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      const tebal = n => esc(n).replace(re, '<mark>$1</mark>');
      box.innerHTML = (semua.length > 1 ? `<button type="button" class="saran-all" data-saran="all" role="option"><span>Semua hasil “${esc(q)}”</span><b>${fmt(semua.length)} instansi</b></button>` : '')
        + daftar.map((r, i) => `<button type="button" data-saran="${i}" role="option"><span class="saran-n">${tebal(r.nama)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>${r.nilai != null ? `<b>${fmt(r.nilai)}${o.labelNilai ? ' <small style="font-weight:500;color:#6b7280">' + esc(o.labelNilai) + '</small>' : ''}</b>` : ''}</button>`).join('')
        + (semua.length > daftar.length ? `<div class="saran-ket">${fmt(semua.length - daftar.length)} instansi lain; ketik lebih spesifik atau pilih “Semua hasil”.</div>` : '');
      box.hidden = false; inp.setAttribute('aria-expanded', 'true');
    }
    function pilih(k){
      const q = inp.value.trim();
      if (k === 'all'){ tutup(); o.pilih('all', q); return; }
      const r = daftar[k]; if (!r) return;
      terpilih = true; inp.value = r.nama; tutup(); o.pilih(r, q);
    }
    function sorot(d){
      const it = [...box.querySelectorAll('[data-saran]')]; if (!it.length) return;
      idx = (idx + d + it.length) % it.length; it.forEach((b, i) => b.classList.toggle('on', i === idx)); it[idx].scrollIntoView({ block:'nearest' });
    }
    inp.addEventListener('input', () => { terpilih = false; buka(); });
    inp.addEventListener('focus', buka);
    inp.addEventListener('keydown', e => {
      if (box.hidden) return;
      if (e.key === 'ArrowDown'){ e.preventDefault(); sorot(1); }
      else if (e.key === 'ArrowUp'){ e.preventDefault(); sorot(-1); }
      else if (e.key === 'Enter'){ e.preventDefault(); const it = box.querySelectorAll('[data-saran]')[idx]; pilih(it ? it.dataset.saran : 'all'); }
      else if (e.key === 'Escape'){ tutup(); }
    });
    box.addEventListener('mousedown', e => e.preventDefault());
    box.addEventListener('click', e => { const b = e.target.closest('[data-saran]'); if (b) pilih(b.dataset.saran); });
    document.addEventListener('click', e => { if (!wadah.contains(e.target)) tutup(); });
    return { tutup, buka, lepas(){ terpilih = false; } };
  }
  window.Saran = { pasang };
})();
