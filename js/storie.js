/* Storie di Scarpe: tema, titolo che si scalda, bottoni, lettura, galleria, filtri. Nessuna libreria. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ——— luce / buio, condiviso con la home ——— */
  const temaBtns = $$('.tema'), meta = $('meta[name="theme-color"]');
  const sync = () => { const l = root.dataset.theme === 'light'; temaBtns.forEach(b => { b.setAttribute('aria-pressed', l); b.setAttribute('aria-label', l ? 'Buio: spegni la luce, tema scuro' : 'Luce: accendi la luce, tema chiaro'); const t = $('.lbl', b); if (t) t.textContent = l ? 'Buio' : 'Luce'; }); if (meta) meta.content = l ? '#F2EDE4' : '#0B0B0A'; };
  const apply = t => { root.dataset.theme = t; try { localStorage.setItem('mt-tema', t); } catch (e) {} sync(); heatAll(1); };
  temaBtns.forEach(b => b.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    if (!motion || !document.startViewTransition) return apply(next);
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => apply(next)).ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 900, easing: 'cubic-bezier(.87,0,.13,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  }));
  sync();

  /* ——— il titolo si scalda: grigio → metallo arancio → bianco ——— */
  const PAL = { dark: { dim: [126, 121, 113], ember: [224, 97, 47], bone: [240, 238, 232] }, light: { dim: [140, 132, 121], ember: [169, 59, 19], bone: [26, 23, 20] } };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const heatColor = (t, C) => t < .5 ? mix(C.dim, C.ember, t / .5) : mix(C.ember, C.bone, (t - .5) / .5);
  const heats = $$('[data-heat]');
  function split(el) {
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = el.textContent.replace(/\s+/g, ' ').trim();
    const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    const walk = (node, into) => node.childNodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return; if (/^\s+$/.test(part)) { into.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'w';
        [...part].forEach(ch => { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); });
        into.appendChild(w);
      }); else if (n.nodeType === 1) { const cl = n.cloneNode(false); into.appendChild(cl); walk(n, cl); }
    });
    walk(el, vis); el.textContent = ''; el.append(sr, vis); el._chars = $$('.c', vis);
  }
  function paint(el, p) {
    el._p = p; const C = root.dataset.theme === 'light' ? PAL.light : PAL.dark, ch = el._chars, n = ch.length, spread = Math.max(5, n * .18);
    for (let i = 0; i < n; i++) {
      const t = Math.min(1, Math.max(0, (p * (n + spread) - i) / spread)), [r, g, b] = heatColor(t, C);
      ch[i].style.color = `rgb(${r},${g},${b})`;
      const glow = t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
      ch[i].style.textShadow = glow > .05 ? `0 0 ${18 * glow}px rgba(224,97,47,${.55 * glow})` : 'none';
    }
  }
  function heatAll(p) { heats.forEach(el => { if (el._chars) paint(el, p ?? el._p); }); }
  if (motion) heats.forEach(el => {
    split(el); paint(el, 0);
    const t0 = performance.now() + 250, dur = 1700, ease = t => 1 - Math.pow(1 - t, 3);
    const step = now => { const k = Math.min(1, Math.max(0, (now - t0) / dur)); paint(el, ease(k)); if (k < 1) requestAnimationFrame(step); else el._chars.forEach(c => { c.style.textShadow = 'none'; }); };
    requestAnimationFrame(step);
  });

  /* ——— bottoni: il calore entra dal punto in cui arriva il puntatore ——— */
  $$('.btn').forEach(b => b.addEventListener('pointerenter', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', `${e.clientX - r.left}px`); b.style.setProperty('--y', `${e.clientY - r.top}px`); }));
  $$('.btn').forEach(b => b.addEventListener('pointerleave', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', `${e.clientX - r.left}px`); b.style.setProperty('--y', `${e.clientY - r.top}px`); }));

  /* ——— entrate ——— */
  const rev = $$('[data-reveal]');
  if (motion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rev.forEach((el, i) => { el.style.transitionDelay = el.closest('.griglia, .schede') ? `${(i % 3) * 80}ms` : ''; io.observe(el); });
  } else rev.forEach(el => el.classList.add('in'));

  /* ——— avanzamento della lettura ——— */
  const prog = $('#prog'), art = $('.storia');
  if (prog && art) {
    let raf = 0;
    const upd = () => { raf = 0; const r = art.getBoundingClientRect(), total = r.height - innerHeight * .6; prog.style.transform = `scaleX(${Math.min(1, Math.max(0, -r.top / (total || 1)))})`; };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true }); addEventListener('resize', upd); upd();
  }

  /* ——— copia il link ——— */
  $$('[data-copia-link]').forEach(b => b.addEventListener('click', async () => {
    const lab = $('.draw', b) || b, old = lab.textContent;
    try { await navigator.clipboard.writeText(location.href.split('#')[0]); lab.textContent = 'Link copiato'; } catch (e) { lab.textContent = 'Copia dalla barra degli indirizzi'; }
    setTimeout(() => { lab.textContent = old; }, 1800);
  }));

  /* ——— galleria a tutto schermo ——— */
  const lb = $('#lightbox'), zooms = $$('.zoom');
  if (lb && zooms.length && lb.showModal) {
    const lim = $('img', lb), cap = $('figcaption', lb), num = $('.lb-n', lb), prev = $('.lb-prev', lb), next = $('.lb-next', lb);
    let k = 0, opener = null;
    const show = i => {
      k = (i + zooms.length) % zooms.length; const z = zooms[k], im = $('img', z), fc = z.parentElement.querySelector('figcaption');
      lim.src = im.currentSrc || im.src; lim.alt = im.alt; cap.textContent = fc ? fc.textContent : ''; cap.hidden = !fc;
      num.textContent = zooms.length > 1 ? `${k + 1} / ${zooms.length}` : ''; prev.hidden = next.hidden = zooms.length < 2;
      if (motion) lim.animate([{ opacity: 0, scale: .97 }, { opacity: 1, scale: 1 }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    zooms.forEach((z, i) => z.addEventListener('click', () => { opener = z; show(i); lb.showModal(); document.body.style.overflow = 'hidden'; }));
    lb.addEventListener('close', () => { document.body.style.overflow = ''; opener && opener.focus(); });
    $('.lb-close', lb).addEventListener('click', () => lb.close());
    prev.addEventListener('click', () => show(k - 1)); next.addEventListener('click', () => show(k + 1));
    lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') lb.close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(k + 1); if (e.key === 'ArrowLeft') show(k - 1); });
    let sx = 0; lb.addEventListener('pointerdown', e => { sx = e.clientX; }); lb.addEventListener('pointerup', e => { const dx = e.clientX - sx; if (Math.abs(dx) > 50) show(k + (dx < 0 ? 1 : -1)); });
  }

  /* ——— archivio: filtri per rubrica ——— */
  const filtri = $$('[data-filtro]'), schede = $$('.scheda'), vuoto = $('#vuoto');
  filtri.forEach(f => f.addEventListener('click', () => {
    const v = f.dataset.filtro; filtri.forEach(x => x.setAttribute('aria-pressed', x === f));
    let n = 0; schede.forEach(s => { const on = !v || s.dataset.rubrica === v; s.hidden = !on; if (on) { n++; s.classList.add('in'); } });
    schede.forEach(s => s.classList.remove('prima')); const first = schede.find(s => !s.hidden); if (first && !v) first.classList.add('prima');
    if (vuoto) vuoto.hidden = n > 0;
  }));
})();
