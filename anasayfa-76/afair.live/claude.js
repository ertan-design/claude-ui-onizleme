/* CLAUDE · ana sayfa UI/UX final katmani · temel.js'ten SONRA (defer). CSP: yalniz 'self' — dis kaynak, satir ici stil/betik yok.
   Codex kimliklerine/slotlarina ve aria-hidden'a dokunmaz. Hero SVG geometrisinden parcaciklar kurar (tuval kirlenmez). */
'use strict';
(() => {
  const tr = (document.documentElement.lang || 'tr').startsWith('tr');
  const ETIKET = tr ? 'Hareketi durdur' : 'Pause motion';
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const yerel = location.protocol === 'http:';
  const az = () => mq.matches && !(yerel && /[?&]c-hareket=1/.test(location.search));

  /* 1 · kart etiketlerindeki ic yol izi: metni SILMEZ (temel.js aramasi textContent kullanir), yolu ekran disi span'e alir */
  for (const h of document.querySelectorAll('[data-card] .label')) {
    if (h.children.length) continue;
    const t = h.textContent, m = t.match(/\s+(\/[\w\-./]+\/?)\s*$/);
    if (!m) continue;
    h.textContent = t.slice(0, m.index);
    const s = document.createElement('span'); s.className = 'c-yol'; s.textContent = ' ' + m[1];
    h.append(s);
  }

  /* 2 · kartlar gorununce yumusak giris (baskida hepsi gorunur) */
  const grid = document.querySelector('.grid');
  const kartlar = grid ? [...grid.querySelectorAll('.card')] : [];
  const hepsiniGoster = () => kartlar.forEach(k => k.classList.add('c-gorundu'));
  if (grid && !az() && 'IntersectionObserver' in window) {
    grid.classList.add('c-gir');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, i = kartlar.indexOf(el);
      el.style.transitionDelay = (i % 6) * 45 + 'ms';
      el.classList.add('c-gorundu'); io.unobserve(el);
      el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true });
    }), { rootMargin: '0px 0px -5% 0px' });
    kartlar.forEach(k => io.observe(k));
    addEventListener('beforeprint', hepsiniGoster);
  }

  /* 3 · canli cizim: hero SVG -> parcaciklar */
  const art = document.querySelector('.hero-art'), svg = art && art.querySelector('svg');
  if (!art || !svg || az()) return;
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d'); if (!g) return;
  const cizgiRenk = getComputedStyle(svg).color || '#2F5FA3';
  let rnd = 1234567;
  const r = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const ornek = [];
  try {
    const geo = [...svg.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')].filter(e => typeof e.getTotalLength === 'function');
    const nokta = svg.createSVGPoint ? svg.createSVGPoint() : null;
    for (const e of geo) {
      const L = e.getTotalLength(); if (!(L > 0)) continue;
      const dolgu = e.getAttribute('fill'), cizgi = e.getAttribute('stroke');
      const kenarRenk = cizgi && cizgi !== 'none' ? (cizgi === 'currentColor' ? cizgiRenk : cizgi) : cizgiRenk;
      const n = Math.min(900, Math.max(40, Math.round(L / 1.6)));
      for (let i = 0; i < n; i++) { const p = e.getPointAtLength(L * i / n); ornek.push([p.x, p.y, kenarRenk]); }
      if (nokta && dolgu && dolgu !== 'none' && typeof e.isPointInFill === 'function' && e.getBBox) {
        const b = e.getBBox(), renk = dolgu === 'currentColor' ? cizgiRenk : dolgu;
        const hedefSay = Math.min(700, Math.round(b.width * b.height / 60)); let deneme = 0, k = 0;
        while (k < hedefSay && deneme++ < hedefSay * 4) {
          nokta.x = b.x + r() * b.width; nokta.y = b.y + r() * b.height;
          if (e.isPointInFill(nokta)) { ornek.push([nokta.x, nokta.y, renk]); k++; }
        }
      }
    }
  } catch (_) { return; }                     // beklenmedik SVG: Codex cizimi oldugu gibi kalir
  if (ornek.length < 50 || !svg.getScreenCTM) return;

  cv.className = 'c-tuval'; cv.setAttribute('aria-hidden', 'true');
  art.appendChild(cv); art.classList.add('c-canli');
  // durdur dugmesi Codex'in aria-hidden kabinin DISINDA: eylem satirina
  const dur = document.createElement('button'); dur.type = 'button'; dur.className = 'c-dur'; dur.textContent = ETIKET;
  (document.querySelector('.hero .actionrow') || art.parentNode).appendChild(dur);

  const N = Math.min(ornek.length, matchMedia('(pointer:coarse)').matches ? 1800 : 3200);
  const P = new Float32Array(N * 4), hedef = new Float32Array(N * 2);
  const adim = ornek.length / N;
  let gruplar = [], W = 0, H = 0, calis = true, gorunur = true, imlec = null, son = performance.now(), t = 0, bekle = 0;
  function yerlestir() {
    const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = b.width; H = b.height; cv.width = Math.max(1, Math.round(W * d)); cv.height = Math.max(1, Math.round(H * d)); g.setTransform(d, 0, 0, d, 0, 0);
    const m = svg.getScreenCTM(); if (!m) return;
    const renkler = new Map();
    for (let i = 0; i < N; i++) {
      const s = ornek[Math.floor(i * adim)];
      hedef[i * 2] = m.a * s[0] + m.c * s[1] + m.e - b.left; hedef[i * 2 + 1] = m.b * s[0] + m.d * s[1] + m.f - b.top;
      (renkler.get(s[2]) || renkler.set(s[2], []).get(s[2])).push(i);
    }
    gruplar = [...renkler];
    if (!calis) oturt();                       // durmusken: cizim kaybolmasin
  }
  function ciz() {
    g.clearRect(0, 0, W, H);
    for (const [c, ix] of gruplar) { g.fillStyle = c; for (const i of ix) g.fillRect(P[i * 4] - 1.1, P[i * 4 + 1] - 1.1, 2.2, 2.2); }
  }
  function oturt() { for (let i = 0; i < N; i++) { P[i * 4] = hedef[i * 2]; P[i * 4 + 1] = hedef[i * 2 + 1]; P[i * 4 + 2] = 0; P[i * 4 + 3] = 0; } ciz(); }
  function dagit() { for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, d = Math.max(W, H) * (.6 + r() * .5); P[i * 4] = W / 2 + Math.cos(a) * d; P[i * 4 + 1] = H / 2 + Math.sin(a) * d; P[i * 4 + 2] = 0; P[i * 4 + 3] = 0; } }
  function kare(s) {
    bekle = 0;
    const dt = Math.min(.05, (s - son) / 1000); son = s; t += dt;
    const ir = Math.max(60, Math.min(W, H) * .22), ir2 = ir * ir, sn = Math.pow(.004, dt);
    let hareket = 0;
    for (let i = 0; i < N; i++) {
      const o = i * 4; let x = P[o], y = P[o + 1], vx = P[o + 2], vy = P[o + 3];
      vx += (hedef[i * 2] - x) * 26 * dt; vy += (hedef[i * 2 + 1] - y) * 26 * dt;
      if (imlec) { const dx = x - imlec[0], dy = y - imlec[1], r2 = dx * dx + dy * dy; if (r2 < ir2) { const f = (1 - r2 / ir2) * 5200 * dt / Math.sqrt(r2 + 20); vx += dx * f; vy += dy * f; } }
      vx *= sn; vy *= sn; x += vx * dt; y += vy * dt;
      P[o] = x; P[o + 1] = y; P[o + 2] = vx; P[o + 3] = vy; hareket += Math.abs(vx) + Math.abs(vy);
    }
    ciz();
    // oturunca durur; imlec ya da yeni hareket donguyu yeniden baslatir
    if (calis && gorunur && !document.hidden && (imlec || hareket / N > .05)) bekle = requestAnimationFrame(kare);
  }
  function basla() { if (!bekle && calis && gorunur && !document.hidden) { son = performance.now(); bekle = requestAnimationFrame(kare); } }
  function durdur() { calis = false; if (bekle) { cancelAnimationFrame(bekle); bekle = 0; } oturt(); dur.setAttribute('aria-pressed', 'true'); }
  dur.setAttribute('aria-pressed', 'false');
  dur.addEventListener('click', () => { if (calis) durdur(); else { calis = true; dur.setAttribute('aria-pressed', 'false'); basla(); } });
  const konum = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointermove', e => { imlec = konum(e); basla(); });
  cv.addEventListener('pointerdown', e => { imlec = konum(e); basla(); });
  cv.addEventListener('pointerleave', () => { imlec = null; });
  cv.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') imlec = null; });
  document.addEventListener('visibilitychange', basla);
  mq.addEventListener && mq.addEventListener('change', e => { if (e.matches) durdur(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { gorunur = es[0].isIntersecting; basla(); }).observe(art);
  let z = 0;
  const yenile = () => { cancelAnimationFrame(z); z = requestAnimationFrame(() => { yerlestir(); basla(); }); };
  if ('ResizeObserver' in window) new ResizeObserver(yenile).observe(art); else addEventListener('resize', yenile);
  yerlestir(); dagit(); basla();
  window.claudeUI = { surum: '20261201-claude-anasayfa-2', parcacik: N, calisiyor: () => calis };
})();
