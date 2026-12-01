/* CLAUDE · ToiJi UI/UX katmani. site.js'den SONRA yuklenir; temel dosyalari ve #result metnini degistirmez. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const az = matchMedia('(prefers-reduced-motion: reduce)').matches && !(location.protocol === 'http:' && /[?&]c-hareket=1/.test(location.search));
  const tr = (document.documentElement.lang || 'tr').startsWith('tr');
  const T = tr ? { dur: 'Hareketi durdur', oyn: 'Hareketi başlat', ipucu: 'Sahneye dokun ya da imleci gezdir · Sahne seçiliyken ← → ile ilk değeri değiştir', gec: 'İçeriğe geç' }
               : { dur: 'Pause motion', oyn: 'Play motion', ipucu: 'Touch the scene or move the pointer · With the scene focused, ← → changes the first value', gec: 'Skip to content' };
  const scene = $('scene'), fig = scene && scene.closest('figure');
  if (location.protocol === 'http:' && /[?&]c-hareket=1/.test(location.search)) document.body.classList.add('c-hareket');
  if (!scene || !fig || !window.toijiScene) return;

  /* 1 · erisim: icerige gec + main kimligi */
  const main = document.querySelector('main');
  if (main && !main.id) main.id = 'icerik';
  const gec = document.createElement('a'); gec.className = 'c-gec'; gec.href = '#' + (main ? main.id : 'simulasyon'); gec.textContent = T.gec;
  document.body.prepend(gec);

  /* 2 · ortu tuvali: gecis + ortam isigi */
  const ortu = document.createElement('canvas'); ortu.className = 'c-ortu'; ortu.setAttribute('aria-hidden', 'true');
  fig.insertBefore(ortu, scene.nextSibling);
  const og = ortu.getContext('2d');
  const anlik = document.createElement('canvas'), ag = anlik.getContext('2d');
  let gecis = 0, hazir = false, calis = !az, imlec = null, son = performance.now(), zaman = 0;
  const zerre = Array.from({ length: 64 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, r: 1 + (i % 5), h: 0.05 + (i % 7) * 0.012, f: i * 1.7 }));

  if (window.toijiScene.paint.__claudeUI) return;      // baska bir Claude katmani zaten sarmis: ikinci kez sarma
  const asil = window.toijiScene.paint;
  window.toijiScene.paint = function (cv, mode, state) {
    if (hazir && !az && cv === scene && cv.width > 1) {
      anlik.width = cv.width; anlik.height = cv.height; ag.drawImage(cv, 0, 0); gecis = 1;
    }
    const ok = asil.call(this, cv, mode, state);
    hazir = true; dongu();
    return ok;
  };
  window.toijiScene.paint.__claudeUI = true;

  function boyut() {
    const r = scene.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (ortu.width !== w || ortu.height !== h) { ortu.width = w; ortu.height = h; }
    ortu.style.height = r.height + 'px';
  }
  function renk() { return getComputedStyle(document.body).getPropertyValue('--light').trim() || '#ffffff'; }
  let bekle = 0;
  function kare(s) {
    bekle = 0;
    const dt = Math.min(0.05, (s - son) / 1000); son = s; zaman += dt;
    boyut();
    const w = ortu.width, h = ortu.height;
    og.clearRect(0, 0, w, h);
    if (gecis > 0) {                                     // eski gorunum yenisine eriyerek gecer
      og.globalCompositeOperation = 'source-over';
      og.globalAlpha = gecis * gecis; og.drawImage(anlik, 0, 0, w, h); og.globalAlpha = 1;
      gecis = Math.max(0, gecis - dt / 0.42);
    }
    if (calis) {
      const c = renk();
      og.globalCompositeOperation = 'lighter';
      for (const z of zerre) {                            // suzulen isik zerreleri
        z.y -= z.h * dt; if (z.y < -0.05) { z.y = 1.05; z.x = (z.x + 0.37) % 1; }
        const x = (z.x + Math.sin(zaman * 0.6 + z.f) * 0.012) * w, y = z.y * h, r = z.r * (w / 840) * 2.2;
        const g = og.createRadialGradient(x, y, 0, x, y, r * 3);
        g.addColorStop(0, c + '55'); g.addColorStop(1, c + '00');
        og.fillStyle = g; og.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      }
      if (imlec) {                                         // imlecin isigi
        const x = imlec[0] * w, y = imlec[1] * h, R = Math.max(w, h) * 0.32;
        const g = og.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, '#ffffff38'); g.addColorStop(1, '#ffffff00');
        og.fillStyle = g; og.fillRect(0, 0, w, h);
      }
      og.globalCompositeOperation = 'source-over';
    }
    if (gecis > 0 || (calis && !document.hidden && gorunur)) bekle = requestAnimationFrame(kare);
  }
  function dongu() { if (!bekle) { son = performance.now(); bekle = requestAnimationFrame(kare); } }
  let gorunur = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { gorunur = e[0].isIntersecting; if (gorunur) dongu(); }).observe(fig);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) dongu(); });

  /* 3 · egim + imlec isigi */
  function konum(e) { const r = scene.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  scene.addEventListener('pointermove', e => {
    imlec = konum(e);
    if (!az) { fig.style.transform = `perspective(1100px) rotateY(${(imlec[0] - .5) * 7}deg) rotateX(${(.5 - imlec[1]) * 5}deg)`; fig.classList.add('c-egik'); }
    dongu();
  });
  scene.addEventListener('pointerleave', () => { imlec = null; fig.style.transform = ''; fig.classList.remove('c-egik'); dongu(); });

  /* 4 · klavye: sahne odakliyken oklar ilk sayisal degeri degistirir */
  scene.tabIndex = 0;
  scene.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const r = document.querySelector('#editors input[type=range]'); if (!r) return;
    e.preventDefault();
    if (e.key === 'ArrowRight') r.stepUp(); else r.stepDown();
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });

  /* 5 · durdur dugmesi + ipucu */
  const cap = fig.querySelector('figcaption');
  if (cap) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'c-dur';
    const yaz = () => { b.textContent = calis ? T.dur : T.oyn; b.setAttribute('aria-pressed', String(!calis)); };
    b.addEventListener('click', () => { calis = !calis; yaz(); dongu(); }); yaz(); cap.append(b);
    const p = document.createElement('p'); p.className = 'c-ipucu'; p.textContent = T.ipucu; cap.append(p);
  }

  /* 6 · kaydirici dolulugu + sonuc vurgusu */
  const doldur = r => r.style.setProperty('--c-dolu', ((r.value - r.min) / ((r.max - r.min) || 1) * 100) + '%');
  const editors = $('editors');
  // Codex: <label> icinde <output> once geldigi icin etiket output'a baglaniyor, kaydirici ADSIZ kaliyor -> erisilebilir ad ver
  const adla = el => { if ((el.labels && el.labels.length) || el.getAttribute('aria-label')) return; const l = el.closest('label'); const t = l && l.querySelector('span:not(.row), .row > span'); if (t && t.textContent.trim()) el.setAttribute('aria-label', t.textContent.trim()); };
  const tara = () => editors && editors.querySelectorAll('input,select').forEach(r => { adla(r); if (r.type !== 'range') return; doldur(r); if (!r.dataset.c) { r.dataset.c = 1; r.addEventListener('input', () => doldur(r)); } });
  if (editors) { tara(); new MutationObserver(tara).observe(editors, { childList: true }); }
  const sonuc = $('result'), out = sonuc && sonuc.closest('.output');
  if (sonuc && out && !az) {
    let onceki = sonuc.textContent;
    new MutationObserver(() => {
      if (sonuc.textContent === onceki) return; onceki = sonuc.textContent;
      out.classList.remove('c-vurgu'); void out.offsetWidth; out.classList.add('c-vurgu');
    }).observe(sonuc, { childList: true, characterData: true, subtree: true });
  }

  /* olcum kancasi (kanit icin): window.claudeUI */
  window.claudeUI = { surum: '20261201-claude-ui-v5-3', azHareket: az, calisiyor: () => calis, gecis: () => gecis };
  dongu();
})();
