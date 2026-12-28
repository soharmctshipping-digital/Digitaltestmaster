// Decision code for the SST MAIL workflows. Claude reads and writes; this code decides.
// Pure functions with no n8n, network or file access, so they can be tested offline
// (node test_engine.js) and pasted unchanged into n8n Code nodes (see build_nodes.js).

// ---------- text helpers ----------
function decodeEntities(s) {
  return String(s)
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)));
}
function htmlToText(html) {
  return decodeEntities(String(html || '')
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, ' '))
    .replace(/[\u200b\u200c\u200d\ufeff]/g, '').replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

// ---------- 1. website email parser (fixed layout, no AI) ----------
// Layout checked on real emails, 28 Dec 2026: a table of <tr><td>Label</td><td>Value</td></tr>
// rows with labels Name, Email, Phone, Service (may be absent), message; then a "View Details" link.
function parseWebsiteEmail(subject, html) {
  const out = { kind: 'other', ok: false, name: '', email: '', phone: '', service: '', message: '',
    source_page: '', view_details: '', problems: [] };
  const subj = String(subject || '');
  const heading = (String(html || '').match(/<h1[^>]*>([\s\S]*?)<\/h1>\s*<\/div>/i) || [])[1] || '';
  const marker = subj + ' ' + htmlToText(heading);
  if (/job application/i.test(marker)) out.kind = 'job';
  else if (/contact (us|request)/i.test(marker)) out.kind = 'contact';
  else { out.problems.push('not a website email'); return out; }
  // the label cell is plain text ([^<]*): the form sits inside outer layout tables, and a looser
  // pattern starts at an outer <tr><td> and swallows the Name row (seen on real emails, 28 Dec 2026)
  const rowRe = /<tr[^>]*>\s*<td[^>]*>([^<]*)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi;
  let m; const seen = {};
  while ((m = rowRe.exec(String(html || '')))) {
    const label = htmlToText(m[1]).toLowerCase().replace(/[^a-z]/g, '');
    const value = htmlToText(m[2]);
    if (['name', 'email', 'phone', 'service', 'message'].includes(label) && !(label in seen)) seen[label] = value;
  }
  out.name = seen.name || ''; out.email = (seen.email || '').trim(); out.phone = seen.phone || '';
  out.service = seen.service || ''; out.message = seen.message || '';
  const page = out.message.match(/\s*\|\s*(https?:\/\/(?:www\.)?soharshipping\.com\/\S*)\s*$/i);
  if (page) { out.source_page = page[1]; out.message = out.message.slice(0, page.index).trim(); }
  const link = String(html || '').match(/<a[^>]+href="([^"]+)"[^>]*>\s*View Details\s*<\/a>/i);
  out.view_details = link ? decodeEntities(link[1]) : '';
  if (!('name' in seen)) out.problems.push('Name row not found');
  if (!('email' in seen)) out.problems.push('Email row not found');
  else if (!EMAIL_RE.test(out.email)) out.problems.push('Email value is not an address');
  if (!('message' in seen)) out.problems.push('message row not found');
  out.ok = out.problems.length === 0;
  return out;
}

// ---------- 2. messages that are never a customer reply ----------
function classifyInbound(msg) {
  // msg: { from, subject, bodyText, headers: {name: value} (lower-case names), ownDomain }
  const from = String(msg.from || '').toLowerCase();
  const subject = String(msg.subject || '');
  const h = msg.headers || {};
  const own = String(msg.ownDomain || 'soharshipping.com').toLowerCase();
  if (/^(mailer-daemon|postmaster|microsoftexchange[0-9a-f]*)@/i.test(from) ||
      /^(undeliverable|delivery status notification|mail delivery (failed|subsystem)|returned mail|delivery has failed|failure notice)/i.test(subject) ||
      /multipart\/report/i.test(h['content-type'] || '') && /delivery-status/i.test(h['content-type'] || '')) return 'bounce';
  if (/^(read|not read|gelesen|lu ?):/i.test(subject) || /disposition-notification/i.test(h['content-type'] || '')) return 'read_receipt';
  const auto = String(h['auto-submitted'] || '').toLowerCase();
  if ((auto && auto !== 'no') || /\b(oof|autoreply|all)\b/i.test(h['x-auto-response-suppress'] || '') && /auto/i.test(subject) ||
      h['x-autoreply'] || h['x-autorespond'] ||
      /^(automatic reply|auto(matic)?[- ]?(reply|response)|out of (the )?office|autoreply|réponse automatique|الرد التلقائي|رد تلقائي)/i.test(subject)) return 'auto_reply';
  if (from.endsWith('@' + own)) return 'internal';
  return 'person';
}

