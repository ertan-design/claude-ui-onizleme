/* CLAUDE · AG ana sayfa UI/UX katmani · ag.js'ten SONRA (defer). ag.js'in draw() kapali; ona dokunmadan:
   secim tiklamasindan ONCE tuvalin anligini alir, yeni cizime eriyerek gecer; ortam isigi, imlec isigi, egim, ok tuslari, durdur. */
'use strict';
(() => {
  const yerel = location.protocol === 'http:';
  const zorla = yerel && /[?&]c-hareket=1/.test(location.search);
  if (zorla) document.body.classList.add('c-hareket');
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const az = () => mq.matches && !zorla;
  const tr = (document.documentElement.lang || 'tr').startsWith('tr');
  const ETIKET = tr ? 'Hareketi durdur' : 'Pause motion';
  const stage = document.getElementById('stage'), fig = stage && stage.closest('figure');
  const secenek = [...document.querySelectorAll('#choices [data-action]')];

  /* ok tuslari: secenekler arasinda gez ve sec */
  secenek.forEach((b, i) => b.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return; e.preventDefault();
    const s = secenek[(i + d + secenek.length) % secenek.length]; s.focus(); s.click();
  }));
  if (!stage || !fig) return;

  const ortu = document.createElement('canvas'); ortu.className = 'c-ortu'; ortu.setAttribute('aria-hidden', 'true');
  fig.insertBefore(ortu, stage.nextSibling);
  const og = ortu.getContext('2d'); if (!og) return;
  const anlik = document.createElement('canvas'), ag = anlik.getContext('2d');
  let gecis = 0, calis = !az(), imlec = null, son = performance.now(), zaman = 0, bekle = 0, gorunur = true;
  const zerre = Array.from({ length: 56 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .377) % 1, r: 1 + (i % 5), h: .04 + (i % 7) * .011, f: i * 1.7 }));
  const hex = (getComputedStyle(document.body).getPropertyValue('--band').trim() || '#7FFFD4');
  const renk = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#7FFFD4';

  // ag.js'in tiklama isleyicisinden ONCE (document yakalama asamasi): eski gorunumu sakla
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('#choices [data-action]') || az()) return;
    anlik.width = stage.width; anlik.height = stage.height; ag.drawImage(stage, 0, 0); gecis = 1; dongu();
  }, true);

  function boyut() {
    const r = stage.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (ortu.width !== w || ortu.height !== h) { ortu.width = w; ortu.height = h; }
    ortu.style.height = r.height + 'px'; ortu.style.top = stage.offsetTop + 'px';
  }
  function kare(s) {
    bekle = 0;
    const dt = Math.min(.05, (s - son) / 1000); son = s; zaman += dt; boyut();
    const w = ortu.width, h = ortu.height; og.clearRect(0, 0, w, h);
    if (gecis > 0) { og.globalAlpha = gecis * gecis; og.drawImage(anlik, 0, 0, w, h); og.globalAlpha = 1; gecis = Math.max(0, gecis - dt / .45); }
    if (calis) {
      og.globalCompositeOperation = 'lighter';
      for (const z of zerre) {
        z.y -= z.h * dt; if (z.y < -.05) { z.y = 1.05; z.x = (z.x + .37) % 1; }
        const x = (z.x + Math.sin(zaman * .6 + z.f) * .012) * w, y = z.y * h, r = z.r * (w / 1000) * 2.4;
        const g = og.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, renk + '66'); g.addColorStop(1, renk + '00');
        og.fillStyle = g; og.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      }
      if (imlec) { const x = imlec[0] * w, y = imlec[1] * h, R = Math.max(w, h) * .3; const g = og.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, '#ffffff33'); g.addColorStop(1, '#ffffff00'); og.fillStyle = g; og.fillRect(0, 0, w, h); }
      og.globalCompositeOperation = 'source-over';
    }
    if (gecis > 0 || (calis && gorunur && !document.hidden)) bekle = requestAnimationFrame(kare);
  }
  function dongu() { if (!bekle) { son = performance.now(); bekle = requestAnimationFrame(kare); } }
  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect(); imlec = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    if (!az()) { fig.style.transform = `perspective(1200px) rotateY(${(imlec[0] - .5) * 6}deg) rotateX(${(.5 - imlec[1]) * 4}deg)`; fig.classList.add('c-egik'); }
    dongu();
  });
  stage.addEventListener('pointerleave', () => { imlec = null; fig.style.transform = ''; fig.classList.remove('c-egik'); });
  const dur = document.createElement('button'); dur.type = 'button'; dur.className = 'c-dur'; dur.textContent = ETIKET;
  dur.setAttribute('aria-pressed', String(!calis));
  dur.addEventListener('click', () => { calis = !calis; dur.setAttribute('aria-pressed', String(!calis)); if (calis) dongu(); else og.clearRect(0, 0, ortu.width, ortu.height); });
  fig.appendChild(dur);   // figcaption'a DEGIL: ag.js her secimde caption.textContent ile icini siliyor
  if (mq.addEventListener) mq.addEventListener('change', e => { if (e.matches && !zorla) { calis = false; dur.setAttribute('aria-pressed', 'true'); og.clearRect(0, 0, ortu.width, ortu.height); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { gorunur = es[0].isIntersecting; if (gorunur) dongu(); }).observe(fig);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) dongu(); });
  if (calis) dongu();
  window.claudeAG = { surum: '20261201-claude-ag-2', calisiyor: () => calis };
})();
