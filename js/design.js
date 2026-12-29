// The design layer's script: loads last, after the page's own scripts and js/i18n.js. Its stylesheet is css/design.css.

// The 20 rules: one tile is lit, the one pointed at last
(() => {
  const tiles = [...document.querySelectorAll('.rules-grid__item')];
  let wait;   // a moment's rest, so crossing the grid does not set off every tile
  const light = t => tiles.forEach(x => { x.classList.toggle('is-lit', x === t); });
  tiles.forEach(t => {
    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !document.querySelector('.rule-open:not([hidden])')) { clearTimeout(wait); wait = setTimeout(() => light(t), 120); } });
    t.addEventListener('pointerleave', () => clearTimeout(wait));
    t.addEventListener('click', () => light(t));
    t.addEventListener('focus', () => light(t));
  });
  light(tiles[0]);
})();

// The section name in the nav says where you are; a click goes to the next section, at the end back to the top
(() => {
  const spy = document.getElementById('navSpy'), named = s => document.querySelector('.nav__links a[href="#' + s.id + '"]') || s.querySelector('h2');
  const name = s => named(s).textContent, all = [...document.querySelectorAll('.section[id]')].filter(named);   // the photo strip has no name: it belongs to the section above
  const now = () => { let i = -1; all.forEach((s, n) => { if (s.getBoundingClientRect().top <= 140) i = n; }); if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) i = all.length - 1; return scrollY < 200 ? -1 : i; };
  const show = () => {
    const i = now(), end = i === all.length - 1, text = i < 0 ? '' : name(all[i]).trim();
    if (spy.textContent !== text) spy.textContent = text;
    spy.classList.toggle('at-end', end);
    spy.setAttribute('aria-label', (text ? text + (end ? ' ↑ ' : ' ↓ ') : '') + (end ? document.querySelector('.hero h1').innerText.replace(/\s+/g, ' ') : name(all[i + 1]).trim()));
  };
  spy.addEventListener('click', () => {
    const i = now();
    glide(i === all.length - 1 ? 0 : placeOf(all[i + 1]));
  });
  addEventListener('scroll', () => requestAnimationFrame(show), { passive: true });
  new MutationObserver(show).observe(document.documentElement, { attributeFilter: ['lang'] });
  show();
})();

