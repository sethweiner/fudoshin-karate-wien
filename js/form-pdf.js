// The registrations for camp (two pages) and membership (two pages) as A4 PDFs in the site's own design: empty (for paper) or filled in with what was typed.
// Words come from js/i18n.js (German, the club's language), so a change there changes the PDF too. The camp follows Emir's form, the membership the form on the site.
// Everything happens on the sender's device. The pages are drawn as pictures, so names like Đorđević or Yıldız need no extra fonts.
// Sizes are in points on an A4 page (595 × 842).
const W = 595.28, H = 841.89, L = 40, R = W - 40, GAP = 12, DOTS = 200 / 72, RED = '#b03636', INK = '#141414';
const HEAD = '"Bebas Neue", "Arial Narrow", sans-serif', BODY = 'Arial, Helvetica, sans-serif';
const say = k => translations.de[k].replace(/\s*\*$/, '').trim();
const day = d => (d || '').split('-').reverse().join('.');

const picture = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL('../images/' + src, import.meta.url); });
const soon = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(ok, ms))]);   // a slow font or logo never holds up a registration

function sheet(logo, number, of, note) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(W * DOTS); c.height = Math.round(H * DOTS);
  g.scale(DOTS, DOTS); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = g.strokeStyle = INK;
  const text = (s, x, y, font, color = INK, track = 0) => { g.font = font; g.fillStyle = color; g.letterSpacing = track + 'px'; g.fillText(s, x, y); g.letterSpacing = '0px'; };
  const rows = (s, width, font) => {   // breaks long words too, such as an e-mail address
    g.font = font; const out = [];
    for (const part of String(s).split(/\n+/)) {
      let row = '';
      for (let w of part.trim().split(/\s+/)) {
        if (g.measureText((row + ' ' + w).trim()).width <= width) { row = (row + ' ' + w).trim(); continue; }
        if (row) out.push(row); row = '';
        while (g.measureText(w).width > width) { let n = w.length - 1; while (n > 1 && g.measureText(w.slice(0, n)).width > width) n--; out.push(w.slice(0, n)); w = w.slice(n); }
        row = w;
      }
      if (row) out.push(row);
    }
    return out;
  };
  const p = {
    c, y: 40,
    para(s, size = 9, x = L, width = R - L, color = INK) { const lead = size * 1.35; for (const r of rows(s, width, `${size}px ${BODY}`)) { text(r, x, p.y + size * .85, `${size}px ${BODY}`, color); p.y += lead; } },
    heading(s) { p.y += 13; text(s, L, p.y + 12, `16px ${HEAD}`, INK, .2); p.y += 19; },
    // the site's corner: a line above and a line on the left
    field(label, value, x, width, h = 44) {
      g.fillStyle = INK; g.fillRect(x, p.y, width, 1.2); g.fillRect(x, p.y, 1.2, h); text(label, x + 8, p.y + 12, `bold 7px ${BODY}`, INK, .35);
      value = String(value || '').trim(); if (!value) return;
      for (let size = 11; ; size -= .5) {   // smaller only when it would not fit
        g.font = `${size}px ${BODY}`; if (size > 7 && value.split(/\s+/).some(w => g.measureText(w).width > width - 16)) continue;
        const r = rows(value, width - 16, `${size}px ${BODY}`), lead = size * 1.2;
        if (r.length * lead <= h - 15 || size <= 5) { r.slice(0, Math.max(1, Math.floor((h - 14) / lead))).forEach((t, i) => text(t, x + 8, p.y + 17 + size * .85 + i * lead + (r.length === 1 && h < 45 ? 4 : 0), `${size}px ${BODY}`)); return; }
      }
    },
    box(on, x, y) {
      g.lineWidth = 1; g.strokeStyle = INK; g.strokeRect(x + .5, y + .5, 9, 9); if (!on) return;
      g.fillStyle = RED; g.fillRect(x, y, 10, 10); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 2.2, y + 5.2); g.lineTo(x + 4.3, y + 7.4); g.lineTo(x + 8, y + 2.8); g.stroke();
    },
    choice(label, on, x, y) { p.box(on, x, y); text(label, x + 15, y + 8.6, `10px ${BODY}`); g.font = `10px ${BODY}`; return x + 15 + g.measureText(label).width + 16; },
    agree(s, on, size = 9) { const top = p.y; p.para(s, size, L + 18, R - L - 18); p.box(on, L, top - .5); p.y += 5; },
    text, rule: (x, y, w, t = 1.2) => { g.fillStyle = INK; g.fillRect(x, y, w, t); },
  };
  if (logo) g.drawImage(logo, R - 62, 34, 62, 62.3);
  p.rule(L, H - 44, R - L, .6); text('SPORTUNION Fudoshin Karate Do Club Wien  ·  www.fudoshin.at  ·  office@fudoshin.at', L, H - 31, `7.5px ${BODY}`);
  g.textAlign = 'right'; text(`Seite ${number} / ${of}`, R, H - 31, `7.5px ${BODY}`); g.textAlign = 'left'; if (note) text(note, L, H - 20, `bold 7.5px ${BODY}`, RED);
  return p;
}

