raise SystemExit("The sketch was built into the site on 2026-12-25. Edit index_template.html, css/design.css, js/design.js or content/, then run python3 build.py")
"""Rebuild the sketch from the current page:  python3 _mockups/corner-lines.py"""
import json, re, pathlib
here = pathlib.Path(__file__).parent
s = (here.parent / 'index.html').read_text()
s = re.sub(r'((?:src|href|data-full)=")(images/|js/|galerie\.html)', r'\1../\2', s)
moves = json.loads((here / 'moves.json').read_text())
def add_move(m):
    n = str(int(m[2]))
    return (m[1].replace('<div ', '<div role="button" tabindex="0" ') + f'<svg class="move" viewBox="0 0 120 106" aria-hidden="true"><path fill-rule="evenodd" d="{moves[n]}"/></svg>'
            + f'<span class="rules-grid__num">{m[2]}</span>')
s, count = re.subn(r'(<div class="rules-grid__item">)<span class="rules-grid__num">(\d+)</span>', add_move, s)
assert count == 20, count
s = s.replace('</body>', '''<script>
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
</script>
</body>''', 1)
spy = '<span class="nav__spy" id="navSpy" aria-hidden="true"></span>'
assert s.count(spy) == 1
s = s.replace(spy, '<button type="button" class="nav__spy" id="navSpy"></button>')
s = s.replace('</body>', '''<script>
// The section name in the nav says where you are; a click goes to the next section, at the end back to the top
(() => {
  const spy = document.getElementById('navSpy'), named = s => document.querySelector('.nav__links a[href="#' + s.id + '"]') || s.querySelector('h2');
  const name = s => named(s).textContent, all = [...document.querySelectorAll('.section[id]')].filter(named);   // the photo strip has no name: it belongs to the section above
  const now = () => { let i = -1; all.forEach((s, n) => { if (s.getBoundingClientRect().top <= 140) i = n; }); if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) i = all.length - 1; return scrollY < 200 ? -1 : i; };
  const show = () => {
    const i = now(), end = i === all.length - 1, text = i < 0 ? '' : name(all[i]).trim();
    if (spy.textContent !== text) spy.textContent = text;
    spy.classList.toggle('at-end', end);
    spy.setAttribute('aria-label', (text ? text + (end ? ' ↑ ' : ' ↓ ') : '') + (end ? document.querySelector('.hero h1').innerText.replace(/\\s+/g, ' ') : name(all[i + 1]).trim()));
  };
  spy.addEventListener('click', () => {
    const i = now();
    glide(i === all.length - 1 ? 0 : placeOf(all[i + 1]));
  });
  addEventListener('scroll', () => requestAnimationFrame(show), { passive: true });
  new MutationObserver(show).observe(document.documentElement, { attributeFilter: ['lang'] });
  show();
})();
</script>
</body>''', 1)
# Forms use the browser's own select: label, keyboard, phone wheel and reset all work. The stylesheet dresses it
s, count = re.subn(r'\n\s*initCustomSelects\([^\n]*\);', '', s); assert count == 4, count
# No field alone in half a row
for old, new in [('<div class="form-field form-grid--full">\n              <label for="m-adresse"', '<div class="form-field">\n              <label for="m-adresse"')] + [
        (f'<div class="form-field">\n              <label for="{i}"', f'<div class="form-field form-grid--full">\n              <label for="{i}"') for i in ()]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