// What the stylesheet cannot do: one way of scrolling, cards and photos for the keyboard, focus in windows
(() => {
  const $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ── Windows lock the page without moving it (the stylesheet keeps the scrollbar's space) ──
  _scrollLock.lock = function () { if (this._count++ === 0) document.documentElement.classList.add('no-scroll'); };
  _scrollLock.unlock = function () { if (--this._count > 0) return; this._count = 0; document.documentElement.classList.remove('no-scroll'); };

  // ── Scrolling: slow start, long soft landing; further away takes longer, never more than two seconds ──
  let run = 0;
  const stop = () => { run++; };
  window.glide = top => {
    const from = scrollY, to = Math.max(0, Math.min(top, document.documentElement.scrollHeight - innerHeight)), way = Math.abs(to - from), me = ++run;
    if (calm.matches || way < 2) return scrollTo({ top: to, behavior: 'instant' });
    const time = Math.min(2000, 1100 + way / 6); let t0;
    const step = t => {
      if (me !== run) return; t0 ??= t; const p = Math.min(1, (t - t0) / time), e = p * p * p * (p * (6 * p - 15) + 10);
      scrollTo({ top: from + (to - from) * e, behavior: 'instant' }); if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, stop, { passive: true, capture: true }));   // the reader's own hand wins
  window.placeOf = el => el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(el).scrollMarginTop || 0);
  document.addEventListener('click', e => {
    const a = e.target.closest('.nav__logo, a[href^="#"]'); if (!a || e.defaultPrevented) return;
    const id = a.getAttribute('href') || '#', logo = a.matches('.nav__logo'); if (logo && id !== '#') return e.stopImmediatePropagation();   // on the gallery the name leads home
    if (!logo && (id === '#' || ['#kontakt', '#mitglied', '#sommercamp'].includes(id))) return;
    const to = logo ? null : document.querySelector(id); if (!logo && !to) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (a.closest('.nav__overlay')) document.getElementById('navClose').click();
    glide(logo ? 0 : placeOf(to));
  }, true);

  // ── Everything that can be clicked can be reached ──
  const act = (el, on, label) => {
    el.tabIndex = 0; el.setAttribute('role', 'button'); if (label) el.setAttribute('aria-label', label);
    el.addEventListener('keydown', e => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); on.click(); } });
  };
  // A heading that opens something stays a heading and gets a button inside; the translation moves in with it
  const knob = h => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'knob';
    if (h.dataset.i18n) { b.dataset.i18n = h.dataset.i18n; h.removeAttribute('data-i18n'); }
    b.append(...h.childNodes); h.append(b); return b;
  };
  const opens = (card, head, body, cls) => {
    if (!body) return; if (/^H/.test(head.tagName)) head = knob(head); else act(head, card);
    const show = () => { head.setAttribute('aria-expanded', card.classList.contains(cls)); body.style.setProperty('--full', body.scrollHeight + 'px'); };
    new MutationObserver(show).observe(card, { attributeFilter: ['class'] }); show();
    addEventListener('resize', show); new MutationObserver(show).observe(document.documentElement, { attributeFilter: ['lang'] });   // another language is another length
  };
  $$('.aktivitaet-card').forEach(c => opens(c, c.querySelector('h2'), c.querySelector('.aktivitaet-card__desc'), 'is-open'));
  $$('.team-card--small[data-expandable]').forEach(c => opens(c, c.querySelector('.team-small__name'), c.querySelector('.team-small__bio'), 'is-expanded'));
  $$('.photo-grid .wrapper_image').forEach(p => act(p, p, p.querySelector('img').alt));
  $$('.schedule-card__location, #campLocationCard').forEach(l => act(l, l));

  if (document.querySelector('.hero--page')) {   // the browser tab says "Galerie", in every language
    const tab = () => { document.title = translations[document.documentElement.lang || 'de']['gallery.title'] + ' — Fudoshin Karate-Do Club Wien'; };
    tab(); new MutationObserver(tab).observe(document.documentElement, { attributeFilter: ['lang'] });
  }

  // ── Arrows after words are drawn, not typed: the words stay as written, the character makes room for the sign ──
  const typed = /\s*(→|↗)\s*$/;
  for (const l in translations) for (const k in translations[l]) if (typeof translations[l][k] === 'string') translations[l][k] = translations[l][k].replace(typed, '').replace(/\bAT\d\d(?: \d{4})+/, i => i.replace(/ /g, '\u00a0'));   // an account number stays in one piece
  $$('.camp-secondary__value[data-i18n-html]').forEach(e => { e.innerHTML = e.innerHTML.replace(/\bAT\d\d(?: \d{4})+/, i => i.replace(/ /g, '\u00a0')); });
  $$('a, button').forEach(e => { const m = !e.children.length && e.textContent.match(typed); if (m) { e.textContent = e.textContent.replace(typed, ''); e.classList.add(m[1] === '→' ? 'goes' : 'goes-out'); } });
  const route = document.getElementById('mapDirectionsBtn'); route.querySelector('svg').remove(); route.classList.add('goes-out');

  // ── A heading with an arrow opens what is below it. No arrow: everything is already there.
  // The trainers fold everywhere. So do the club's texts; on wide screens the first of them starts open and opening one closes the other ──
  const small = matchMedia('(max-width: 768px)'), folds = [];
  const fold = (h, parts, wide) => {   // wide: folds on wide screens too, { first, group }
    if (!h || !parts.length) return;
    const b = knob(h), box = document.createElement('div'), inn = document.createElement('div'); let wait, open;
    h.classList.add('fold-head'); box.className = 'fold'; inn.className = 'fold__in'; parts[0].before(box); box.append(inn); inn.append(...parts); inn.id = 'f-' + folds.length; b.setAttribute('aria-controls', inn.id);
    const set = (on, now) => {
      open = on; clearTimeout(wait); const fits = !small.matches && !wide;
      h.classList.toggle('can-fold', !fits); box.classList.toggle('can-fold', !fits);
      if (on && !now && wide && !small.matches) wide.group.forEach(other => other !== set && other(false));
      if (on || fits) inn.removeAttribute('hidden'); else wait = setTimeout(() => inn.setAttribute('hidden', 'until-found'), now ? 0 : 560);   // closed, but the browser's search still finds it
      if (!now) box.offsetHeight;
      box.classList.toggle('is-open', on); h.classList.toggle('is-open', on);
      b.tabIndex = fits ? -1 : 0; fits ? b.removeAttribute('aria-expanded') : b.setAttribute('aria-expanded', on);
    };
    const start = () => set(!!wide?.first && !small.matches, true);
    b.addEventListener('click', () => h.classList.contains('can-fold') && set(!open)); inn.addEventListener('beforematch', () => set(true, true));
    wide?.group.push(set); folds.push(start); start();
  };
  const club = [];
  $$('#ueber .wrapper_text').slice(1).forEach((t, i) => fold(t.querySelector('h3'), $$(':scope > p', t), { first: !i, group: club }));   // the first text is always there
  $$('.team-grid > .team-card').forEach(t => fold(t.querySelector('.team-intro'), $$(':scope > p:not(.heading-3, .team-intro)', t), { group: [] }));   // the first sentence is always there and opens the rest
  small.addEventListener('change', () => folds.forEach(f => f()));

  // The 20 rules: four, then "05–20" opens the others. Numbers need no translation
  const rules = document.querySelector('.rules-grid'), tiles = rules ? $$('.rules-grid__item', rules) : [], more = document.createElement('button');
  if (rules) {
  more.type = 'button'; more.className = 'fold-knob'; more.textContent = '05–20'; more.setAttribute('aria-expanded', false); tiles[3].after(more);
  more.addEventListener('click', () => {
    const on = rules.classList.toggle('is-open'); more.setAttribute('aria-expanded', on);
    if (on && !calm.matches) tiles.slice(4).forEach((t, i) => t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, delay: Math.min(i, 6) * 40, fill: 'backwards', easing: 'cubic-bezier(.4,0,.2,1)' }));
  });
  }

  // A clicked rule opens over a block of tiles, three across and two down (two by two on phones), uncovered from its own tile.
  // Nothing around it moves. Blocks keep to pairs of rows, so they never cover the title or the "05–20" line.
  // Open, it can be leafed through like a book: a click, → or a swipe to the left brings the next rule, ← or a swipe to the right the one before. The panel stays where it is
  if (rules) {
    const open = document.createElement('div'); let from = null, home = null, run = null;   // from: the rule shown; home: the tile the panel was opened from
    Object.assign(open, { className: 'rule-open', id: 'ruleOpen', hidden: true, tabIndex: -1 }); open.setAttribute('role', 'group'); open.setAttribute('aria-labelledby', 'ruleText');
    open.innerHTML = '<div class="rule-open__page" aria-live="polite"><span class="rules-grid__num"></span><p class="rule-open__text" id="ruleText"></p></div><button type="button" class="rule-open__go is-prev" data-i18n-aria="rules.prev.aria"></button><button type="button" class="rule-open__go" data-i18n-aria="rules.next.aria"></button><button type="button" class="legal-modal__close rule-open__close" data-i18n-aria="modal.close.aria"></button>';
    rules.append(open);
    const [page, prev, next, shut] = open.children, [num, text] = page.children;
    const place = () => {
      const seen = tiles.filter(t => t.offsetParent), uniq = k => [...new Set(seen.map(t => t[k]))].sort((a, b) => a - b), xs = uniq('offsetLeft'), ys = uniq('offsetTop');
      const row = ys.indexOf(home.offsetTop), r = Math.max(0, Math.min(row - row % 2, ys.length - 2)), wide = Math.min(3, xs.length), two = [ys[r], ys[r + 1] ?? ys[r]];
      const first = Math.max(...two.map(y => Math.min(...seen.filter(t => t.offsetTop === y).map(t => xs.indexOf(t.offsetLeft)))));
      const c = Math.max(first, Math.min(xs.indexOf(home.offsetLeft), xs.length - wide)), x = xs[c], y = two[0], w = xs[c + wide - 1] + home.offsetWidth - x, h = two[1] + home.offsetHeight - y;
      Object.assign(open.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
      tiles.forEach(t => { t.inert = t.offsetParent && t.offsetLeft >= x - 1 && t.offsetLeft < x + w && t.offsetTop >= y - 1 && t.offsetTop < y + h; });
      const to = from.offsetParent && from.inert ? from : home, l = to.offsetLeft - x, u = to.offsetTop - y;   // back into the tile of the rule last read, if it lies under the panel
      return `inset(${u}px ${w - l - home.offsetWidth}px ${h - u - home.offsetHeight}px ${l}px)`;
    };
    const move = (a, b, ms) => { run?.cancel(); return run = open.animate([{ clipPath: a }, { clipPath: b }], { duration: calm.matches ? 1 : ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' }); };
    const close = back => {
      if (open.hidden || !from) return; const tile = from.offsetParent ? from : home, small = place(); from = null; lit(tile);
      tiles.forEach(t => { t.inert = false; t.setAttribute('aria-expanded', false); }); if (back) tile.focus({ preventScroll: true });
      const end = () => { open.hidden = true; run.cancel(); run = null; }; move('inset(0)', small, 420).onfinish = end; run.effect.updateTiming({ fill: 'both' });
    };
    const lit = tile => tiles.forEach(t => t.classList.toggle('is-lit', t === tile));
    const fill = tile => {
      from = tile; num.textContent = tile.querySelector('.rules-grid__num').textContent;
      const say = tile.querySelector('.rules-grid__text'); text.dataset.i18n = say.dataset.i18n; text.innerHTML = say.innerHTML;
      page.querySelector('.move')?.remove(); page.append(tile.querySelector('.move').cloneNode(true));
      tiles.forEach(t => t.setAttribute('aria-expanded', t === tile));
    };
    const clear = () => { $$('.rule-open__page.is-old', open).forEach(o => o.remove()); page.getAnimations().forEach(a => a.cancel()); };
    const show = tile => {
      clear(); home = tile; open.hidden = false; fill(tile);
      const words = translations[document.documentElement.lang || 'de'];
      [prev, next, shut].forEach(b => b.setAttribute('aria-label', words[b.dataset.i18nAria]));
      move(place(), 'inset(0)', 520); open.focus({ preventScroll: true });
      const b = open.getBoundingClientRect(), bar = 80; if (b.top < bar || b.bottom > innerHeight) scrollBy({ top: b.height > innerHeight - bar || b.top < bar ? b.top - bar : b.bottom - innerHeight + 16, behavior: calm.matches ? 'instant' : 'smooth' });
    };
    // One rule on (1) or back (-1), after the last comes the first: the old page leaves one way, the new one arrives from the other
    const leaf = way => {
      if (!from) return; clear();
      const old = page.cloneNode(true); old.classList.add('is-old'); old.removeAttribute('aria-live'); old.setAttribute('aria-hidden', true); $$('[id], [data-i18n]', old).forEach(e => { e.removeAttribute('id'); e.removeAttribute('data-i18n'); });
      fill(tiles[(tiles.indexOf(from) + way + tiles.length) % tiles.length]); lit(from);
      if (calm.matches) return;
      page.before(old);
      old.animate([{ opacity: 1, translate: '0' }, { opacity: 0, translate: -16 * way + 'px' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).onfinish = () => old.remove();
      page.animate([{ opacity: 0, translate: 24 * way + 'px' }, { opacity: 1, translate: '0' }], { duration: 420, delay: 120, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
    };
    let hand = null, swiped = false;
    open.addEventListener('pointerdown', () => { swiped = false; });
    open.addEventListener('touchstart', e => { hand = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    open.addEventListener('touchend', e => {
      if (!hand) return; const x = e.changedTouches[0].clientX - hand[0], y = e.changedTouches[0].clientY - hand[1]; hand = null;
      if (Math.abs(x) > 40 && Math.abs(x) > 1.5 * Math.abs(y)) { swiped = true; leaf(x < 0 ? 1 : -1); }
    });
    open.addEventListener('click', e => {
      if (e.target.closest('.rule-open__close') || swiped || (!e.target.closest('button') && String(getSelection()))) return;   // marking words is not a click
      leaf(e.target.closest('.is-prev') ? -1 : 1);
    });
    tiles.forEach(t => {
      t.setAttribute('aria-expanded', false); t.setAttribute('aria-controls', 'ruleOpen');
      t.addEventListener('click', () => show(t));
      t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(t); } });
    });
    shut.addEventListener('click', () => close(true)); more.addEventListener('click', () => close(false));
    addEventListener('click', e => { if (from && !e.composedPath().includes(open) && !e.target.closest('.rules-grid__item')) close(false); });
    addEventListener('keydown', e => {
      if (!from || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('.is-open[aria-modal]')) return;
      if (e.key === 'Escape') close(true); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); leaf(e.key === 'ArrowRight' ? 1 : -1); }
    });
    new ResizeObserver(() => { if (from) home.offsetParent ? place() : close(false); }).observe(rules);
  }

  // Phones: light and dark is set in the menu, the bar keeps name, mail, language, menu
  const theme = document.querySelector('.nav__theme'), home = document.querySelector('.nav__contact-icon'), phone = matchMedia('(max-width: 599px)');
  const settle = () => phone.matches ? document.querySelector('.nav__overlay-footer').append(theme) : home.before(theme);
  settle(); phone.addEventListener('change', settle);

  // ── Weight: a quick tap ends before the eye sees it, so the pressed state stays a moment ──
  addEventListener('click', e => {
    const t = e.target.closest('.aktivitaet-card__badge, .nav > :not(.nav__lang), .nav__overlay a, .schedule-card, .aktivitaet-card, .team-card--small[data-expandable], .camp-details__card--interactive, .preise-cta__btn, .form-strip__cta, .form-submit, .map-modal__directions, .photo-grid__link, .wrapper_image, .rules-grid__item, .fold-knob, .lightbox__nav, .rule-open__go, [class$="__close"]');
    if (t) { t.classList.add('is-down'); setTimeout(() => t.classList.remove('is-down'), 140); }
  }, true);

  // ── Windows: the page behind rests, focus goes in and comes back ──
  const windows = $$('.nav__overlay, .map-modal, .legal-modal, .contact-modal, .member-modal, .camp-modal, .lightbox'); let last = null, shown = null;
  const sort = () => {
    const now = windows.filter(w => w.classList.contains('is-open')).pop() || null; if (now === shown) return;
    if (now && !shown) last = document.activeElement;
    [...document.body.children].forEach(el => { if (!/SCRIPT|STYLE/.test(el.tagName)) el.inert = !!now && el !== now; });
    if (now) { if (!now.hasAttribute('tabindex')) now.tabIndex = -1; now.focus({ preventScroll: true }); } else if (last && last.isConnected) last.focus({ preventScroll: true });
    shown = now;
  };
  windows.forEach(w => { w.style.outline = 'none'; new MutationObserver(sort).observe(w, { attributeFilter: ['class'] }); });

  // ── The camp sign in three steps: small square (its title beside it at the top of the page), a click brings the card, a click on the card opens the window ──
  const camp = document.getElementById('the-sticker'), sun = document.getElementById('sticker-tab'), go = document.getElementById('sticker-cta'), shut = document.getElementById('sticker-close');
  if (camp) {
  const closed = () => camp.classList.contains('is-pill'); let opened = 0;
  camp.querySelector('.sticker__body').addEventListener('click', e => { if (!e.target.closest('a, button')) go.click(); });
  camp.addEventListener('click', e => { if (e.target === camp && closed()) sun.click(); });   // the title is part of the sign
  go.addEventListener('click', () => { shut.click(); sun.focus({ preventScroll: true }); });   // coming back from the window, the sign is small again
  new MutationObserver(() => {
    const c = closed(); if (sun.getAttribute('aria-expanded') === String(!c)) return;
    const inside = camp.contains(document.activeElement); sun.setAttribute('aria-expanded', !c); sun.tabIndex = c ? 0 : -1;
    if (!c) { opened = scrollY; if (inside) go.focus({ preventScroll: true }); } else if (inside) sun.focus({ preventScroll: true });
  }).observe(camp, { attributeFilter: ['class'] });
  sun.setAttribute('aria-expanded', false);
  const title = () => { camp.classList.toggle('is-titled', scrollY < 40); if (!closed() && Math.abs(scrollY - opened) > 160) shut.click(); };
  addEventListener('scroll', title, { passive: true }); title();
  }

  // How wide a scrollbar is here (0 on phones): the windows take it out of their right margin
  const bar = () => { const p = document.querySelector('.member-modal__panel'); document.documentElement.style.setProperty('--bar', Math.max(0, p.offsetWidth - p.clientWidth - p.clientLeft) + 'px'); };
  bar(); addEventListener('resize', bar);

  // The menu closes exactly where it was opened: its cross lies on the three lines
  const cross = () => { const r = document.querySelector('.nav__hamburger span:nth-child(2)').getBoundingClientRect(), c = $$('.nav__close, .lightbox__close'); if (r.width) c.forEach(x => Object.assign(x.style, { right: 'auto', left: r.left + r.width / 2 - 22 + 'px', top: r.top + r.height / 2 - 22 + 'px' })); if (r.width) document.getElementById('lightbox').style.setProperty('--axis', document.documentElement.getBoundingClientRect().right - r.left - r.width / 2 + 'px'); };
  cross();
  document.getElementById('hamburger').addEventListener('click', cross); addEventListener('resize', cross);

  // The list of languages shows which one is on
  const tongue = () => $$('.nav__lang-dropdown [data-lang]').forEach(x => x.dataset.lang === document.documentElement.lang ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'));
  tongue(); new MutationObserver(tongue).observe(document.documentElement, { attributeFilter: ['lang'] });

  // Every window and every group of boxes says its name
  const named = (el, by, role) => { if (!el || !by) return; by.id ||= 'n-' + Math.random().toString(36).slice(2, 8); el.setAttribute('aria-labelledby', by.id); if (role) el.setAttribute('role', role); };
  windows.forEach(w => named(w, w.querySelector('[class$="-modal__title"], .legal-modal__tab.is-active')));
  $$('.check-group').forEach(g => { const f = g.closest('.form-field'), by = f.querySelector(':scope > label') || (f.previousElementSibling?.matches('.form-divider') && f.previousElementSibling); named(g, by, g.querySelector('[type="radio"]') ? 'radiogroup' : 'group'); });
  // The map can lie on top of the camp window: Escape closes only the map
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('mapModal').classList.contains('is-open')) { e.stopImmediatePropagation(); document.getElementById('mapModalClose').click(); } }, true);
  document.getElementById('lightboxCounter').setAttribute('aria-live', 'polite');
  // ── Registrations as a PDF (js/form-pdf.js), for camp and membership: empty for paper, or filled in: it goes to the club with the email, and the sender can save it.
  // Made on this device, kept only until the window closes. host: gets .is-sent once the registration has arrived; pane: what scrolls ──
  // After sending, a button opens WhatsApp with a ready message to the club. The number stands in <body data-whatsapp="43…">, digits only; empty: no button.
  // The message is always German, for the club, and holds no names
  const news = { kontakt: 'eine Nachricht', mitglied: 'eine Mitgliedsanmeldung', sommercamp: 'eine Anmeldung für das Sommercamp' };
  Object.keys(news).forEach(kind => {
    const form = document.querySelector(`form[name="${kind}"]`);
    if (form) new MutationObserver(() => {
      const number = document.body.dataset.whatsapp, msg = form.querySelector('.form-msg--ok');
      if (!number || !msg || msg.querySelector('a')) return;
      const a = document.createElement('a'); a.className = 'form-submit goes'; a.target = '_blank'; a.rel = 'noopener'; a.dataset.i18n = 'form.whatsapp';
      a.href = `https://wa.me/${number}?text=${encodeURIComponent(`Hallo, ich habe gerade ${news[kind]} über fudoshin.at geschickt.`)}`;
      a.textContent = translations[document.documentElement.lang || 'de']['form.whatsapp']; msg.append(a);
    }).observe(form, { childList: true });
  });
  // The payment reference takes the name as it is typed and keeps it after sending
  const payFor = (form, id, key) => {
    const ref = document.getElementById(id), put = () => {
      const n = ['vorname', 'nachname'].map(k => form.elements[k].value.trim()).filter(Boolean).join(' ');
      if (n) { ref.removeAttribute('data-i18n'); ref.textContent = n; } else { ref.dataset.i18n = key; ref.textContent = translations[document.documentElement.lang || 'de'][key]; }
    };
    form.addEventListener('input', put); form.addEventListener('change', put); return put;
  };
  const withPdf = (form, kind, host, pane) => {
    const make = async d => (await import('./form-pdf.js'))[kind](d);
    const keep = file => { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
    let filled = null, ready = null;
    form.attachment = () => { filled = Object.fromEntries(new FormData(form)); ready = make(filled).catch(() => null); return Promise.race([ready, new Promise(ok => setTimeout(ok, 10000, null))]); };   // never holds up the registration
    const box = document.createElement('div'); box.className = 'form-filled'; box.innerHTML = `<p><span data-i18n="camp.form.pdf.text"></span> <span data-i18n="${kind}.form.back"></span></p><button type="button" class="form-submit goes" data-i18n="camp.form.pdf"></button><p class="form-msg form-msg--err" role="alert" data-i18n="camp.form.pdf.error" hidden></p>`;
    const [, save, sorry] = box.children, empty = form.querySelector('.form-paper button');
    save.addEventListener('click', async () => {
      save.disabled = true; sorry.hidden = true;
      try { keep(await ready || await make(filled)); } catch { sorry.hidden = false; }
      save.disabled = false;
    });
    empty.addEventListener('click', async () => { empty.disabled = true; try { keep(await make()); } catch {} empty.disabled = false; });
    new MutationObserver(() => {
      if (!form.querySelector('.form-msg--ok') || host.classList.contains('is-sent')) return;
      host.classList.add('is-sent'); pane.scrollTop = 0; box.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = translations[document.documentElement.lang || 'de'][e.dataset.i18n]; }); host.append(box);
    }).observe(form, { childList: true });
    return { clear() { host.classList.remove('is-sent'); form.querySelector('.form-msg')?.remove(); box.remove(); filled = ready = null; } };
  };
  {
    const win = document.getElementById('memberModal'), host = win.querySelector('.member-modal__body'), form = win.querySelector('form'), copy = withPdf(form, 'member', host, win.querySelector('.member-modal__panel')), payName = payFor(form, 'memberPayName', 'member.pay.name');
    // Under 18: a parent's name is needed
    const consent = document.getElementById('memberHealthOk'), parent = document.getElementById('memberParent'), name = parent.querySelector('input');
    const ask = () => { const b = form.elements.geburtsdatum.valueAsDate, t = new Date(), young = !!b && b.getUTCFullYear() > 1900 && b < t && new Date(b.getUTCFullYear() + 18, b.getUTCMonth(), b.getUTCDate()) > t; parent.hidden = !young; name.required = young;
      const ill = !!form.elements.gesundheit.value.trim(), ok = form.elements['einwilligung-gesundheitsdaten']; consent.hidden = !ill; ok.required = ill; if (!ill) ok.checked = false; };   // health data needs its own consent
    form.addEventListener('input', ask); form.addEventListener('change', ask); form.addEventListener('reset', () => setTimeout(ask));
    form.addEventListener('submit', () => { if (parent.hidden) name.value = ''; host.classList.toggle('is-trial', form.elements.schnupper.checked); }, true);   // who wants a trial class first is not asked to pay yet
    new MutationObserver(() => { if (!win.classList.contains('is-open') && host.classList.contains('is-sent')) { copy.clear(); payName(); } }).observe(win, { attributeFilter: ['class'] });
  }
  // ── The camp window has two steps: what it is, then the form. Typed data stays until the page is reloaded; nothing is stored ──
  {
    const win = document.getElementById('campModal'), pane = win.querySelector('.camp-modal__panel'), info = document.getElementById('campInfo'), step = document.getElementById('campForm'),
      form = step.querySelector('form'), start = document.getElementById('campGo'), isOpen = () => win.classList.contains('is-open'); let at = 0, was = false, y = null;
    const typed = () => [...form.elements].some(f => f.type !== 'hidden' && f.name !== '_honey' && (f.type === 'checkbox' ? f.checked : f.value));
    const mark = () => { if (history.state?.camp) return; y = scrollY; history.scrollRestoration = 'manual'; history.pushState({ camp: 1 }, ''); };
    const show = on => {   // on: the form
      if (on) at = pane.scrollTop;
      step.hidden = !on; info.hidden = on; pane.scrollTop = on ? 0 : at; (on ? step : start).focus({ preventScroll: true });
      if (!calm.matches) (on ? step : info).animate([{ opacity: 0, transform: `translateX(${on ? 12 : -12}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
    };
    start.addEventListener('click', () => { mark(); show(true); });
    document.getElementById('campBack').addEventListener('click', () => history.state?.camp ? history.back() : show(false));
    addEventListener('popstate', () => {
      if (y !== null) { scrollTo({ top: y, behavior: 'instant' }); history.scrollRestoration = 'auto'; y = null; }   // the page behind stays where it was
      if (isOpen() && !step.hidden) show(false);
    });   // the phone's own back button goes one step back, not off the page
    new MutationObserver(() => {
      if (isOpen() === was) return; was = isOpen();
      if (was) { if (!step.hidden) mark(); return; }
      if (step.classList.contains('is-sent')) { copy.clear(); payName(); step.hidden = true; }
      else if (!typed()) step.hidden = true;
      info.hidden = !step.hidden; if (!info.hidden) { at = 0; pane.scrollTop = 0; }
      if (history.state?.camp) history.back();
    }).observe(win, { attributeFilter: ['class'] });
    const payName = payFor(form, 'campPayName', 'camp.pay.child');
    // Fields that only some parents need appear when they do; health data needs its own consent
    const el = form.elements, need = (box, on) => { const f = box.querySelector('input'); box.hidden = !on; f.required = on; if (!on) f.type === 'checkbox' ? f.checked = false : f.value = ''; };
    const ask = () => {
      need(el['ernaehrung-sonstiges'].closest('.form-field'), el.ernaehrung.value === 'Sonstiges'); need(el['allergien-welche'].closest('.form-field'), el.allergien.value === 'Ja');
      need(document.getElementById('campHealthOk'), el.allergien.value === 'Ja' || !!el.gesundheit.value.trim());
    };
    form.addEventListener('input', ask); form.addEventListener('change', ask); form.addEventListener('reset', () => setTimeout(ask)); ask();
    const copy = withPdf(form, 'camp', step, pane);
  }

  // The camp poster opens large, front and back
  const poster = document.querySelector('.camp-poster');
  if (poster) {
    const front = poster.querySelector('img'), back = new Image(); back.dataset.full = front.src.replace('front', 'back'); back.alt = front.alt.replace('Vorderseite', 'Rückseite');
    act(poster, poster, front.alt); poster.addEventListener('click', () => showPictures([front, back], 0));
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('lightbox').classList.contains('is-open')) { e.stopImmediatePropagation(); document.getElementById('lightboxClose').click(); } }, true);
  // Escape with a list open closes the list, not the window around it
  addEventListener('keydown', e => { if (e.key === 'Escape' && CSS.supports('selector(select:open)') && document.querySelector('select:open')) e.stopImmediatePropagation(); }, true);
  // Marking text and letting go outside the window is not a click beside it
  let down = null; addEventListener('pointerdown', e => { down = e.target; }, true);
  addEventListener('click', e => { if (windows.includes(e.target) && e.detail && down !== e.target) e.stopImmediatePropagation(); }, true);

  // ── The photo viewer: photos dissolve into each other, as large as the window allows ──
  // The page's own picture stays in place but unseen (it takes clicks and is what a screen reader reads);
  // what you see are layers above it, shown only once the photo is ready to be drawn.
  const box = document.getElementById('lightbox'), img = document.getElementById('lightboxImg');
  const stage = document.createElement('div'); stage.className = 'lightbox__stage'; stage.setAttribute('aria-hidden', 'true'); img.before(stage);
  let turn = 0, layer = null;
  // Where a photo that has to lose some height keeps it (0 top, 100 bottom), so heads and feet stay in
  const keep = { '01': 65, '02': 60, '03': 30, '04': 40, '05': 40, '06': 60, '07': 35, '08': 40, '09': 35, 12: 85 };
  const place = () => {
    cross();
    const W = box.clientWidth, H = box.clientHeight, css = getComputedStyle(box), px = n => parseFloat(css.getPropertyValue(n)) || 0;
    const c = document.getElementById('lightboxClose').getBoundingClientRect(), pad = px('--edge'), row = Math.max(56, 2 * (c.top + c.height / 2)), side = px('--axis') + 28;
    // Arrows beside the photo or in a row below it: whichever leaves more room (measured with a 16:9 photo on every page, so they stay put from photo to photo and page to page)
    const shape = 16 / 9, rows = Math.min(W - 2 * pad, shape * (H - 2 * row)) >= Math.min(W - 2 * side, shape * (H - 2 * pad));
    box.classList.toggle('is-rows', rows); box.style.setProperty('--row', row + 'px');
    const w = W - 2 * (rows ? pad : side), h = H - 2 * (rows ? row : pad);
    [...stage.children].forEach(l => {
      const a = l.naturalWidth, b = l.naturalHeight; if (!a) return;
      // Every landscape photo is as wide as a 16:9 one, so all stand edge to edge alike; it loses only the height that does not fit. Upright pictures are always whole
      const wide = a / b > 1.2, x = Math.min(w, h * (wide ? shape : a / b), a * 1.5), y = Math.min(x * b / a, h);
      Object.assign(l.style, { width: Math.round(x) + 'px', height: Math.round(y) + 'px', objectPosition: '50% ' + (keep[(l.src.match(/header-(\d+)\.jpg/) || [])[1]] ?? 50) + '%' });
    });
    if (layer) Object.assign(img.style, { width: layer.style.width, height: layer.style.height });
  };
  const show = async src => {
    const me = ++turn, asked = performance.now(), next = new Image(); next.src = src;
    if (!box.classList.contains('is-open') || !stage.dataset.on) { stage.replaceChildren(); layer = null; }
    stage.dataset.on = 1;
    await next.decode().catch(() => {}); if (me !== turn) return;
    const old = layer; layer = next; stage.append(next); place();
    const ease = { duration: calm.matches ? 1 : 420, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' };
    // Opening: the window itself fades in, with the photo already in it
    if (old || performance.now() - asked > 80) next.animate([{ opacity: 0 }, { opacity: 1 }], ease);
    const same = old && old.style.width === next.style.width && old.style.height === next.style.height;
    [...stage.children].slice(0, -1).forEach(l => { (l.animate(same ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: getComputedStyle(l).opacity }, { opacity: 0 }], ease)).finished.then(() => l.remove(), () => {}); });
    [1, -1].forEach(d => { const n = window.pictureAt(d); new Image().src = n.dataset.full || n.src; });
  };
  new MutationObserver(list => {
    if (list.some(m => m.attributeName === 'src')) { const src = img.getAttribute('src'); if (src) show(src); else { turn++; delete stage.dataset.on; } }   // closing: the photo stays while the window fades
    stage.style.transform = img.style.transform;
  }).observe(img, { attributeFilter: ['src', 'style'] });
  addEventListener('resize', place);

  // ── Small typographic care, in every language: "1. Dan" and "14, 1200" stay on one line; club and founder names keep German capitals ──
  $$('.nav__logo, .hero h1, .footer__brand h2, .rules-grid__author').forEach(e => { e.lang = 'de'; });
  $$('.team-card h2, .aktivitaet-card h2').forEach(e => e.setAttribute('aria-level', 3));
  const tidy = () => $$('.team-small__role, .team-card .heading-3, .footer__map-link, .schedule-card__location span').forEach(e => e.childNodes.forEach(n => {
    if (n.nodeType !== 3) return; const t = n.data.replace(/(\d\.?(?:st|nd|rd|th)?) (?=(?:Dan|Kyu)\b)/g, '$1\u00a0').replace(/(\d+,) (?=\d{4}\b)/g, '$1\u00a0'); if (t !== n.data) n.data = t;
  }));
  tidy(); new MutationObserver(tidy).observe(document.documentElement, { attributeFilter: ['lang'] });
})();
