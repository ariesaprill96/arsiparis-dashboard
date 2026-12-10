/* ekatra · gerak: animasi halus ala Apple OS untuk seluruh halaman.
 *  - Segmented control & tab: latar/garis pilihan aktif meluncur ke pilihan baru.
 *  - Masuk halaman/view: memudar, geser tipis, sedikit buram.
 *  - Angka statistik: menghitung naik saat pertama tampil atau saat nilainya berubah.
 *  - Respons tekan: lihat gerak.css.
 * Semua otomatis nonaktif bila pengguna memilih "kurangi gerakan".
 */
(function(){
  'use strict';
  if (window.Gerak) return;
  const RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches:false };
  const PEGAS = 'cubic-bezier(.22,1,.36,1)', DUR = 380;
  const AKTIF = '.active,.on,[aria-pressed="true"],[aria-selected="true"],[aria-current="page"]';

  /* ---------- segmented control ---------- */
  // Posisi terakhir per grup, supaya grup yang digambar ulang tetap meluncur dari posisi lama.
  const memori = new Map();
  const kunciGrup = el => el.id || el.getAttribute('aria-label') || el.className.split(' ')[0];

  function segmen(el, opsi){
    if (!el || el.__gSeg) return; el.__gSeg = true;
    const o = Object.assign({ gaya:'pill', item:'button,a' }, opsi || {});
    const items = () => [...el.children].filter(c => c.matches(o.item) && !c.hidden && c.offsetParent !== null);
    const aktif = () => items().find(c => c.matches(AKTIF));
    const a0 = aktif(); if (!a0) { el.__gSeg = false; return; }
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const pil = document.createElement('span'); pil.className = 'g-pill g-pill-' + o.gaya; pil.setAttribute('aria-hidden', 'true');
    // Tiru tampilan pilihan aktif yang asli, lalu kosongkan latar item supaya pil yang terlihat.
    const cs = getComputedStyle(a0);
    if (o.gaya === 'line') { pil.style.background = cs.borderBottomColor !== 'rgba(0, 0, 0, 0)' ? cs.borderBottomColor : 'currentColor'; pil.style.height = (parseFloat(cs.borderBottomWidth) || 2) + 'px'; }
    else { pil.style.background = cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor; if (cs.backgroundImage === 'none') pil.style.backgroundColor = cs.backgroundColor; pil.style.boxShadow = cs.boxShadow; pil.style.borderRadius = cs.borderRadius; }
    el.classList.add('g-seg', 'g-seg-' + o.gaya); el.insertBefore(pil, el.firstChild);
    const key = kunciGrup(el);
    let posLama = memori.get(key);
    function tempatkan(anim){
      const a = aktif(); if (!a) { pil.style.opacity = '0'; return; }
      const p = { x:a.offsetLeft, y:a.offsetTop, w:a.offsetWidth, h:a.offsetHeight };
      if (posLama && pil.style.opacity === '1' && posLama.x === p.x && posLama.y === p.y && posLama.w === p.w && posLama.h === p.h) return;
      if (posLama && anim !== false && !RM.matches && (posLama.x !== p.x || posLama.w !== p.w)) {
        pil.style.transition = 'none'; atur(posLama); void pil.offsetWidth;
        pil.style.transition = `transform ${DUR}ms ${PEGAS}, width ${DUR}ms ${PEGAS}, height ${DUR}ms ${PEGAS}, opacity .2s`;
      } else pil.style.transition = 'none';
      atur(p); pil.style.opacity = '1'; posLama = p; memori.set(key, p);
    }
    function atur(p){
      if (o.gaya === 'line') { pil.style.width = p.w + 'px'; pil.style.transform = `translate(${p.x}px, ${p.y + p.h - (parseFloat(pil.style.height) || 2)}px)`; }
      else { pil.style.width = p.w + 'px'; pil.style.height = p.h + 'px'; pil.style.transform = `translate(${p.x}px, ${p.y}px)`; }
    }
    tempatkan(true);
    new MutationObserver(() => requestAnimationFrame(() => tempatkan(true))).observe(el, { subtree:true, attributes:true, attributeFilter:['class','aria-pressed','aria-selected','aria-current','hidden','style'] });
    if (window.ResizeObserver) new ResizeObserver(() => tempatkan(false)).observe(el);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => tempatkan(false));
  }

  // Daftar grup yang dipasang otomatis, termasuk grup yang muncul belakangan (digambar ulang).
  const POLA = [];
  function daftar(selektor, opsi){ POLA.push([selektor, opsi]); document.querySelectorAll(selektor).forEach(el => segmen(el, opsi)); }
  new MutationObserver(ms => {
    if (!POLA.length) return;
    for (const m of ms) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      for (const [s, o] of POLA) { if (n.matches(s)) segmen(n, o); n.querySelectorAll && n.querySelectorAll(s).forEach(el => segmen(el, o)); }
    }
  }).observe(document.documentElement, { childList:true, subtree:true });

  /* ---------- masuk halaman ---------- */
  function masuk(el){
    if (!el || RM.matches || !el.animate) return;
    el.animate([{ opacity:0, transform:'translateY(10px) scale(.995)', filter:'blur(6px)' }, { opacity:1, transform:'none', filter:'blur(0)' }],
      { duration:440, easing:PEGAS });
  }

  /* ---------- angka berhitung ---------- */
  const nilaiLama = new Map();
  const baca = t => { const s = String(t).trim(); if (!/^[\d.]+%?$/.test(s) || s === '.') return null; return { v:Number(s.replace(/\./g, '').replace('%', '')), pct:s.endsWith('%') }; };
  function hitung(el, kunci){
    if (el.__gHitung) return;
    const a = baca(el.textContent); if (!a || !isFinite(a.v)) return;
    const dari = nilaiLama.has(kunci) ? nilaiLama.get(kunci) : 0; nilaiLama.set(kunci, a.v);
    if (dari === a.v || RM.matches) return;
    const t0 = performance.now(), D = Math.min(1100, 500 + Math.log10(Math.abs(a.v - dari) + 1) * 160);
    el.__gHitung = true;
    const tulis = v => { el.textContent = Math.round(v).toLocaleString('id-ID') + (a.pct ? '%' : ''); };
    (function f(t){ const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 4); tulis(dari + (a.v - dari) * e);
      if (k < 1) requestAnimationFrame(f); else { tulis(a.v); el.__gHitung = false; } })(t0);
  }
  // Pantau elemen angka: selektor elemen angka + fungsi kunci (biasanya label di dekatnya).
  function angka(selektor, kunciFn){
    const kunci = el => (kunciFn ? kunciFn(el) : el.id) || selektor;
    const jalan = el => hitung(el, kunci(el));
    document.querySelectorAll(selektor).forEach(jalan);
    new MutationObserver(ms => {
      const set = new Set();
      ms.forEach(m => {
        const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        if (t && t.matches && t.matches(selektor)) set.add(t);
        m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.matches(selektor)) set.add(n); n.querySelectorAll && n.querySelectorAll(selektor).forEach(x => set.add(x)); });
      });
      set.forEach(el => { if (!el.__gHitung) jalan(el); });
    }).observe(document.body, { childList:true, subtree:true, characterData:true });
  }

  window.Gerak = { segmen, daftar, masuk, angka, PEGAS };
})();
