// Neon Nightrunner site. No libraries, nothing sent anywhere. Every page reads without it.
(() => {
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
  const saving = !!(navigator.connection && navigator.connection.saveData);
  // Every clip comes in three sizes. Wide screen and quick line: the full one. Phone: the small one. Otherwise the middle one.
  // A very slow line or data-saver: none, the still stays.
  const line = navigator.connection || {}, slow = saving || /2g|3g/.test(line.effectiveType || ''), wide = innerWidth >= 1200 && !(line.downlink < 5);
  const size = (v, mid) => wide && v.dataset.hd || innerWidth <= 620 && v.dataset.sm || mid;
  const give = (v, mid) => {
    v.src = size(v, mid);
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    v.addEventListener('error', () => { if (v.src.endsWith(mid)) v.classList.remove('on'); else { v.src = mid; v.play().catch(() => {}); } });
  };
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
    const loops = all('video[data-loop]'), seen = new WeakMap(), solo = !!$('.mwrap');
    const best = () => loops.reduce((m, v) => (seen.get(v) || 0) > (m ? seen.get(m) : .25) ? v : m, null);
    const set = () => {
      const one = solo && best();
      root.classList.toggle('run', running);
      if (film && film.src) running && seen.get(film) !== 0 ? film.play().catch(() => {}) : film.pause();
      loops.forEach(v => {
        const on = running && seen.get(v) > .25 && (!solo || v === one);   // on Missions, one at a time: the one most in view
        if (on && !v.src && !slow) give(v, v.dataset.loop);
        if (v.src) on ? v.play().catch(() => {}) : v.pause();
      });
      buttons.forEach(b => { b.hidden = false; b.textContent = running ? 'Pause motion' : 'Play motion'; });
    };
    buttons.forEach(b => b.addEventListener('click', () => { running = !running; set(); }));
    const watch = new IntersectionObserver(es => { es.forEach(e => seen.set(e.target, e.intersectionRatio)); set(); }, { threshold: [0, .26, .4, .55, .7, .85, 1] });
    loops.forEach(v => watch.observe(v));
    // The sky: the still comes first, the clip after the page itself has come, and no clip on a phone.
    if (film && innerWidth > 900 && !slow) addEventListener('load', () => setTimeout(() => { give(film, film.dataset.src); watch.observe(film); set(); }, 300));
    set();

    // Things arrive as they come into view; what is already in view is left alone.
    const put = (els, name) => els.filter(below).map(e => { e.classList.add(name); return e; });
    // (a clipped heading is never "in view" to the browser, so its parent is watched instead)
    const tn = put(all('section > h2, .lead h2'), 'tn');
    when([...new Set(tn.map(e => e.parentNode))], e => all(':scope > .tn', e).forEach(h => h.classList.add('in')));
    const rv = put(all('.grid > *, .row, .count dl > div, .lead p, .end .two > *, .why'), 'rv');
    rv.forEach(e => e.style.setProperty('--d', [...e.parentNode.children].indexOf(e) % 3));
    when(rv, e => e.classList.add('in'));
    when(put(all('main > section'), 'sc'), e => e.classList.add('in'));
    when(all('.rt.on').filter(g => below(g)).map(g => { g.classList.add('wait'); return g; }), g => g.classList.remove('wait'), '9999px 0px -25% 0px');
    document.addEventListener('focusin', e => { const r = e.target.closest('.rv:not(.in), .tn:not(.in)'); if (r) r.classList.add('in'); });

    // Numbers count up once. The figure itself is in the page, and is what a screen reader reads.
    when(all('[data-count]').filter(below), e => {
      const n = +e.dataset.count, dec = (e.dataset.count.split('.')[1] || '').length, clock = e.dataset.as === 'time';
      const text = v => clock ? `${Math.floor(v / 60)}:${String(Math.round(v) % 60).padStart(2, '0')}` : v.toFixed(dec);
      const t0 = performance.now(), show = document.createElement('span'), real = document.createElement('span');
      real.className = 'vh'; real.textContent = e.textContent; show.setAttribute('aria-hidden', 'true'); show.textContent = text(0); e.replaceChildren(real, show);
      const step = t => { const k = Math.min(1, (t - t0) / 900); show.textContent = text(n * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });

    // Missions: the panel lights when it arrives, and a light runs along its route only while it is on screen.
    const mis = all('.mis');
    mis.filter(m => !below(m)).forEach(m => m.classList.add('in'));
    when(mis, m => m.classList.add('in'), '9999px 0px -18% 0px');
    const near = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { threshold: .15 });
    mis.forEach(m => near.observe(m));

    // A car turns while it is pointed at or has the focus.
    all('video[data-spin]').forEach(v => {
      const card = v.closest('.card');
      const go = () => { if (slow) return; if (!v.src) give(v, v.dataset.spin); v.addEventListener('playing', () => v.classList.add('on'), { once: true }); v.play().catch(() => {}); };
      const stop = () => { v.pause(); v.classList.remove('on'); v.currentTime = 0; };
      card.addEventListener('mouseenter', go); card.addEventListener('mouseleave', stop);
      card.addEventListener('focusin', go); card.addEventListener('focusout', stop);
    });
  }

  // The mission chooser: where you are, and a button that opens it on small screens.
  const pm = $('.pickm');
  if (pm) {
    document.documentElement.classList.add('js4');
    const tog = $('.tog', pm), links = all('a', pm), panels = links.map(a => $(a.hash));
    const small = matchMedia('(max-width:1100px)'), fit = () => { tog.hidden = !small.matches; };
    const open = on => { pm.classList.toggle('open', on); tog.setAttribute('aria-expanded', on); };
    fit(); small.addEventListener('change', fit);
    tog.addEventListener('click', () => open(!pm.classList.contains('open')));
    pm.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); tog.focus(); } });
    links.forEach(a => a.addEventListener('click', () => open(false)));
    const here = () => {
      let k = 0; panels.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .45) k = i; });
      links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      const name = links[k].textContent; if (tog.textContent !== 'Mission: ' + name) tog.textContent = 'Mission: ' + name;
    };
    addEventListener('scroll', here, { passive: true }); here();
  }

  // The city from the air: tabs, markers that stay on their landmarks, and cards.
  const dt = $('.dtabs');
  if (dt) {
    const tabs = all('a', dt), views = tabs.map(a => $(a.hash));
    $('ul', dt).setAttribute('role', 'tablist');
    tabs.forEach((a, i) => { a.parentNode.setAttribute('role', 'none'); a.setAttribute('role', 'tab'); a.setAttribute('aria-controls', views[i].id); views[i].setAttribute('role', 'tabpanel'); views[i].setAttribute('aria-labelledby', a.id); });
    const pick = (k, focus) => {
      tabs.forEach((a, i) => { const on = i === k; a.setAttribute('aria-selected', on); a.tabIndex = on ? 0 : -1; views[i].hidden = !on; views[i].classList.toggle('fresh', on); });
      views[k].dispatchEvent(new Event('shown')); if (focus) tabs[k].focus({ preventScroll: true });
    };
    tabs.forEach((a, i) => {
      a.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', a.hash); pick(i); });
      a.addEventListener('keydown', e => {
        const go = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (go !== undefined) { e.preventDefault(); pick((go + tabs.length) % tabs.length, true); }
        else if (e.key === ' ') { e.preventDefault(); a.click(); }
      });
    });
    views.forEach(v => {
      const marks = all('.mk', v), cards = all('.lcard', v), film = $('.stage video', v), stage = $('.marks', v), shots = all('.stage>img,.stage>video', v); let from = null, track = null;
      const open = (id, focus) => {
        cards.forEach(c => { c.hidden = c.id !== 'c-' + id; });
        marks.forEach(m => m.setAttribute('aria-expanded', m.dataset.l === id));
        const m = marks.find(m => m.dataset.l === id);
        if (m && m.pt) cards[0].parentNode.classList.toggle('left', m.pt[0] > stage.clientWidth / 2);   // never over its own marker
        const c = cards.find(c => !c.hidden); if (c && focus) $('h3', c).focus({ preventScroll: true });
      };
      const shut = () => { open(null); if (from) from.focus({ preventScroll: true }); };
      marks.forEach(m => m.addEventListener('click', () => { from = m; m.getAttribute('aria-expanded') === 'true' ? shut() : open(m.dataset.l, true); }));
      all('.lmk button', v).forEach(b => b.addEventListener('click', () => { from = b; open(b.dataset.l, true); $('.stage', v).scrollIntoView({ block: 'nearest', behavior: move ? 'smooth' : 'auto' }); }));
      v.addEventListener('click', e => {
        if (e.target.matches('[data-shut]')) shut();
        const s = e.target.dataset && e.target.dataset.step;
        if (s) { const k = cards.findIndex(c => !c.hidden), n = (k + +s + cards.length) % cards.length; open(cards[n].id.slice(2), true); }
      });
      v.addEventListener('keydown', e => { if (e.key === 'Escape' && cards.some(c => !c.hidden)) shut(); });
      // where each marker is now: the picture is cut to the stage's shape, so the points are too
      const place = () => {
        const r = stage.getBoundingClientRect(); if (!r.width) return;
        const a = r.width / r.height / (16 / 9), kx = a < 1 ? 1 / a : 1, ky = a > 1 ? a : 1, t = film && film.currentTime || 0;
        // a narrow stage keeps the part of the picture that holds the landmarks
        let cx = .5;
        if (track) { const xs = track.xs; cx = Math.max(.5 / kx, Math.min(1 - .5 / kx, (Math.min(...xs) + Math.max(...xs)) / 2)); }
        for (const e of shots) e.style.objectPosition = (kx > 1 ? (cx - .5 / kx) / (1 - 1 / kx) * 100 : 50) + '% 50%';
        marks.forEach(m => {
          const l = track && track.marks[m.dataset.l]; let p = [parseFloat(m.dataset.x), parseFloat(m.dataset.y), 1];
          if (l) { const f = Math.min(t * track.fps, l.length - 1), i = Math.floor(f), q = l[Math.min(i + 1, l.length - 1)]; p = [l[i][0] + (q[0] - l[i][0]) * (f - i), l[i][1] + (q[1] - l[i][1]) * (f - i), l[i][2]]; }
          const x = .5 + (p[0] - cx) * kx, y = .5 + (p[1] - .5) * ky;
          m.pt = [x * r.width, y * r.height, !p[2] || x < .02 || x > .98 || y < .03 || y > .98];
        });
        // never closer than a finger: two that would touch are moved apart by half each
        const up = marks.filter(m => !m.pt[2]);
        for (let n = 0; n < 4; n++) up.forEach((a, i) => up.slice(i + 1).forEach(b => {
          const dx = b.pt[0] - a.pt[0], dy = b.pt[1] - a.pt[1], d = Math.hypot(dx, dy) || 1, over = 46 - d;
          if (over > 0) { const ux = dx / d || 1, uy = dy / d; a.pt[0] -= ux * over / 2; a.pt[1] -= uy * over / 2; b.pt[0] += ux * over / 2; b.pt[1] += uy * over / 2; }
        }));
        marks.forEach(m => {
          m.style.left = m.pt[0] + 'px'; m.style.top = m.pt[1] + 'px';
          m.classList.toggle('away', m.pt[2]);
          m.classList.toggle('r', m.pt[0] > r.width * .72); m.classList.toggle('l', m.pt[0] < r.width * .28);
        });
      };
      marks.forEach(m => { m.dataset.x = parseFloat(m.style.left) / 100; m.dataset.y = parseFloat(m.style.top) / 100; });
      place(); addEventListener('resize', place);
      let busy = false;
      const tick = () => { if (v.hidden || !film || film.paused) { busy = false; return; } place(); requestAnimationFrame(tick); };
      if (film) film.addEventListener('play', () => { if (!busy) { busy = true; requestAnimationFrame(tick); } });
      v.addEventListener('shown', () => { place(); if (film && !track) fetch(film.dataset.track).then(r => r.json()).then(d => { const xs = Object.values(d.marks).flat().map(q => q[0]); d.xs = [Math.min(...xs), Math.max(...xs)]; track = d; place(); }).catch(() => {}); });
    });
    const want = tabs.findIndex(a => a.hash === location.hash);
    pick(Math.max(0, want));
    addEventListener('hashchange', () => { const k = tabs.findIndex(a => a.hash === location.hash); if (k >= 0) pick(k); });
  }

  // The trailer window. Escape and the Close button shut it; the browser gives the focus back.
  const dlg = $('dialog');
  if (dlg) {
    const vid = $('video', dlg);
    all('[data-trailer]').forEach(b => b.addEventListener('click', () => dlg.showModal()));
    const hush = () => vid && vid.pause();   // however it is shut, the sound stops at once
    dlg.addEventListener('cancel', hush); dlg.addEventListener('close', hush); dlg.addEventListener('submit', hush);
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

// Turntables: drag the picture or move the slider; the version changes and the angle stays. A sheet of 36 pictures is
// fetched only when its card is near the screen. Nothing turns by itself.
(() => {
  // before and after: the line follows the slider that lies over the pictures
  document.querySelectorAll('.cmp .both').forEach(b => {
    const r = b.querySelector('input'), go = () => { b.style.setProperty('--p', r.value + '%'); r.setAttribute('aria-valuetext', `earlier picture ${r.value} percent, later picture ${100 - r.value} percent`); };
    document.documentElement.classList.add('js5'); r.addEventListener('input', go); go();
  });
  // where you are on the page
  const toc = [...document.querySelectorAll('.toc a')], secs = toc.map(a => document.querySelector(a.hash));
  if (toc.length) { const here = () => { let k = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) k = i; }); toc.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }; addEventListener('scroll', here, { passive: true }); here(); }
})();
(() => {
  const cards = [...document.querySelectorAll('.tt')];
  if (!cards.length) return;
  document.documentElement.classList.add('js5');
  cards.forEach(card => {
    const view = card.querySelector('.view'), img = view.querySelector('img'), sheet = view.querySelector('.sheet'), range = card.querySelector('[type=range]');
    const gens = [...card.querySelectorAll('[type=radio]')], notes = [...card.querySelectorAll('[data-g]')], have = new Map();
    const at = () => +range.value;
    const draw = () => { const n = at(); sheet.style.backgroundPosition = `${n % 6 * 20}% ${Math.floor(n / 6) * 20}%`; range.setAttribute('aria-valuetext', `${n * 10} degrees`); };
    const show = () => {
      const g = gens.find(x => x.checked), url = g.dataset.sheet;
      notes.forEach(n => { n.hidden = n.dataset.g !== g.value; });
      if (!have.has(url)) have.set(url, new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = url; }));
      have.get(url).then(() => {   // the old picture stays until the new sheet is in
        if (gens.find(x => x.checked) !== g) return;
        sheet.style.backgroundImage = `url("${url}")`; sheet.hidden = false; draw();
      }).catch(() => have.delete(url));
    };
    range.addEventListener('input', draw); gens.forEach(g => g.addEventListener('change', show));
    let x0 = null, n0 = 0;
    view.addEventListener('pointerdown', e => { x0 = e.clientX; n0 = at(); view.setPointerCapture(e.pointerId); view.classList.add('held'); e.preventDefault(); });
    view.addEventListener('pointermove', e => { if (x0 === null) return; range.value = ((n0 - Math.round((e.clientX - x0) / view.clientWidth * 36)) % 36 + 36) % 36; draw(); });
    ['pointerup', 'pointercancel'].forEach(t => view.addEventListener(t, () => { x0 = null; view.classList.remove('held'); }));
    range.addEventListener('keydown', e => {   // past the end it goes round
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return;
      e.preventDefault(); range.value = (at() + d + 36) % 36; draw();
    });
    draw();
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); show(); } }), { rootMargin: '200px' }); io.observe(card); } else show();
  });
})();