// toDataURL, not toBlob: Chrome lets toBlob wait up to a second per page
const jpeg = c => ({ bytes: Uint8Array.from(atob(c.toDataURL('image/jpeg', .88).split(',')[1]), x => x.charCodeAt(0)), w: c.width, h: c.height });

const start = async d => ({
  logo: (await Promise.all([soon(picture('logo-original.svg'), 4000), soon(document.fonts.load(`16px ${HEAD}`, 'ÄÖÜ 2027').catch(() => {}), 4000)]))[0],
  person: [d?.vorname, d?.nachname].filter(Boolean).join(' '),
  note: d && `Online ausgefüllt am ${new Date().toLocaleString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })} Uhr`,
});
const full = R - L, half = (full - GAP) / 2, right = L + half + GAP;
const finish = (pages, name, person) => {
  const who = person.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/ı/g, 'i').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return new File([pdf(pages.map(p => jpeg(p.c)))], `${name}${who ? '_' + who : ''}.pdf`, { type: 'application/pdf' });
};

// Permissions the sender did not tick count as no, as the note below them says
function photos(b, d, filled, first) {
  b.heading(say('camp.form.photo.title'));
  for (const [k, name] of [[first, 'foto-dokumentation'], ['camp.form.photo.web', 'foto-website'], ['camp.form.photo.social', 'foto-social-media']]) { b.text(say(k), L, b.y + 9, `9.5px ${BODY}`); b.choice('Ja', d[name], R - 92, b.y); b.choice('Nein', filled && !d[name], R - 44, b.y); b.y += 17; }
  b.y += 2; b.para(say('camp.form.photo.note'), 7.5);
}

// The club's account and what to write on the transfer
function account(p, what, who) {
  const cell = (label, value, x, w) => { p.field(label, '', x, w, 42); p.text(value, x + 8, p.y + 25, `9.5px ${BODY}`); };
  cell(say('camp.pay.holder'), 'SPORTUNION Fudoshin Karate Do Club Wien', L, 212); cell('IBAN', 'AT81 2011 1843 2757 9400', L + 212, 136); cell(say('camp.pay.ref'), what + ' ·', L + 348, full - 348);
  fit(p, who, L + 356, full - 358, p.y + 37, 9.5); p.y += 47;
}