# Camp window in two steps: 1 what it is and one button, 2 the form. Seth's grid of facts beside the club's flyer (a picture, only in German);
# details fold. The bank details stand where the parent agrees to pay. (The first grid is also kept in saved/facts-grid.html)
i = s.index('<div class="camp-intro">'); j = s.index('<!-- Camp key details'); k = s.index('<!-- Secondary info -->'); e = s.index('<!-- Photo gallery -->'); f = s.index('<!-- Registration form -->', e)
z = s.index('</form>', f) + len('</form>'); form = s[f:z]
line = lambda key: re.search(r'<p[^>]*data-i18n="' + re.escape(key) + r'"[^>]*>.*?</p>', s[i:j], re.S)[0]
cards = dict(zip(('date', 'time', 'place', 'cost'), re.findall(r'<div class="camp-details__card.*?</div>', s[j:k], re.S))); assert len(cards) == 4
rows = dict(zip(('ages', 'included', 'bring', 'payment', 'contact', 'note'), re.findall(r'<div class="camp-secondary__row.*?</div>', s[k:e], re.S))); assert len(rows) == 6
cards['ages'] = rows['ages'].replace('camp-secondary__row', 'camp-details__card').replace('camp-secondary__label', 'camp-details__label').replace('camp-secondary__value', 'camp-details__value')
cards = {n: c.replace('class="camp-details__card', f'class="camp-details__card is-{n}', 1).replace(' camp-details__value--price', '') for n, c in cards.items()}
photos = re.findall(r'<img [^>]*camp-0[546]\.jpg[^>]*>', s[e:f]); assert len(photos) == 3
part = lambda key, body: f'<details class="camp-part"><summary><span data-i18n="{key}">{word(key)}</span></summary><div class="camp-part__in">{body}</div></details>\n'
word = lambda key: re.search("'" + re.escape(key) + r"': '([^']*)'", (here.parent / 'js/i18n.js').read_text())[1]
bare = lambda n: re.sub(r'\s*<span class="camp-secondary__label".*?</span>', '', rows[n], flags=re.S)
info = ('<div class="camp-step camp-info" id="campInfo">\n<div class="camp-intro">' + line('camp.intro') + '</div>\n<div class="camp-details">\n'
        + cards['date'] + '\n<div class="wrapper_image camp-poster" lang="de"><img src="../images/fudoshin-karate-do-wien_sommercamp-2027_flyer-front.jpg" width="1165" height="1654" alt="Flyer Karate-Sommercamp 2027, Vorderseite"></div>\n'
        + '\n'.join(cards[n] for n in ('time', 'ages', 'place', 'cost')) + '\n</div>\n'
        + '<button type="button" class="form-submit form-submit--accent camp-go" id="campGo" data-i18n="sticker.cta">Anmelden →</button>\n<div class="camp-parts">\n'
        + part('camp.activities.label', line('camp.activities') + rows['included'] + rows['bring'] + '<div class="camp-modal__gallery">' + ''.join(photos) + '</div>')
        + part('camp.table.note.label', bare('note')) + part('camp.table.contact.label', bare('contact')) + '</div>\n</div>\n')
# the form: food beside the birth date, headings only where they group something, payment before the agreement
food = re.search(r'\s*<p class="form-divider" data-i18n="camp\.form\.div2">.*?</p>(\s*<div class="form-field(?: form-grid--full)?">.*?</select>\s*</div>)', form, re.S)
form = form.replace(food[0], '')
mail = re.search(r'\s*<div class="form-field">\s*<label for="sc-email"', form)
form = form[:mail.start()] + food[1].replace(' form-grid--full', '', 1) + form[mail.start():]
form, n = re.subn(r'\s*<p class="form-divider" data-i18n="camp\.form\.div3">.*?</p>', '', form); assert n == 1
terms = form.rindex('<div class="form-field form-grid--full form-field--check">')
form = form[:terms] + rows['payment'].replace('camp-secondary__row', 'camp-secondary__row camp-pay form-grid--full', 1) + '\n            ' + form[terms:]
form = ('<div class="camp-step camp-form" id="campForm" tabindex="-1" hidden>\n<button type="button" class="camp-back" id="campBack" data-i18n="camp.back">Zurück</button>\n' + form + '\n</div>')
s = s[:i] + info + form + s[z:]
# The photo viewer can also show other pictures than the photo strip
for old, new in [("const images    = Array", "const photos    = Array"), ("let currentIdx  = 0;", "let images = photos, currentIdx = 0;\n      window.showPictures = (list, i) => { images = list; openLightbox(i); };\n      window.pictureAt = d => images[(currentIdx + d + images.length) % images.length];"),
                 ("images.forEach(function(img, i) {\n        img.closest", "photos.forEach(function(img, i) {\n        img.closest"), ("function() { openLightbox(i); }", "function() { images = photos; openLightbox(i); }")]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
