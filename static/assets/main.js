// Executive Command Center — progressive enhancement only. Site works without JS.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // sticky header border
  const hdr = $('.hdr');
  const onScroll = () => hdr && hdr.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // mobile nav
  const tgl = $('.nav-toggle'), nav = $('.nav');
  if (tgl && nav) tgl.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    tgl.setAttribute('aria-expanded', open);
    tgl.textContent = open ? 'Close' : 'Menu';
  });

  // reveal on scroll
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(el => io.observe(el));
  } else $$('.rv').forEach(el => el.classList.add('in'));

  // command-center router (tabs)
  const routes = $$('.route');
  routes.forEach(btn => btn.addEventListener('click', () => {
    routes.forEach(b => b.setAttribute('aria-selected', b === btn));
    $$('.panel').forEach(p => p.classList.toggle('on', p.id === btn.getAttribute('aria-controls')));
  }));
  const rl = $('.routes');
  if (rl) rl.addEventListener('keydown', e => {
    const i = routes.indexOf(document.activeElement);
    if (i < 0) return;
    const n = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!n) return; e.preventDefault();
    const nx = routes[(i + n + routes.length) % routes.length]; nx.focus(); nx.click();
  });

  // insights filter
  const fb = $$('.filters button');
  fb.forEach(b => b.addEventListener('click', () => {
    fb.forEach(x => x.setAttribute('aria-pressed', x === b));
    const c = b.dataset.cat;
    $$('.post[data-cat]').forEach(p => p.hidden = c !== 'all' && p.dataset.cat !== c);
  }));

  // article TOC highlight
  const tocLinks = $$('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(tocLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const io2 = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { tocLinks.forEach(a => a.classList.remove('on')); map.get(e.target.id)?.classList.add('on'); }
    }), { rootMargin: '-20% 0px -70% 0px' });
    map.forEach((_, id) => { const h = document.getElementById(id); h && io2.observe(h); });
  }

  // in-house cost calculator (/global-finance)
  const calc = $('#calc');
  if (calc) {
    const cur = { USD: ['$', 'en-US'], GBP: ['£', 'en-GB'], CAD: ['C$', 'en-CA'] };
    const f = (v, c) => cur[c][0] + Math.round(v).toLocaleString(cur[c][1]);
    const upd = () => {
      const c = $('#c-cur').value, sal = +$('#c-sal').value, oh = +$('#c-oh').value, sw = +$('#c-sw').value, mgr = +$('#c-mgr').value;
      $('#o-sal').textContent = f(sal, c); $('#o-oh').textContent = oh + '%'; $('#o-sw').textContent = f(sw, c) + '/mo'; $('#o-mgr').textContent = mgr + ' hrs/mo';
      const overhead = sal * oh / 100, software = sw * 12, mgrCost = mgr * 12 * (sal / 2080) * 1.6;
      const total = sal + overhead + software + mgrCost;
      $('#r-total').textContent = f(total, c);
      $('#r-month').textContent = f(total / 12, c);
      $('#r-sal').textContent = f(sal, c); $('#r-oh').textContent = f(overhead, c); $('#r-sw').textContent = f(software, c); $('#r-mgr').textContent = f(mgrCost, c);
    };
    $$('input,select', calc).forEach(el => el.addEventListener('input', upd)); upd();
  }

  // forms — no backend wired yet unless data-endpoint is set
  $$('form[data-lead]').forEach(form => form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('.form-msg', form.parentElement);
    const ep = form.dataset.endpoint;
    if (ep) {
      try {
        const r = await fetch(ep, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
        if (!r.ok) throw 0;
        msg.textContent = 'Received. You will hear back within one business day.';
      } catch { msg.textContent = 'Something went wrong sending the form. Please try again shortly.'; }
    } else {
      msg.innerHTML = form.dataset.fallback || 'Thank you. Online submissions are being connected; please reach out via the firm websites listed below in the meantime.';
    }
    msg.classList.add('on'); form.reset();
  }));

  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
})();
