// The Nuclear Productions: website concept. Small, dependency-free.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;

  // phones: pin --screen to the visible height once, so heroes are exactly one screen and never grow as the toolbar hides
  if (!fine) {
    const root = document.documentElement; let w = innerWidth;
    root.style.setProperty('--screen', innerHeight + 'px');
    addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; root.style.setProperty('--screen', innerHeight + 'px'); } });
  }

  // nav: solid past the top, menu on phones
  const nav = $('.nav');
  if (nav) {
    const solid = () => nav.classList.toggle('solid', scrollY > (document.body.classList.contains('home') ? innerHeight * .55 : 40));
    solid(); addEventListener('scroll', solid, { passive: true });
    const btn = $('.menu-btn', nav);
    btn && btn.addEventListener('click', () => { const o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o); btn.textContent = o ? 'Close' : 'Menu'; });
  }

  // home hero: their own stills crossfade behind the title card
  // only the first still comes with the page; each next one is fetched a few seconds before its turn,
  // and the reel stops while the hero is off screen or the tab is hidden
  const reel = $$('.hero .reel img');
  if (reel.length) {
    let i = 0, timer = 0, seen = true; reel[0].classList.add('on');
    const fetchImg = el => { if (!el || !el.dataset.src) return; el.srcset = el.dataset.srcset; el.src = el.dataset.src; delete el.dataset.src; };
    const tick = () => {
      const prev = reel[i]; i = (i + 1) % reel.length; const next = reel[i];
      const go = () => { next.classList.remove('on'); void next.offsetWidth; next.classList.add('on'); setTimeout(() => prev.classList.remove('on'), 2400); fetchImg(reel[(i + 1) % reel.length]); };
      next.complete && next.naturalWidth ? go() : next.addEventListener('load', go, { once: true });
    };
    const run = () => { clearInterval(timer); timer = 0; if (seen && !document.hidden) timer = setInterval(tick, 6500); };
    if (!still) {
      addEventListener('load', () => setTimeout(() => fetchImg(reel[1]), 1200), { once: true });
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe($('.hero'));
      document.addEventListener('visibilitychange', run);
    }
  }

  // looping animations (embers, drifting beds, breathing glows) pause while their section is off screen
  const loops = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)));
  $$('.hero, .title-hero, .page-head, .streaming, .mini-foot').forEach(el => loops.observe(el));

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(el => still ? el.classList.add('in') : io.observe(el));

  // count-up numbers
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.to), dec = (el.dataset.to.split('.')[1] || '').length, suf = el.dataset.suf || '';
    if (still) { el.textContent = to.toFixed(dec) + suf; return; }
    const t0 = performance.now(), dur = 1600;
    const step = t => { const p = Math.min(1, (t - t0) / dur), v = to * (1 - Math.pow(1 - p, 3)); el.textContent = v.toFixed(dec) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .4 });
  $$('[data-to]').forEach(el => cio.observe(el));

  // YouTube: a still until tapped, then the real player (no third-party load before that)
  const load = (box, id) => {
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1" title="Video player" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  };
  $$('.player').forEach(box => { const b = $('button.yt', box); b && b.addEventListener('click', () => load(box, box.dataset.id)); });
  $$('.ep').forEach(ep => ep.addEventListener('click', () => {
    const box = $(ep.dataset.target); if (!box) return;
    $$('.ep').forEach(x => x.setAttribute('aria-pressed', x === ep)); box.dataset.id = ep.dataset.id;
    load(box, ep.dataset.id); box.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  }));

  // work filters
  const fb = $$('.filters button');
  fb.forEach(b => b.addEventListener('click', () => {
    fb.forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.f; $$('.work-grid .card').forEach(c => c.classList.toggle('hide', f !== 'all' && !c.dataset.tags.split(' ').includes(f)));
  }));

  // depth: layers drift at their own pace (desktop only, transforms only)
  const layers = $$('[data-depth]');
  if (layers.length && fine && !still) {
    let ticking = false;
    const run = () => { ticking = false; const vh = innerHeight;
      layers.forEach(el => { const r = el.parentElement.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        const mid = r.top + r.height / 2 - vh / 2; el.style.transform = `translate3d(0, ${(-mid * parseFloat(el.dataset.depth)).toFixed(1)}px, 0)`; }); };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true }); run();
  }

  // email assembled here, not in the HTML
  $$('[data-mail]').forEach(a => { const m = a.dataset.mail.split('|').reverse().join('@'); a.href = 'mailto:' + m; if (!a.textContent.trim()) a.textContent = m; });

  // enquiry form: writes the email in their mail app, nothing is sent from the page
  const form = $('#enquiry');
  form && form.addEventListener('submit', e => {
    e.preventDefault(); const d = new FormData(form), to = form.dataset.mail.split('|').reverse().join('@');
    const subject = `${d.get('type')}: ${d.get('name') || 'enquiry'}`;
    const body = `${d.get('message') || ''}\n\n${d.get('name') || ''}${d.get('link') ? '\n' + d.get('link') : ''}`;
    location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
})();
