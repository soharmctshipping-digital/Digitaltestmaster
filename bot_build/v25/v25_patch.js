// Form v25 (13 Dec 2026), applied to the v24d form built by "Form definition":
// every 'Not sure' option reads 'Not sure / Other'; transit enters at Sohar Port or 'Not sure / Other' (with an optional
// typed port or border); road customs has one 'Not sure / Other' choice with an optional typed place.
// The full v25 source is bot_build/v25/v25_form_definition.js in the repo; this step gives the same form.
const inp = $input.first().json;
const flow = JSON.parse(inp.flow_json);
const NS = 'Not sure / Other';
const walk = (ch, fn) => { for (const c of ch) { fn(c, ch); if (c.type === 'If') walk(c.then, fn); } };
for (const sc of flow.screens) {
  walk(sc.layout.children, c => {
    if (Array.isArray(c['data-source'])) for (const o of c['data-source']) { if (o.title === 'Not sure') o.title = NS; if (o.id === 'Not sure') o.id = NS; }
    if (c.name === 'point_road_customs') { c['data-source'] = c['data-source'].filter(o => o.id !== 'not_sure'); const o = c['data-source'].find(x => x.id === 'other'); if (o) o.title = NS; }
    if (c.name === 'point_other_road_customs') { c.required = false; c['helper-text'] = 'Leave blank if not sure'; }
    if (c.name === 'entry_transit') c['data-source'] = [{ id: 'sohar', title: 'Sohar Port' }, { id: 'other', title: NS }];
  });
  if (sc.id === 'TRANSIT_A') {
    const ch = sc.layout.children;
    const i = ch.findIndex(c => c.name === 'equip_transit');
    if (i < 0) throw new Error('v25 patch: transit page not as expected');
    ch.splice(i + 1, 0, { type: 'If', condition: '${form.entry_transit} == \'other\'', then: [{ type: 'TextInput', name: 'entry_other_transit', label: 'Which port/border?', 'input-type': 'text', required: false, 'helper-text': 'Leave blank if not sure' }] });
    const send = ch[ch.length - 1]['on-click-action'].payload;
    send.entry_other_transit = '${form.entry_other_transit}';
  }
}
if (/"Not sure"/.test(JSON.stringify(flow))) throw new Error('v25 patch: a "Not sure" option is left');
return [{ json: { name: 'SST service form v25 not sure or other', categories: inp.categories, flow_json: JSON.stringify(flow) } }];