// d: the form's fields by name; without it the form stays empty
export async function member(d) {
  const { logo, person, note } = await start(d), t = translations.de, a = sheet(logo, 1, 2, note), filled = !!d; d = d || {};
  a.text('Anmeldung', L, 66, `40px ${HEAD}`); a.text('Mitgliedschaft', L, 95, `27px ${HEAD}`, RED); a.y = 112;
  const fees = t['member.form.fee'].slice(1), price = f => f.match(/\((.*)\)/)[1].replace('€', ' €');
  [['s', L], ['a', right]].forEach(([k, x], i) => { a.field(say(`pricing.${k}.label`), '', x, i ? half : half + GAP, 32); a.text(`${price(fees[i])} ${say(`pricing.${k}.unit`)}`, x + 8, a.y + 25, `9.5px ${BODY}`); }); a.y += 34;
  a.heading(say('member.form.div1'));
  a.field('Vor- und Nachname', person, L, half); a.field(say('member.form.dob.label'), day(d.geburtsdatum), right, half); a.y += 50;
  a.field(say('member.form.email.label'), d.email, L, half); a.field(say('member.form.phone.label'), d.telefon, right, half); a.y += 50;
  a.field(say('member.form.address.label'), d.adresse, L, full); a.y += 50;
  a.field(say('member.form.parent.label') + ' (bei Minderjährigen)', d['eltern-name'], L, full); a.y += 44;
  a.heading(say('member.form.div2'));
  const list = (label, options, h) => { a.field(label, '', L, full, h); options.forEach(([s, on], i) => a.choice(s, on, L + 8, a.y + 20 + i * 16)); a.y += h + 6; };
  const pairs = (label, options, value) => { const h = 26 + Math.ceil(options.length / 2) * 16; a.field(label, '', L, full, h); options.forEach((s, i) => a.choice(s, value === s, i % 2 ? right + 8 : L + 8, a.y + 20 + (i >> 1) * 16)); a.y += h + 6; };
  list(say('member.form.group.label'), ['children', 'youth', 'adults'].map(k => say(`member.form.group.${k}`)).map(s => [s, d.gruppe === s]), 74);
  pairs(say('member.form.exp.label'), t['member.form.exp'].slice(1), d.erfahrung);
  pairs(say('member.form.fee.label'), fees, d.beitrag);
  list(say('member.form.extra.label'), [[say('member.form.extra.trial'), d.schnupper], [say('member.form.extra.news'), d.newsletter]], 58);
  a.field(say('member.form.notes.label'), d.anmerkungen, L, full, 70); a.y += 70;

  const b = sheet(logo, 2, 2, note);
  b.text('Einverständnis', L, 66, `40px ${HEAD}`); b.text('Mitgliedschaft', L, 95, `27px ${HEAD}`, RED); b.y = 112;
  b.field('Vor- und Nachname', person, L, full); b.y += 44;
  b.heading('Gesundheit'); b.field(say('member.form.health.label'), d.gesundheit, L, full, 76); b.y += 84; b.agree(say('camp.form.healthok'), d['einwilligung-gesundheitsdaten'], 8.5);
  photos(b, d, filled, 'member.form.photo.doc');
  b.heading(say('member.form.privacy.title')); b.para(say('member.form.privacy')); b.y += 4;
  b.heading(say('member.pay.title')); b.para(say('member.pay.intro')); b.y += 5; account(b, 'Mitgliedschaft', person || say('member.pay.name')); b.para(`${say('member.pay.fee')}: ${say('member.pay.amount')}`);
  b.heading('Unterschrift'); b.para(say('camp.form.correct')); b.y += 8;
  b.field('Ort, Datum', '', L, half * .72, 66); b.field('Unterschrift (bei Minderjährigen: erziehungsberechtigte Person)', '', L + half * .72 + GAP, full - half * .72 - GAP, 66); b.y += 74; b.para(say('member.form.back'));
  return finish([a, b], 'Fudoshin_Anmeldung', person);
}

