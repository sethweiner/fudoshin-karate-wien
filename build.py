#!/usr/bin/env python3
"""
Build script: reads YAML data from content/ and injects it into index_template.html
to produce index.html and galerie.html. Runs on Netlify deploy or locally.
The design layer is css/design.css and js/design.js: edit those directly.
"""
import json, re, yaml, html as htmlmod
import design_check
from pathlib import Path

ROOT = Path(__file__).parent
TEMPLATE = ROOT / "index_template.html"
OUTPUT = ROOT / "index.html"
CONTENT = ROOT / "content"


def load(name):
    with open(CONTENT / name, encoding="utf-8") as f:
        return yaml.safe_load(f)


def replace_section(src, section_id, new_inner):
    """Replace the innerHTML of <section ... id="section_id"> ... </section>."""
    pattern = re.compile(
        rf'(<section\s[^>]*id="{section_id}"[^>]*>)(.*?)(</section>)',
        re.DOTALL,
    )
    return pattern.sub(rf'\1\n{new_inner}\n      \3', src, count=1)


def replace_block(src, start_marker, end_marker, new_content):
    """Replace content between two HTML comment markers."""
    pattern = re.compile(
        rf'({re.escape(start_marker)})(.*?)({re.escape(end_marker)})',
        re.DOTALL,
    )
    return pattern.sub(rf'\1\n{new_content}\n  \3', src, count=1)


# ── GALLERY ────────────────────────────────────────────────────
def build_gallery(data):
    lines = []
    for p in data["photos"]:
        hidden = " wrapper_image--hidden" if p.get("hidden") else ""
        lines.append(f'            <div class="wrapper_image{hidden}"><img src="{p["thumb"]}" data-full="{p["full"]}" alt="{htmlmod.escape(p["alt"])}"></div>')
    photos_html = "\n".join(lines)
    caption = data.get("caption_html", "")
    caption_html = f'\n          <p class="caption" data-i18n-html="caption.photos">{caption}</p>' if caption else ""
    return f"""        <div class="section_wrapper">
          <div class="photo-grid reveal-group">
{photos_html}
          </div>{caption_html}
          <div class="photo-grid__link"><a href="galerie.html" data-i18n="gallery.link">Alle Fotos ansehen →</a></div>
        </div>"""


# ── SCHEDULE ───────────────────────────────────────────────────
def build_schedule(data):
    cards = []
    for i, d in enumerate(data["days"], 1):
        slots_html = "\n".join(
            f'                <div class="schedule-slot">'
            f'<span class="schedule-slot__group" data-i18n="schedule.d{i}.s{j}.group">{htmlmod.escape(s["group"])}</span>'
            f'<span class="schedule-slot__time" data-i18n="schedule.d{i}.s{j}.time">{htmlmod.escape(s["time"])}</span>'
            f'</div>'
            for j, s in enumerate(d["slots"], 1)
        )
        hidden_attr = ' style="display:none"' if d.get("hidden") else ""
        cards.append(f"""
            <div class="schedule-card"{hidden_attr}>
              <div class="schedule-card__header">
                <span class="schedule-card__day" data-i18n="schedule.d{i}.day">{htmlmod.escape(d["day"])}</span>
                <span class="schedule-card__location" data-location="{htmlmod.escape(d["location_name"])}" data-address="{htmlmod.escape(d["location_address"])}" data-lat="{d["lat"]}" data-lng="{d["lng"]}">
                  <span class="schedule-row__location-pin">⊙</span>
                  <span data-i18n="schedule.d{i}.location">{htmlmod.escape(d["location_display"])}</span>
                </span>
              </div>
              <div class="schedule-card__slots">
{slots_html}
              </div>
            </div>""")

    cards_html = "\n".join(cards)
    return f"""        <div class="section_wrapper">
          <h2 class="reveal" data-i18n="schedule.title">Trainingszeiten</h2>
          <div class="schedule schedule--days reveal">
{cards_html}
          </div>
        </div>"""


