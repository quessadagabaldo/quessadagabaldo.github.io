/* VílaQG — scripts da landing page (sem dependências) */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const io = (cb, opts) => ('IntersectionObserver' in window ? new IntersectionObserver(cb, opts) : null);

  /* Menu no celular */
  const btn = $('.menu-btn');
  const nav = $('#nav');
  if (btn && nav) {
    const setOpen = (open, focusBtn) => {
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      if (!open && focusBtn) btn.focus();
    };
    btn.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) setOpen(false, true); });
    document.addEventListener('click', (e) => { if (nav.classList.contains('is-open') && !e.target.closest('.site-header')) setOpen(false); });
    matchMedia('(min-width: 960px)').addEventListener('change', () => setOpen(false));
  }

  /* Cabeçalho ganha sombra ao rolar */
  const header = $('.site-header');
  const onScroll = () => header?.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Link do menu acompanha a seção visível */
  const spyLinks = $$('[data-spy]');
  const spy = io((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      spyLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.spy === e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  if (spy) {
    spyLinks.forEach((a) => { const s = document.getElementById(a.dataset.spy); if (s) spy.observe(s); });
    const top = $('#inicio');
    if (top) spy.observe(top);
  }

  /* Revelação ao rolar */
  const reveal = io((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); obs.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('[data-reveal], [data-progress]').forEach((el) => (reveal ? reveal.observe(el) : el.classList.add('is-in')));

  /* Luz que segue o cursor nos cards */
  if (matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest?.('.fx');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  /* Ilustração do topo: um pulso sobe pela prumada e acende cada camada (pausa fora da tela) */
  $$('svg.stack').forEach((svg) => {
    const pulse = $('.pulse', svg);
    if (!pulse || reduce || svg.hasAttribute('data-static')) { pulse?.remove(); return; }
    const layers = $$('.layer', svg).map((el) => ({ el, y: +el.dataset.y, until: 0 }));
    const y0 = +pulse.dataset.from, y1 = +pulse.dataset.to;
    const RISE = 4200, REST = 1600;
    const start = performance.now();
    let raf = 0, visible = true;
    const tick = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const t = (now - start) % (RISE + REST);
      const u = Math.min(1, t / RISE);
      const y = y0 + (y1 - y0) * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
      pulse.setAttribute('cy', y.toFixed(1));
      pulse.style.opacity = u >= 1 ? 0 : Math.min(1, u * 8, (1 - u) * 8);
      layers.forEach((l) => {
        if (Math.abs(y - l.y) < 18 && u < 1) l.until = now + 650;
        l.el.classList.toggle('is-lit', now < l.until);
      });
      raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick); };
    io(([e]) => { visible = e.isIntersecting; run(); })?.observe(svg);
    document.addEventListener('visibilitychange', run);
    run();
  });

  /* Pilha fixa ao lado dos serviços: acende a camada da seção em leitura */
  const guide = $('#camadas-guia');
  if (guide) {
    const parts = Object.fromEntries($$('.layer', guide).map((g) => [g.dataset.key, g]));
    const setCurrent = (key) => Object.entries(parts).forEach(([k, g]) => g.classList.toggle('is-current', k === key));
    const obs = io((entries) => entries.forEach((e) => { if (e.isIntersecting) setCurrent(e.target.dataset.layer); }),
      { rootMargin: '-40% 0px -55% 0px' });
    $$('.svc[data-layer]').forEach((s) => obs?.observe(s));
    setCurrent('redes');
  }

  /* Abas dos segmentos (WAI-ARIA tabs); #condominios etc. abrem a aba certa */
  const tabs = $$('.seg-tab');
  if (tabs.length) {
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const select = (i, focus) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
      tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: tabs.length - 1 - i }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        select((i + k + tabs.length) % tabs.length, true);
      });
    });
    const fromHash = () => {
      const i = panels.findIndex((p) => p && '#' + p.id === location.hash);
      if (i < 0) return;
      select(i);
      requestAnimationFrame(() => $('#para-quem')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));
    };
    panels.forEach((p, i) => { if (p) p.hidden = i !== 0; });
    addEventListener('hashchange', fromHash);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      const i = a ? panels.findIndex((p) => p && '#' + p.id === a.getAttribute('href')) : -1;
      if (i < 0) return;
      e.preventDefault();
      history.pushState(null, '', a.getAttribute('href'));
      fromHash();
    });
    fromHash();
  }

  /* Botão flutuante do WhatsApp: aparece depois do topo e some na seção de contato */
  const fab = $('.fab');
  const hero = $('#inicio');
  const contact = $('#contato');
  if (fab && hero) {
    let pastHero = false, atContact = false;
    const update = () => fab.classList.toggle('is-visible', pastHero && !atContact);
    io(([e]) => { pastHero = !e.isIntersecting; update(); })?.observe(hero);
    if (contact) io(([e]) => { atContact = e.isIntersecting; update(); })?.observe(contact);
    if (!('IntersectionObserver' in window)) fab.classList.add('is-visible');
  }

  const year = $('#ano');
  if (year) year.textContent = new Date().getFullYear();
})();
