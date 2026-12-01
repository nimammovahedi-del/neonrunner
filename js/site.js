// Neon Nightrunner site. No libraries, nothing sent anywhere. Every page reads without it.
(() => {
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
  const saving = !!(navigator.connection && navigator.connection.saveData);
  const move = !less.matches && 'IntersectionObserver' in window;
  less.addEventListener('change', () => location.reload());
  const when = (els, fn, margin = '9999px 0px -12% 0px') => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { rootMargin: margin });
    els.forEach(e => io.observe(e));
  };

  if (move) {
    const root = document.documentElement, below = e => e.getBoundingClientRect().top > innerHeight;
    root.classList.add('m');

    // One switch for everything that keeps moving: the sky, the rain, the loops.
    let running = true;
    const hero = $('.hero'), film = $('.hero video'), buttons = all('[data-pause]');
    const loops = all('video[data-loop]'), seen = new WeakMap();
    const set = () => {
      if (hero) hero.classList.toggle('run', running);
      if (film && film.src) running && seen.get(film) !== false ? film.play().catch(() => {}) : film.pause();
      loops.forEach(v => { if (v.src) running && seen.get(v) ? v.play().catch(() => {}) : v.pause(); });
      buttons.forEach(b => { b.hidden = false; b.textContent = running ? 'Pause motion' : 'Play motion'; });
    };
    buttons.forEach(b => b.addEventListener('click', () => { running = !running; set(); }));
    const watch = new IntersectionObserver(es => { es.forEach(e => {
      const v = e.target; seen.set(v, e.isIntersecting);
      if (e.isIntersecting && v.dataset.loop && !v.src && !saving) { v.src = v.dataset.loop; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); }
    }); set(); }, { threshold: .25 });
    loops.forEach(v => watch.observe(v));
    if (film && innerWidth > 900 && !saving) addEventListener('load', () => setTimeout(() => {   // after the page itself has come
      film.src = film.dataset.src;
      film.addEventListener('playing', () => film.classList.add('on'), { once: true });
      watch.observe(film); set();
    }, 300));
    set();

    // Things arrive as they come into view; what is already in view is left alone.
    const put = (els, name) => els.filter(below).map(e => { e.classList.add(name); return e; });
    // (a clipped heading is never "in view" to the browser, so its parent is watched instead)
    const tn = put(all('section > h2, .lead h2, .mission h2'), 'tn');
    when([...new Set(tn.map(e => e.parentNode))], e => all(':scope > .tn', e).forEach(h => h.classList.add('in')));
    const rv = put(all('.grid > *, .count dl > div, .mission .two > *, .story, .lead p, .end .two > *, .why'), 'rv');
    rv.forEach(e => e.style.setProperty('--d', [...e.parentNode.children].indexOf(e) % 3));
    when(rv, e => e.classList.add('in'));
    when(put(all('main > section'), 'sc'), e => e.classList.add('in'));
    when(all('.rt.on').filter(g => below(g)).map(g => { g.classList.add('wait'); return g; }), g => g.classList.remove('wait'), '9999px 0px -25% 0px');
    document.addEventListener('focusin', e => { const r = e.target.closest('.rv:not(.in), .tn:not(.in)'); if (r) r.classList.add('in'); });

    // Numbers count up once. The figure itself is in the page, and is what a screen reader reads.
    when(all('[data-count]').filter(below), e => {
      const n = +e.dataset.count, t0 = performance.now(), show = document.createElement('span'), real = document.createElement('span');
      real.className = 'vh'; real.textContent = n; show.setAttribute('aria-hidden', 'true'); show.textContent = 0; e.replaceChildren(real, show);
      const step = t => { const k = Math.min(1, (t - t0) / 900); show.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });

    // A car turns while it is pointed at or has the focus.
    all('video[data-spin]').forEach(v => {
      const card = v.closest('.card');
      const go = () => { if (!v.src) v.src = v.dataset.spin; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); v.play().catch(() => {}); };
      const stop = () => { v.pause(); v.classList.remove('on'); v.currentTime = 0; };
      card.addEventListener('mouseenter', go); card.addEventListener('mouseleave', stop);
      card.addEventListener('focusin', go); card.addEventListener('focusout', stop);
    });
  }

  // The trailer window. Escape and the Close button shut it; the browser gives the focus back.
  const dlg = $('dialog');
  if (dlg) {
    const vid = $('video', dlg);
    all('[data-trailer]').forEach(b => b.addEventListener('click', () => dlg.showModal()));
    dlg.addEventListener('close', () => vid && vid.pause());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }

  // The route picker.
  const map = $('.citymap:not(.mini)');
  const show = id => {
    all('.rt', map).forEach(g => { const on = g.dataset.r === id; g.classList.toggle('on', on); if (on) map.append(g); });
    all('.now > div').forEach(d => { d.hidden = d.dataset.r !== id; });
  };
  all('.pick input').forEach(i => { i.addEventListener('change', () => show(i.value)); if (i.checked) show(i.value); });
})();