# ── PRICING ────────────────────────────────────────────────────
def build_pricing(data):
    cards = []
    prefixes = ["s", "a", "f", "d", "e"]  # up to 5 cards
    for i, card in enumerate(data["cards"]):
        p = prefixes[i] if i < len(prefixes) else f"x{i}"
        hl = " preise-card--highlight" if card.get("highlighted") else ""
        features = "\n".join(
            f'                <li data-i18n="pricing.{p}.f{j+1}">{htmlmod.escape(f)}</li>'
            for j, f in enumerate(card["features"])
        )
        cards.append(f"""            <div class="preise-card{hl}">
              <span class="preise-card__label" data-i18n="pricing.{p}.label">{htmlmod.escape(card["label"])}</span>
              <div class="preise-card__price">{htmlmod.escape(card["price"])}</div>
              <p class="preise-card__unit" data-i18n="pricing.{p}.unit">{htmlmod.escape(card["unit"])}</p>
              <ul class="preise-card__features">
{features}
              </ul>
            </div>""")

    cards_html = "\n".join(cards)
    note = htmlmod.escape(data.get("note", ""))
    trial = htmlmod.escape(data.get("trial", ""))
    return f"""        <div class="section_wrapper">
          <h2 class="reveal" data-i18n="pricing.title">Preise</h2>
          <div class="preise-grid reveal-group">
{cards_html}
          </div>
          <p class="preise-note preise-note--trial" data-i18n="pricing.trial">{trial}</p>
          <p class="preise-note" data-i18n="pricing.note">{note}</p>
          <div class="preise-cta">
            <button class="preise-cta__btn" data-open-modal="member" data-i18n="pricing.cta">Jetzt anmelden →</button>
          </div>
        </div>"""


# ── ACTIVITIES ─────────────────────────────────────────────────
def build_activities(data):
    cards = []
    i18n_keys = ["activities.tournaments", "activities.selfdefense", "activities.camps",
                 "activities.item4", "activities.item5"]
    desc_keys = ["activities.tournaments.desc", "activities.selfdefense.desc", "activities.camps.desc",
                 "activities.item4.desc", "activities.item5.desc"]
    for i, item in enumerate(data["items"]):
        key = i18n_keys[i] if i < len(i18n_keys) else f"activities.item{i+1}"
        dkey = desc_keys[i] if i < len(desc_keys) else f"activities.item{i+1}.desc"
        desc = item.get("description", "")
        desc_html = ""
        if desc:
            desc_html = f"""
              <div class="aktivitaet-card__desc" data-i18n="{dkey}">{htmlmod.escape(desc)}</div>"""
        is_camp = key == "activities.camps"
        card_attrs = ' data-camp' if is_camp else ''
        figure_html = (
            f"""<div class="aktivitaet-card__img-wrap">
                <img src="{item["image_thumb"]}" data-full="{item["image_full"]}" alt="{htmlmod.escape(item["alt"])}">
                <a href="#sommercamp" class="aktivitaet-card__badge" data-i18n="camp.more">Mehr Infos →</a>
              </div>"""
            if is_camp
            else f"""<figure><img src="{item["image_thumb"]}" data-full="{item["image_full"]}" alt="{htmlmod.escape(item["alt"])}"></figure>"""
        )
        cards.append(f"""            <div class="aktivitaet-card"{card_attrs}>
              {figure_html}
              <h2 class="heading-4 _2" data-i18n="{key}">{htmlmod.escape(item["title"])}</h2>{desc_html}
            </div>""")

    cards_html = "\n".join(cards)
    return f"""        <div class="section_wrapper">
          <h2 class="reveal" data-i18n-html="activities.title">Projekte &amp; Aktivitäten</h2>
          <div class="aktivitaeten-grid reveal-group">
{cards_html}
          </div>
        </div>"""


# ── STICKER ────────────────────────────────────────────────────
def build_sticker(data):
    if not data.get("visible", True):
        return ""
    return f"""  <div class="sticker is-pill is-titled" id="the-sticker" data-shape="sharp" data-align="left" data-tooltip="{htmlmod.escape(data["tab_text"])}">
    <div class="sticker__body">
      <button class="sticker__close" id="sticker-close" aria-label="Schließen" data-i18n-aria="modal.close.aria">✕</button>
      <span class="sticker__label" data-i18n="sticker.label">{htmlmod.escape(data["label"])}</span>
      <div class="sticker__headline" data-i18n-html="sticker.headline">{data["headline"]}</div>
      <div class="sticker__detail" data-i18n-html="sticker.detail">{data["detail"]}</div>
      <a href="{data["cta_link"]}" class="sticker__cta" id="sticker-cta" data-i18n="camp.more">{htmlmod.escape(data["cta_text"])}</a>
    </div>
    <button class="sticker__tab" id="sticker-tab">
      <span class="sticker__tab-text" data-i18n="sticker.tab">{htmlmod.escape(data["tab_text"])}</span>
      <i class="sticker__chevron">☀</i>
    </button>
  </div>"""