export async function camp(d) {
  const filled = !!d, { logo, person: child, note } = await start(d); d = d || {};
  const a = sheet(logo, 1, 2, note);
  a.text('Anmeldung', L, 66, `40px ${HEAD}`); a.text('Karate-Sommercamp 2027', L, 95, `27px ${HEAD}`, RED); a.y = 112;
  { let x = L; for (const [k, w] of [['dates', 96], ['times', 100], ['ages', 72], ['location', 164], ['cost', 0]]) { const width = w || R - x; a.field(say(`camp.table.${k}.label`), '', x, width, 32); a.text(say(`camp.table.${k}.value`).replace(' Komplettpreis', ''), x + 8, a.y + 25, `9.5px ${BODY}`); x += width; } a.y += 34; }
  a.heading(say('camp.form.div1'));
  a.field('Vor- und Nachname', child, L, half, 38); a.field(say('camp.form.dob.label'), day(d.geburtsdatum), right, half, 38); a.y += 44;
  a.field(say('camp.form.address.label'), d.wohnadresse, L, full, 38); a.y += 38;
  a.heading(say('camp.form.parent'));
  a.field(say('camp.form.parentname.label'), d['eltern-name'], L, half, 38); a.field(say('camp.form.phone.label'), d.telefon, right, half, 38); a.y += 44;
  a.field(say('camp.form.email.label'), d.email, L, half, 38); a.field(say('camp.form.address2.label'), d['eltern-adresse'], right, half, 38); a.y += 44;
  a.field(say('camp.form.emergency.label') + ' (Name und Telefon)', d.notfallkontakt, L, full, 38); a.y += 38;
  a.heading(say('camp.form.div2'));
  a.field(say('camp.form.food.label'), '', L, full, 38); { let x = L + 8; for (const f of translations.de['camp.form.food'].slice(1)) x = a.choice(f + (f === 'Sonstiges' ? ':' : ''), d.ernaehrung === f, x, a.y + 20); x -= 8; if (d['ernaehrung-sonstiges']) { const y = a.y; a.y += 1; fit(a, d['ernaehrung-sonstiges'], x, R - x - 4, y + 28.6); a.y = y; } else a.rule(x, a.y + 30, R - x - 8, .5); } a.y += 44;
  a.field(say('camp.form.allergy.label'), '', L, full, 62); { let x = L + 8; for (const f of ['Nein', 'Ja']) x = a.choice(f === 'Ja' ? 'Ja, welche?' : f, d.allergien === f, x, a.y + 20); if (d['allergien-welche']) fit(a, d['allergien-welche'], L + 8, full - 16, a.y + 51); else a.rule(L + 8, a.y + 54, full - 16, .5); } a.y += 68;
  a.field(say('camp.form.health.label'), d.gesundheit, L, full, 58); a.y += 66;
  a.agree(say('camp.form.healthok'), d['einwilligung-gesundheitsdaten'], 8);
  a.y -= 6; a.heading(say('camp.pay.title')); a.para(say('camp.pay.intro'), 8.5); a.y += 5;
  account(a, 'Sommercamp 2027', child || say('camp.pay.child'));
  a.para(say('camp.pay.binding') + ' ' + say('camp.pay.early'), 8.5);

  const b = sheet(logo, 2, 2, note);
  b.text('Einverständnis', L, 66, `40px ${HEAD}`); b.text('Karate-Sommercamp 2027', L, 95, `27px ${HEAD}`, RED); b.y = 112;
  b.field('Name des Kindes', child, L, full); b.y += 44;
  b.heading('Teilnahme'); b.agree(say('camp.form.join'), d.teilnahme);
  b.para('Der Komplettpreis von 325 € beinhaltet Betreuung, Programm, Ausflüge, warmes Mittagessen, gesunde Jausen, Snacks und Obst. Die Teilnehmerzahl ist begrenzt.'); b.y += 5;
  b.agree(say('camp.form.terms'), d.bedingungen);
  b.heading(say('camp.form.pickup.title')); b.field(say('camp.form.pickup.label'), d.abholberechtigt, L, full); b.y += 51;
  b.para('Die Abholzeiten werden am ersten Tag mit den Erziehungsberechtigten vereinbart. Trinkflasche, Sonnenschutz und Kopfbedeckung sind mitzubringen. Handys und Mobilgeräte dürfen während der Betreuungszeit nicht benutzt werden.');
  photos(b, d, filled, 'camp.form.photo.doc');
  b.heading(say('camp.form.emergency.title')); b.para(say('camp.form.emergency.text')); b.y += 4; b.para(say('camp.form.privacy'), 7.5); b.y += 10;
  b.field(say('camp.form.notes.label'), d.anmerkungen, L, full, 50); b.y += 50;
  b.heading('Unterschrift'); b.agree(say('camp.form.correct'), d.richtigkeit); b.y += 3;
  b.field('Ort, Datum', '', L, half * .72, 66); b.field('Unterschrift der erziehungsberechtigten Person', '', L + half * .72 + GAP, full - half * .72 - GAP, 66); b.y += 66;
  b.y += 7; b.para(say('camp.form.back'));
  return finish([a, b], 'Sommercamp-2027_Anmeldung', child);
}

// one line of an answer beside or below a choice, smaller when long
function fit(p, s, x, width, y, size = 11) { const g = p.c.getContext('2d'); do { g.font = `${size}px ${BODY}`; } while (g.measureText(s).width > width && (size -= .5) > 4); p.text(s, x, y, `${size}px ${BODY}`); }

// the smallest possible PDF: each page is one picture
function pdf(pages) {
  const enc = new TextEncoder(), out = [], at = []; let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); len += b.length; };
  const obj = (n, ...body) => { at[n] = len; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(Uint8Array.of(37, 226, 227, 207, 211, 10)); obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  pages.forEach((p, i) => {
    const n = 3 + i * 3, draw = `q ${W} 0 0 ${H} 0 0 cm /P${i + 1} Do Q`;   // a name of its own per page: some mail previews mix them up
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /P${i + 1} ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`, p.bytes, '\nendstream');
  });
  const start = len; put(`xref\n0 ${at.length}\n0000000000 65535 f \n` + at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${at.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(out, { type: 'application/pdf' });
}
