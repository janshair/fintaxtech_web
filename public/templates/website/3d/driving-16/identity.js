(() => {
  'use strict';
  const root = document.documentElement;
  root.dataset.js = 'true';
  const sample = 'Steady On';
  const sampleArea = 'Leeds';
  // A drama-range number (Ofcom reserves 01632 960xxx for fiction), so the
  // fictional school never rings a real phone. ?phone= shows a real one.
  const samplePhone = { display: '01632 960123', tel: '01632960123', international: '441632960123' };
  // The loader plays once per browser session and never under reduced motion.
  try {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && !sessionStorage.getItem('steady-on-loader')) {
      root.dataset.loader = 'on';
      sessionStorage.setItem('steady-on-loader', '1');
    }
  } catch {
    /* Storage blocked: skip the loader rather than replay it on every page. */
  }
  const clean = (value, limit) =>
    Array.from((value || '').trim().replace(/\s+/gu, ' '))
      .slice(0, limit)
      .join('');
  const initials = (name) =>
    (name.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [])
      .slice(0, 2)
      .map((word) => Array.from(word.toUpperCase())[0])
      .join('') || 'SO';
  function read() {
    const q = new URL(location.href).searchParams;
    const raw = (q.get('phone') || '').trim();
    const digits = raw.replace(/[^\d]/g, '');
    const national = digits.startsWith('0044')
      ? '0' + digits.slice(4)
      : digits.startsWith('44')
        ? '0' + digits.slice(2)
        : digits;
    const valid = raw.length <= 20 && /^[+\d ()]+$/.test(raw) && /^0\d{10}$/.test(national);
    return {
      name: clean(q.get('name'), 100),
      area: clean(q.get('area'), 100),
      phone: valid ? national.slice(0, 5) + ' ' + national.slice(5) : '',
      international: valid ? '+44' + national.slice(1) : '',
      ref: /^[A-Za-z0-9_-]{1,32}$/.test((q.get('ref') || '').trim()) ? q.get('ref').trim() : '',
    };
  }
  function hydrate() {
    const v = read(),
      name = v.name || sample;
    const put = (selector, value) =>
      document.querySelectorAll(selector).forEach((node) => {
        if (node.textContent !== value) node.textContent = value;
      });
    const attr = (selector, key, value) =>
      document.querySelectorAll(selector).forEach((node) => {
        if (node.getAttribute(key) !== value) node.setAttribute(key, value);
      });
    put('[data-business]', name);
    put('[data-monogram]', initials(name));
    put('[data-area]', v.area || sampleArea);
    put('[data-phone]', v.phone || samplePhone.display);
    const title = name + ' — Driving school website demo by FinTaxTech';
    if (document.title !== title) document.title = title;
    attr('[data-agency-link]', 'href', '/contact/' + (v.ref ? '?ref=' + encodeURIComponent(v.ref) : ''));
    // The final offer opens the template brief with this preview's values.
    const brief = new URLSearchParams({ template: 'driving-16' });
    for (const key of ['name', 'area', 'phone', 'ref']) if (v[key]) brief.set(key, v[key]);
    attr('[data-brief-link]', 'href', '/client/website-brief/templates/?' + brief);
    attr('[data-call]', 'href', 'tel:' + (v.international || samplePhone.tel));
    attr(
      '[data-whatsapp]',
      'href',
      'https://wa.me/' + (v.international ? v.international.slice(1) : samplePhone.international),
    );
  }
  // A blocking, local script plus mutation delivery before paint avoids sample-name flash.
  // Text nodes only: URL values never become markup, assets, telemetry or storage.
  const observer = new MutationObserver(hydrate);
  observer.observe(root, { childList: true, subtree: true });
  window.drivingIdentity = {
    sample,
    clean,
    initials,
    read,
    hydrate,
    stop: () => observer.disconnect(),
  };
  hydrate();
})();
