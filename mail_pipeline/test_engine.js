const assert = require('assert');
const E = require('./engine.js');
const spec = require('./service_fields.js').objects.map(o => Object.assign({}, o, { order: String(o.order) }));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const wrap = (title, rows) => '<html><head><style>td{}</style></head><body><div class="thank-msg" style="text-align:center"><h1 style="x">' + title +
  '</h1></div><p>You have received a contact request.</p><table cellspacing="0" width="100%"><thead>' +
  rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') +
  '</thead></table><p style="text-align:center"><a href="https://www.soharshipping.com/admin" style="border:none; color:#27a4da">View Details</a></p></body></html>';
const g = (value, words) => ({ value, status: 'given', exact_words: words || String(value) });

t('contact request parses, source page is split off', () => {
  const p = E.parseWebsiteEmail('Sohar Shipping contact us', wrap('Sohar shipping contact request',
    [['Name', 'Test Person'], ['Email', 'person@example.com'], ['Phone', '0508734747'], ['Service', 'Warehousing'],
     ['message', 'Need storage &amp; clearance for 3 pallets |https://www.soharshipping.com/service/warehousing']]));
  assert.deepStrictEqual([p.kind, p.ok, p.name, p.email, p.phone, p.service], ['contact', true, 'Test Person', 'person@example.com', '0508734747', 'Warehousing']);
  assert.strictEqual(p.message, 'Need storage & clearance for 3 pallets');
  assert.strictEqual(p.source_page, 'https://www.soharshipping.com/service/warehousing');
  assert.strictEqual(p.view_details, 'https://www.soharshipping.com/admin');
});
t('contact request without a Service row still parses', () => {
  const p = E.parseWebsiteEmail('Sohar Shipping contact us', wrap('Sohar shipping contact request', [['Name', 'A B'], ['Email', 'a@b.co'], ['Phone', '1'], ['message', 'hello']]));
  assert.strictEqual(p.ok, true); assert.strictEqual(p.service, '');
});
t('job application is recognised; a broken layout is reported, not guessed', () => {
  assert.strictEqual(E.parseWebsiteEmail('Sohar Shipping job application', wrap('Sohar shipping job application', [['Name', 'A'], ['Email', 'a@b.co'], ['Phone', '1'], ['message', 'x']])).kind, 'job');
  const bad = E.parseWebsiteEmail('Sohar Shipping contact us', '<p>Name: A</p>');
  assert.strictEqual(bad.ok, false); assert.ok(bad.problems.length >= 2);
  assert.strictEqual(E.parseWebsiteEmail('Weekly newsletter', '<p>hi</p>').kind, 'other');
});
t('the real layout (form inside outer layout tables) parses completely', () => {
  const outer = '<html><body><table role="presentation" border="0" cellpadding="0" width="100%"><tr><td align="center" style="padding:20px">' +
    '<table role="presentation" width="600"><tr><td style="color:#333"><div><h1 style="x">Sohar shipping contact request</h1></div>' +
    '<table cellspacing="0" style="color:#333"><thead><tr><td>Name</td><td>Test Person</td></tr><tr><td>Email</td><td>tester@example.com</td></tr>' +
    '<tr><td>Phone</td><td>+96890000000</td></tr><tr><td>Service</td><td>Ocean Freight Service</td></tr><tr><td>message</td><td>One 40 ft reefer</td></tr></thead></table>' +
    '<p style="text-align:center"><a href="https://www.soharshipping.com/admin">View Details</a></p></td></tr></table></td></tr></table></body></html>';
  const p = E.parseWebsiteEmail('', outer);
  assert.deepStrictEqual([p.kind, p.ok, p.name, p.email, p.phone, p.service, p.message], ['contact', true, 'Test Person', 'tester@example.com', '+96890000000', 'Ocean Freight Service', 'One 40 ft reefer']);
});
t('a message starting with = is kept as text', () => {
  const p = E.parseWebsiteEmail('Sohar Shipping contact us', wrap('Sohar shipping contact request', [['Name', '=cmd'], ['Email', 'a@b.co'], ['Phone', '+96890000000'], ['message', '=HYPERLINK("http://x","y")']]));
  assert.strictEqual(p.message, '=HYPERLINK("http://x","y")'); assert.strictEqual(p.phone, '+96890000000');
});
t('automatic replies, bounces, receipts and internal mail are not customer replies', () => {
  assert.strictEqual(E.classifyInbound({ from: 'a@b.co', subject: 'Automatic reply: Your Sohar Shipping enquiry [SST-E-00001]' }), 'auto_reply');
  assert.strictEqual(E.classifyInbound({ from: 'a@b.co', subject: 'Re: x', headers: { 'auto-submitted': 'auto-replied' } }), 'auto_reply');
  assert.strictEqual(E.classifyInbound({ from: 'postmaster@outlook.com', subject: 'Undeliverable: Your Sohar Shipping enquiry' }), 'bounce');
  assert.strictEqual(E.classifyInbound({ from: 'MicrosoftExchange329e71ec88ae4615bbc36ab6ce41109e@soharshipping.com', subject: 'Undeliverable: x' }), 'bounce');
  assert.strictEqual(E.classifyInbound({ from: 'a@b.co', subject: 'Read: Your Sohar Shipping enquiry' }), 'read_receipt');
  assert.strictEqual(E.classifyInbound({ from: 'j.someone@soharshipping.com', subject: 'Re: x' }), 'internal');
  assert.strictEqual(E.classifyInbound({ from: 'a@b.co', subject: 'Re: Your Sohar Shipping enquiry [SST-E-00001]', headers: { 'auto-submitted': 'no' } }), 'person');
});
t('conditions: applies, does not apply, cannot tell yet', () => {
  assert.strictEqual(E.evalCondition('direction=import & terms=exw', 'sea', { 'sea.direction': g('import'), 'sea.terms': g('exw') }), true);
  assert.strictEqual(E.evalCondition('direction=import & terms=exw', 'sea', { 'sea.direction': g('export') }), false);
  assert.strictEqual(E.evalCondition('direction=import & terms=exw', 'sea', { 'sea.direction': g('import') }), null);
  assert.strictEqual(E.evalCondition('shipment_type=fcl|lcl|break_bulk', 'sea', { 'sea.shipment_type': g('roro') }), false);
  assert.strictEqual(E.evalCondition('', 'sea', {}), true);
});
const fullLcl = {
  'customer.name': g('A'), 'customer.email': g('a@b.co'),
  'sea.direction': g('import'), 'sea.region': g('east_asia'), 'sea.port': g('Shanghai'), 'sea.arriving_at': g('sohar'),
  'sea.shipment_type': g('lcl'), 'sea.cargo': g('herbal cosmetics'), 'sea.package_count': g('12 cartons'),
  'sea.package_size': { status: 'not_sure', value: 'not sure' }, 'sea.total_weight': g('450 kg'), 'sea.total_volume': g('2.4'),
  'sea.stackable': g('yes'), 'sea.terms': g('fob'), 'sea.customs_by_us': g('yes'), 'sea.delivery': g('no'),
  'sea.dangerous_goods': g('no'), 'sea.ready_date': g('15 January 2027'),
};
t('complete LCL import: nothing missing; optional and conditional fields do not block', () => {
  const r = E.assess(spec, ['sea'], fullLcl);
  assert.strictEqual(r.missing_count, 0, JSON.stringify(r.missing.map(m => m.field_id)));
  assert.strictEqual(r.complete, true); assert.strictEqual(r.required_count, r.answered_count);
  assert.ok(r.extras.some(x => x.field_id === 'customer.enquiry_for'));           // asked, not blocking
  assert.ok(!r.fields.find(f => f.field_id === 'sea.supplier_name').applies.includes('yes')); // FOB: no supplier
});
t('gaps: only missing required fields are asked; a weight without a unit is asked again', () => {
  const a = Object.assign({}, fullLcl, { 'sea.total_weight': g('450'), 'sea.delivery': g('yes') }); delete a['sea.ready_date'];
  const r = E.assess(spec, ['sea'], a);
  assert.deepStrictEqual(r.missing.map(m => m.field_id).sort(), ['sea.delivery_address', 'sea.ready_date', 'sea.total_weight']);
  assert.strictEqual(r.complete, false);
  assert.ok(/unit/.test(r.missing.find(m => m.field_id === 'sea.total_weight').note));
});
t('"not sure" counts only where it is accepted', () => {
  const a = Object.assign({}, fullLcl, { 'sea.total_weight': { status: 'not_sure', value: 'not sure' } });
  assert.deepStrictEqual(E.assess(spec, ['sea'], a).missing.map(m => m.field_id), ['sea.total_weight']);
});
t('a missing deciding answer lists its follow-ups and does not count them yet', () => {
  const a = Object.assign({}, fullLcl); ['sea.direction', 'sea.arriving_at', 'sea.terms', 'sea.customs_by_us', 'sea.delivery'].forEach(k => delete a[k]);
  const r = E.assess(spec, ['sea'], a);
  assert.deepStrictEqual(r.missing.map(m => m.field_id), ['sea.direction']);
  assert.ok(r.missing[0].follow_ups.some(f => f.field_id === 'sea.customs_by_us'));
});
t('two services: shared questions are asked once and one answer serves both', () => {
  const r = E.assess(spec, ['warehouse', 'customs'], { 'customer.name': g('A'), 'customer.email': g('a@b.co'), 'customs.cargo': g('herbal cosmetics') });
  const ids = r.missing.map(m => m.field_id);
  assert.strictEqual(ids.filter(i => /\.dangerous_goods$/.test(i)).length, 1);
  assert.ok(!ids.some(i => /\.cargo$/.test(i)));
  assert.strictEqual(r.fields.find(f => f.field_id === 'warehouse.cargo').status, 'given');
});
t('documents are requested where they apply and never block', () => {
  const r = E.assess(spec, ['land'], {}); assert.ok(r.documents.some(d => d.field_id === 'land.doc_invoice_packing_list'));
  assert.ok(!E.assess(spec, ['sea'], fullLcl).documents.length);
  const bb = E.assess(spec, ['sea'], Object.assign({}, fullLcl, { 'sea.shipment_type': g('break_bulk'), 'sea.bulk_kind': g('pieces') }));
  assert.ok(bb.documents.some(d => d.field_id === 'sea.doc_packing_list'));
});
const mail = (o) => Object.assign({ to: ['a@b.co'], subject: 'Your Sohar Shipping enquiry [SST-E-00042]', body: '<p>Dear A,</p><p>Thank you for contacting Sohar Shipping.</p>' }, o);
const exp = { email: 'A@b.co', reference: 'SST-E-00042', allowedLinks: [] };
t('outgoing check passes a clean email and one asking for cargo value', () => {
  assert.strictEqual(E.checkOutgoing(mail({}), exp).ok, true);
  assert.strictEqual(E.checkOutgoing(mail({ body: '<p>1. Cargo value (USD)</p><p>2. Container size (20 ft, 40 ft or both)</p>' }), exp).ok, true);
});
t('outgoing check blocks wrong or extra recipients, prices, links and a missing reference', () => {
  assert.strictEqual(E.checkOutgoing(mail({ to: ['x@y.co'] }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ to: ['a@b.co', 'x@y.co'] }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ cc: ['x@y.co'] }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ body: 'The rate is USD 450 per container' }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ body: 'It will cost 120 OMR' }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ body: 'السعر 120 ريال' }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ body: 'See http://evil.example/list' }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ body: '<a href="https://x.example">here</a>' }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ subject: 'Your Sohar Shipping enquiry' }), exp).ok, false);
  assert.strictEqual(E.checkOutgoing(mail({ to: ['digital@soharshipping.com'] }), { email: 'digital@soharshipping.com', reference: 'SST-E-00042' }).ok, false);
});
t('references', () => {
  assert.strictEqual(E.nextReference('SST-E', []), 'SST-E-00001');
  assert.strictEqual(E.nextReference('SST-E', ['SST-E-00009', 'SST-E-00041', 'reference', 'SST-J-00100']), 'SST-E-00042');
  assert.strictEqual(E.referenceInSubject('RE: Your Sohar Shipping enquiry [SST-E-00042]'), 'SST-E-00042');
  assert.strictEqual(E.referenceInSubject('RE: hello'), '');
});
console.log(n + ' tests passed');