// ---------- 3. Service_Fields: conditions, completeness ----------
function parseChoices(str) {
  return String(str || '').split(';').map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.indexOf(':'); return i < 0 ? { code: x, label: x } : { code: x.slice(0, i).trim(), label: x.slice(i + 1).trim() };
  });
}
function parseCondition(str) {
  return String(str || '').split('&').map(x => x.trim()).filter(Boolean).map(part => {
    const neg = part.includes('!='); const [field, vals] = part.split(neg ? '!=' : '=');
    return { field: field.trim(), neg, values: String(vals || '').split('|').map(v => v.trim()) };
  });
}
// true = applies, false = does not apply, null = cannot tell yet (a deciding answer is missing)
function evalCondition(str, service, answers) {
  let unknown = false;
  for (const c of parseCondition(str)) {
    const a = answers[service + '.' + c.field];
    const codes = a && a.status === 'given' ? String(a.value).split(',').map(v => v.trim()) : null;
    if (!codes) { if (a && a.status === 'not_sure' && !c.neg) return false; unknown = true; continue; }
    const hit = codes.some(v => c.values.includes(v));
    if (c.neg ? hit : !hit) return false;
  }
  return unknown ? null : true;
}
const UNIT_RE = { weight: /\d\s*(kgs?|kilograms?|kilos?|tonnes?|tons?|mt|t|lbs?|كجم|كيلو|طن)\b/i, size: /\d\s*(cm|mm|m|metres?|meters?|ft|feet|inch(es)?|in|سم|متر)\b|["']/i };

// spec: rows of Service_Fields as objects. services: ['sea','customs']. answers: {field_id: {value,status,exact_words,source}}
function assess(spec, services, answersIn) {
  const answers = {}; for (const k of Object.keys(answersIn || {})) answers[k] = Object.assign({}, answersIn[k]);
  const wanted = ['customer'].concat(services.filter(s => s !== 'customer'));
  const rows = spec.filter(r => wanted.includes(r.service));
  // a shared question answered under one service answers it under the others
  const byShared = {};
  for (const r of rows) if (r.shared_key && r.service !== 'customer') (byShared[r.shared_key] = byShared[r.shared_key] || []).push(r);
  for (const key of Object.keys(byShared)) {
    const src = byShared[key].map(r => answers[r.field_id]).find(a => a && (a.status === 'given' || a.status === 'not_sure'));
    if (!src) continue;
    for (const r of byShared[key]) {
      const cur = answers[r.field_id];
      if (cur && cur.status !== 'missing') continue;
      const allowed = parseChoices(r.choices).map(c => c.code);
      if (src.status === 'given' && allowed.length && !String(src.value).split(',').every(v => allowed.includes(v.trim()))) continue;
      answers[r.field_id] = Object.assign({}, src, { shared_from: key });
    }
  }
  const fields = []; const missing = []; const documents = []; const extras = []; const pending = [];
  let required = 0, answered = 0; const askedShared = {};
  for (const r of rows) {
    const applies = evalCondition(r.condition, r.service, answers);
    const a = answers[r.field_id] || { status: 'missing', value: '' };
    let status = a.status || 'missing'; let note = '';
    if (status === 'not_sure' && r.not_sure_allowed !== 'Y') { status = 'missing'; note = 'not sure is not accepted here'; }
    if (status === 'given' && r.unit && !UNIT_RE[r.unit].test(String(a.value))) { status = 'missing'; note = 'unit needed (' + (r.unit === 'weight' ? 'kg or tonnes' : 'cm or m') + ')'; }
    fields.push({ service: r.service, field_id: r.field_id, label: r.label, applies: applies === true ? 'yes' : applies === false ? 'no' : 'depends',
      required: r.required, value: status === 'missing' && !note ? '' : (a.value || ''), unit: r.unit || '', status: applies === false ? 'not_applicable' : status,
      exact_words: a.exact_words || '', source_message: a.source || '', note });
    if (applies === null) { if (r.required === 'R' || r.required === 'D') pending.push(r); continue; }
    if (applies === false) continue;
    if (r.required === 'D') { documents.push({ field_id: r.field_id, service: r.service, label: r.label }); continue; }
    const done = status === 'given' || status === 'not_sure';
    if (r.required === 'R') { required++; if (done) { answered++; continue; } }
    if (done || r.ask !== 'Y') continue;
    const item = { field_id: r.field_id, service: r.service, service_name: r.service_name, label: r.label, choices: r.choices,
      not_sure_allowed: r.not_sure_allowed, unit: r.unit || '', note, required: r.required };
    if (r.shared_key && r.service !== 'customer') { if (askedShared[r.shared_key]) { askedShared[r.shared_key].also.push(r.field_id); continue; } askedShared[r.shared_key] = item; item.also = []; }
    (r.required === 'R' ? missing : extras).push(item);
  }
  // follow-ups: required questions that depend on a missing deciding answer, listed under it
  for (const item of missing) {
    const short = item.field_id.split('.')[1];
    item.follow_ups = pending.filter(p => p.service === item.service && parseCondition(p.condition).some(c => c.field === short))
      .map(p => ({ field_id: p.field_id, label: p.label, condition: p.condition, choices: p.choices }));
  }
  const missingCount = required - answered;
  return { fields, required_count: required, answered_count: answered, missing_count: missingCount, complete: missingCount === 0,
    missing, extras, documents };
}

// ---------- 4. last check before any customer email is sent ----------
const PRICE_RE = /(?:\b(?:OMR|RO|USD|US\$|AED|SAR|EUR|GBP|INR|QAR|KWD|BHD)\b\.?\s*\d|\d[\d,.]*\s*(?:\b(?:OMR|RO|USD|AED|SAR|EUR|GBP|INR|QAR|KWD|BHD|rials?|riyals?|dollars?|dirhams?|euros?)\b|ريال|درهم|دولار)|[$€£]\s*\d|\d\s*[$€£]|ر\.ع\.?\s*\d|\d\s*ر\.ع)/i;
const LINK_RE = /(?:https?:\/\/|www\.)[^\s<>")]+/gi;
function checkOutgoing(mail, expected) {
  // mail: { to: [addresses], cc: [], bcc: [], subject, body }  expected: { email, reference, allowedLinks: [] }
  const reasons = [];
  const to = (mail.to || []).map(x => String(x).trim().toLowerCase()).filter(Boolean);
  if (to.length !== 1) reasons.push('must have exactly one recipient, has ' + to.length);
  if ((mail.cc || []).length || (mail.bcc || []).length) reasons.push('must not have Cc or Bcc');
  const want = String(expected.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(want)) reasons.push('stored customer address is not valid');
  else if (to[0] !== want) reasons.push('recipient does not match the stored customer address');
  if (/@soharshipping\.com$/i.test(to[0] || '')) reasons.push('recipient is an internal address');
  if (!String(mail.subject || '').includes('[' + expected.reference + ']')) reasons.push('subject does not carry the reference');
  const text = String(mail.subject || '') + '\n' + htmlToText(mail.body || '');
  if (PRICE_RE.test(text)) reasons.push('contains what looks like a price');
  const allowed = (expected.allowedLinks || []).map(x => x.toLowerCase());
  const links = (String(mail.body || '').match(LINK_RE) || []).concat(
    (String(mail.body || '').match(/href\s*=\s*["']?([^"'\s>]+)/gi) || []).map(x => x.replace(/^href\s*=\s*["']?/i, '')));
  for (const l of links) if (!/^mailto:/i.test(l) && !allowed.some(a => l.toLowerCase().replace(/[.,;]+$/, '') === a)) { reasons.push('contains an unexpected link'); break; }
  if (!String(mail.body || '').trim()) reasons.push('empty body');
  return { ok: reasons.length === 0, reasons };
}

// ---------- 5. references ----------
function nextReference(prefix, existing) {
  let max = 0; for (const r of existing || []) { const m = String(r).match(new RegExp('^' + prefix + '-(\\d+)$')); if (m) max = Math.max(max, Number(m[1])); }
  return prefix + '-' + String(max + 1).padStart(5, '0');
}
function referenceInSubject(subject) { const m = String(subject || '').match(/\[(SST-E-\d{5})\]/i); return m ? m[1].toUpperCase() : ''; }

if (typeof module !== 'undefined') module.exports = { decodeEntities, htmlToText, parseWebsiteEmail, classifyInbound, parseChoices,
  parseCondition, evalCondition, assess, checkOutgoing, nextReference, referenceInSubject, PRICE_RE };