# One cross per window: the map's own label has none. The camp square's cross says its name in every language
for old, new in [('closeButton: true', 'closeButton: false'), ('id="sticker-close" aria-label="Schließen"', 'id="sticker-close" aria-label="Schließen" data-i18n-aria="modal.close.aria"')]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
# The camp sign starts small, with its title beside it. When it opens and closes is in corner-lines.js
for old, new in [('<div class="sticker" id="the-sticker"', '<div class="sticker is-pill is-titled" id="the-sticker"'),
                 ("      window.addEventListener('scroll', onScroll, { passive: true });\n    })();\n\n    // ── MAP MODAL", "    })();\n\n    // ── MAP MODAL")]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
# The sign's cross belongs to the card, so both are uncovered together
s, count = re.subn(r'(\s*<button class="sticker__close".*?</button>)(\s*<div class="sticker__body">)', r'\2\1', s, flags=re.S)
assert count == 1, 'camp sign'
# Order: when and how much first, then who we are. The menu, the nav and the footer list follow
marks = ['<!-- ÜBER DEN VEREIN -->', '<!-- TRAININGSZEITEN -->', '<!-- TEAM -->']
assert all(s.count(m) == 1 for m in marks), 'section marks'
i, j, k = (s.index(m) for m in marks)
s = s[:i] + s[j:k] + s[i:j] + s[k:]
# The photos break up prices and text, instead of standing next to the trainers' pictures
i, j, k = (s.index(m) for m in ('<!-- ÜBER DEN VEREIN -->', '<!-- GALERIE -->', '<!-- TEAM -->'))
s = s[:i] + s[j:k] + s[i:j] + s[k:]
s, count = re.subn(r'([^\n]*href="#ueber" data-i18n="nav\.about"[^\n]*\n)([^\n]*href="#training"[^\n]*\n[^\n]*href="#preise"[^\n]*\n)', r'\2\1', s)
assert count == 3, count
# Training times: the group is the label, so it comes first
s, count = re.subn(r'(<span class="schedule-slot__time"[^>]*>.*?</span>)(<span class="schedule-slot__group"[^>]*>.*?</span>)', r'\2\1', s)
assert count, 'no training times'
# Footer: name, tagline, membership. The badge is already at the top of the page; Facebook is a way to get in touch
s, count = re.subn(r'\s*<img class="footer__brand-logo"[^>]*>', '', s); assert count == 1
fb = re.search(r'\s*<div class="footer__social">.*?href="([^"]+)".*?</div>', s, re.S)
s = s.replace(fb[0], '')
phone = '<li><a href="tel:+436801280502">+43 680 1280502</a></li>'
assert s.count(phone) == 1
s = s.replace(phone, phone + f'\n        <li><a href="{fb[1]}" target="_blank" rel="noopener">Facebook</a></li>')
# Footer: who, how to reach us, where, then the list of sections. The credit is small print, so it stands in the last line
cols = {k: re.search(r'    <div class="footer__col">\s*<h3 data-i18n="footer\.' + k + r'\.title">.*?</ul>\s*</div>\n', s, re.S)[0] for k in ('nav', 'locations', 'contact', 'credit')}
old = cols['nav'] + cols['locations'] + cols['contact'] + cols['credit']; assert s.count(old) == 1, 'footer columns'
s = s.replace(old, cols['contact'] + cols['locations'] + cols['nav'])
s, count = re.subn(r'(<span data-i18n="footer\.copyright">.*?</span>)', r'\1\n      <span><span data-i18n="footer.credit.title">Website Design</span>: <a href="https://sethweiner.org" target="_blank" rel="noopener">Seth&nbsp;Weiner</a></span>', s); assert count == 1
assert s.count('<h2>Fudoshin<br>Karate-Do</h2>') == 1; s = s.replace('<h2>Fudoshin<br>Karate-Do</h2>', '<h2>Fudoshin Karate-Do</h2>')
# "Fudoshin 不動心" opens the text as its own title, in red (Seth's edit). The heading stays for screen readers only (corner-lines.js does the other languages)
for old, new in [('<h3 class="h3_subtitle" data-i18n="about.concept.title">Fudoshin — 不動心<', '<h3 class="only-read" data-i18n="about.concept.title">Fudoshin<'), ('>Fudoshin (不動心) ist', '><span class="name-mark">Fudoshin <span class="kanji" lang="ja">不動心</span></span> ist')]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
# The camp's sign and its card on the page lead to information, so they say so. "Anmelden" stands only on the button inside the window
for old in ('class="aktivitaet-card__badge" data-i18n="sticker.cta">Anmelden →', 'id="sticker-cta" data-i18n="sticker.cta">Anmelden →'):
    assert s.count(old) == 1, old
    s = s.replace(old, old.replace('sticker.cta', 'camp.more').replace('Anmelden', 'Mehr Infos'))
