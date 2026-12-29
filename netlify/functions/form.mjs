// Sends the three forms (contact, membership, camp) to the club, through the club's own mail server.
// The site says "received" only once that server has taken the email. Nothing is stored here, and nothing personal is logged.
// Set in Netlify, never in this file: MAIL_HOST (host14.ssl-net.net), MAIL_USER, MAIL_PASS. Optional: MAIL_PORT (465), MAIL_TO (office@fudoshin.at; several with commas between them)
import nodemailer from 'nodemailer';

const SUBJECTS = {
  kontakt: 'Kontaktformular',
  mitglied: 'Mitgliedsanmeldung',
  sommercamp: 'Sommercamp-Anmeldung',
};
const MAX = 5 * 1024 * 1024;

const answer = (status, success, message) => Response.json({ success, message }, { status, headers: { 'Cache-Control': 'no-store' } });
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const label = k => k.charAt(0).toUpperCase() + k.slice(1);
const line = s => s.replace(/\s+/g, ' ').trim();

export default async req => {
  if (req.method !== 'POST') return answer(405, false, 'POST only');
  // Only our own pages may send
  const origin = req.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== new URL(req.url).host) return answer(403, false, 'Wrong origin');
  if (Number(req.headers.get('content-length')) > MAX) return answer(413, false, 'Too large');

  let data;
  try { data = await req.formData(); } catch { return answer(400, false, 'Unreadable form'); }
  const kind = data.get('_form');
  if (!Object.hasOwn(SUBJECTS, kind)) return answer(400, false, 'Unknown form');
  // Hidden field that only robots fill in. Says so, in case a browser filled it in for a real person
  if (data.get('_honey')) return answer(400, false, 'Rejected');

  const rows = [...data].filter(([k, v]) => !k.startsWith('_') && typeof v === 'string' && v.trim());
  const email = line(String(data.get('email') ?? ''));
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return answer(400, false, 'Email address missing');

  const attachments = [], file = data.get('attachment');
  if (file && typeof file !== 'string') {
    const content = Buffer.from(await file.arrayBuffer());
    if (content.subarray(0, 5).toString() !== '%PDF-') return answer(400, false, 'PDF only');
    attachments.push({ filename: line(file.name) || 'Anmeldung.pdf', content, contentType: 'application/pdf' });
  }

  const { MAIL_HOST: host, MAIL_USER: user, MAIL_PASS: pass, MAIL_PORT: port = '465', MAIL_TO: to = 'office@fudoshin.at' } = process.env;
  if (!host || !user || !pass) { console.error('Mail settings missing in Netlify'); return answer(500, false, 'Not set up'); }

  const who = line([data.get('name') ?? data.get('vorname'), data.get('nachname')].filter(v => typeof v === 'string').join(' '));
  try {
    const post = nodemailer.createTransport({
      host, port: Number(port), secure: port !== '587', requireTLS: true, auth: { user, pass },
      connectionTimeout: 7000, greetingTimeout: 7000, socketTimeout: 9000,
    });
    const sent = await post.sendMail({
      from: { name: 'Website Fudoshin Karate', address: user }, to, replyTo: email,
      subject: `Fudoshin Karate — ${SUBJECTS[kind]}${who ? `: ${who}` : ''}`,
      text: rows.map(([k, v]) => `${label(k)}: ${v}`).join('\n'),
      html: `<table cellpadding="8" style="border-collapse:collapse;font:15px/1.4 Arial,sans-serif">${rows.map(([k, v]) => `<tr style="border-bottom:1px solid #ddd"><td valign="top"><b>${esc(label(k))}</b></td><td valign="top">${esc(v).replace(/\r?\n/g, '<br>')}</td></tr>`).join('')}</table>`,
      attachments,
    });
    if (sent.rejected.length) console.error('Addresses refused:', sent.rejected.length);   // the others got it
  } catch (e) {
    console.error('Mail not sent:', e.code, e.responseCode);   // no message text: it can hold addresses
    return answer(502, false, 'Mail not sent');
  }
  return answer(200, true, 'Sent');
};

export const config = { path: '/api/form', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