# ── 20 RULES ───────────────────────────────────────────────────
def add_moves(src):
    """Each rule gets its figure from content/moves.json (traced from the club's own photos)."""
    moves = json.loads((CONTENT / "moves.json").read_text(encoding="utf-8"))
    def tile(m):
        return (f'<div role="button" tabindex="0" class="rules-grid__item"><svg class="move" viewBox="0 0 120 106" aria-hidden="true">'
                f'<path fill-rule="evenodd" d="{moves[str(int(m[1]))]}"/></svg><span class="rules-grid__num">{m[1]}</span>')
    src, count = re.subn(r'<div class="rules-grid__item"><span class="rules-grid__num">(\d+)</span>', tile, src)
    if count != len(moves):
        raise SystemExit(f"✗ {count} rules, but {len(moves)} figures in content/moves.json")
    return src


# ── GALLERY PAGE ───────────────────────────────────────────────
def build_gallery_page(src, data):
    """The home page's frame (bar, menu, windows, footer, camp sign, photo viewer) around the gallery's photos."""
    esc = htmlmod.escape
    body = '\n      <div class="hero hero--page"><h1 data-i18n="gallery.title">Galerie</h1></div>\n'
    for n, group in enumerate(data["groups"], 1):
        photos = "".join(f'            <div class="wrapper_image"><img src="{p["src"]}" data-full="{p["src"]}" alt="{esc(p["alt"])}" loading="lazy"></div>\n' for p in group["photos"])
        body += f"""
      <section class="section" id="galerie-{n}">
        <div class="section_wrapper">
          <h2 class="reveal" data-i18n="gallery.g{n}">{esc(group["title"])}</h2>
          <div class="photo-grid photo-grid--all reveal-group">
{photos}          </div>
        </div>
      </section>
"""
    def swap(text, old, new):
        if text.count(old) != 1:
            raise SystemExit(f"✗ Gallery page: expected exactly one {old!r} in index_template.html")
        return text.replace(old, new)
    open_tag = '<div class="container_content">'
    i = src.index(open_tag) + len(open_tag)
    j = src.index('<footer class="footer')
    out = src[:i] + body + "\n    </div>\n  </div>\n\n  " + src[j:]
    out = re.sub(r'href="#(training|preise|ueber|team|aktivitaeten|regeln)"', r'href="index.html#\1"', out)
    out = swap(out, '<a href="#" class="nav__logo">', '<a href="index.html" class="nav__logo">')
    out = out.replace('<a href="galerie.html" ', '<a href="galerie.html" aria-current="page" ')
    title, desc = esc(data["title"]), esc(data["description"])
    for pattern, tag in [
        (r"<title>.*?</title>", f"<title>{title}</title>"),
        (r'<meta name="description"[^>]*>', f'<meta name="description" content="{desc}">'),
        (r'<meta property="og:title"[^>]*>', f'<meta property="og:title" content="{title}">'),
        (r'<meta property="og:description"[^>]*>', f'<meta property="og:description" content="{desc}">'),
        (r'<meta property="og:url"[^>]*>', f'<meta property="og:url" content="{esc(data["url"])}">'),
    ]:
        out = re.sub(pattern, lambda m: tag, out, count=1, flags=re.S)
    # Twenty large pictures: each loads when it is needed
    return swap(out, "var preloaded = false;", "var preloaded = true;")


# ── MAIN ───────────────────────────────────────────────────────
def main():
    design_check.check()
    src = TEMPLATE.read_text(encoding="utf-8")

    gallery = load("gallery.yml")
    schedule = load("schedule.yml")
    pricing = load("pricing.yml")
    activities = load("activities.yml")
    sticker = load("sticker.yml")

    # Replace sections by id
    src = replace_section(src, "fotos", build_gallery(gallery))
    src = replace_section(src, "training", build_schedule(schedule))
    src = replace_section(src, "preise", build_pricing(pricing))
    src = replace_section(src, "aktivitaeten", build_activities(activities))

    # Replace sticker block (between markers)
    sticker_html = build_sticker(sticker)
    src = replace_block(
        src,
        "<!-- ══════════════ STICKER ══════════════ -->",
        "<!-- ══════════════ /STICKER ══════════════ -->",
        sticker_html + "\n",
    )

    src = add_moves(src)

    for output, page in [(OUTPUT, src), (ROOT / "galerie.html", build_gallery_page(src, load("gallery_page.yml")))]:
        output.write_text(page, encoding="utf-8")
        print(f"✓ Built {output.name} ({len(page):,} bytes)")


if __name__ == "__main__":
    main()