# No year in the footer, in any language
s = s.replace('© 2026 Fudoshin', '© Fudoshin')
s = s.replace('</body>', """<script>
for (const l in translations) translations[l]['footer.copyright'] = translations[l]['footer.copyright'].replace(/© \\d{4} /, '© ');
document.querySelectorAll('[data-i18n="footer.copyright"]').forEach(e => { e.textContent = e.textContent.replace(/© \\d{4} /, '© '); });
</script>
</body>""", 1)
s = s.replace('</head>', '<meta name="robots" content="noindex">\n<link rel="stylesheet" href="corner-lines.css">\n</head>', 1)
s = s.replace('</body>', '<script src="corner-lines.js"></script>\n</body>', 1)
# "Galerie" is a word like the others: it gets translated, and leads to the gallery's sketch
s, count = re.subn(r'<a href="\.\./galerie\.html">Galerie</a>', '<a href="galerie.html" data-i18n="gallery.title">Galerie</a>', s); assert count == 2, count
s = s.replace('href="../galerie.html"', 'href="galerie.html"')
(here / 'corner-lines.html').write_text(s)

# ── The gallery page: the same page with other contents. Bar, menu, windows, footer, camp sign and viewer are the main page's own ──
src = (here.parent / 'galerie_template.html').read_text()
src = re.sub(r'<!--.*?-->', '', src, flags=re.S)
groups = re.findall(r'<h3 class="gallery-cluster__title">(.*?)</h3>.*?<div class="gallery-cluster__grid">(.*?)</div>', src, re.S); assert groups, 'gallery groups'
body = '\n      <div class="hero hero--page"><h1 data-i18n="gallery.title">Galerie</h1></div>\n'
for n, (title, pics) in enumerate(groups, 1):
    imgs = re.findall(r'<img [^>]*>', pics)
    imgs = [re.sub(r'src="(images/[^"]+)"', r'src="../\1" data-full="../\1"', i) for i in imgs]
    body += (f'\n      <section class="section" id="galerie-{n}">\n        <div class="section_wrapper">\n          <h2 class="reveal" data-i18n="gallery.g{n}">{title}</h2>\n          <div class="photo-grid photo-grid--all reveal-group">\n'
             + ''.join(f'            <div class="wrapper_image">{i}</div>\n' for i in imgs) + '          </div>\n        </div>\n      </section>\n')
i = s.index('<div class="container_content">') + len('<div class="container_content">'); j = s.index('<footer class="footer')
g = s[:i] + body + '\n    </div>\n  </div>\n\n  ' + s[j:]
g = re.sub(r'href="#(training|preise|ueber|team|aktivitaeten|regeln)"', r'href="corner-lines.html#\1"', g)
g = g.replace('<a href="#" class="nav__logo">', '<a href="corner-lines.html" class="nav__logo">').replace('<a href="galerie.html" ', '<a href="galerie.html" aria-current="page" ')
for tag in (r'<title>.*?</title>', r'<meta name="description"[^>]*>', r'<meta property="og:title"[^>]*>', r'<meta property="og:description"[^>]*>', r'<meta property="og:url"[^>]*>'):
    own = re.search(tag, src, re.S)
    if own: g = re.sub(tag, lambda m: own[0], g, count=1, flags=re.S)
assert g.count('var preloaded = false;') == 1; g = g.replace('var preloaded = false;', 'var preloaded = true;   // twenty large pictures: each loads when it is needed')
(here / 'galerie.html').write_text(g)
print('Built _mockups/corner-lines.html and _mockups/galerie.html')
