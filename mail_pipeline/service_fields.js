// Service_Fields: the question list from "Enquiry details required by service.pdf" (28 Dec 2026)
// as data. One row per question. Loaded into the Service_Fields tab of the sheet; the workflows
// read the tab, so questions can be changed there without editing a workflow.
//
// required : R = required, O = optional, D = document to request (never blocks completion)
// condition: when the question applies. "a=x|y" (field a is x or y), "a!=x", joined with " & ".
//            Field names are relative to the same service. Empty = always.
// choices  : "code: Label; code: Label". Empty = typed answer.
// not_sure : Y when "not sure" counts as an answer.
// ask      : Y when the customer email asks for it if missing (all R, plus a few O).
// shared   : questions with the same key are asked once when an enquiry has several services.
// unit     : size (cm or m), weight (kg or tonnes) — the answer must carry a unit.
const YN = 'yes: Yes; no: No';
const YNN = 'yes: Yes; no: No; not_sure: Not sure / Other';
const DG = 'no: No; yes: Yes; not_sure: Not sure / Other';
const S = (service, name) => (id, label, required, o = {}) => ({
  service, service_name: name, field_id: service + '.' + id, label, required,
  condition: o.c || '', choices: o.ch || '', not_sure: o.ns ? 'Y' : (/not_sure:/.test(o.ch || '') ? 'Y' : 'N'),
  ask: o.ask || (required === 'R' || required === 'D' ? 'Y' : 'N'), shared: o.sh || '', unit: o.u || '',
});
const importBlock = (f, terms) => [
  f('terms', 'Shipping terms', 'R', { c: 'direction=import', ch: terms }),
  f('supplier_name', 'Supplier name', 'R', { c: 'direction=import & terms=exw', sh: 'supplier_name' }),
  f('supplier_address', 'Supplier address (street, city and country where we collect)', 'R', { c: 'direction=import & terms=exw', sh: 'supplier_address' }),
  f('supplier_contact', 'Supplier phone or email', 'O', { c: 'direction=import & terms=exw', sh: 'supplier_contact' }),
  f('customs_by_us', 'Customs clearance by us', 'R', { c: 'direction=import', ch: YNN, sh: 'customs_by_us' }),
  f('delivery', 'Delivery to your premises', 'R', { c: 'direction=import', ch: YN, sh: 'delivery' }),
  f('delivery_address', 'Delivery address in Oman (with area and city)', 'R', { c: 'direction=import & delivery=yes', sh: 'delivery_address' }),
];
const exportBlock = (f) => [
  f('collection', 'Collection from you', 'R', { c: 'direction=export', ch: YN, sh: 'collection' }),
  f('pickup_address', 'Pickup address (with area and city)', 'R', { c: 'direction=export & collection=yes', sh: 'pickup_address' }),
];
const DIR = 'import: Import into Oman; export: Export from Oman';
const SEA_TERMS = 'exw: EXW (Ex Works); fob: FOB (Free on Board); not_sure: Not sure / Other';
const AIR_TERMS = 'exw: EXW (Ex Works); fca: FCA (Free Carrier); not_sure: Not sure / Other';
const CSIZE = 'c20: 20 ft; c40: 40 ft; both: Both 20 ft and 40 ft';
const CTYPE4 = 'standard: Standard (dry); high_cube: High cube; reefer: Reefer (refrigerated); open_top_flat_rack: Open top or flat rack';
const EV = 'no: No; electric: Electric; hybrid: Hybrid; mix: A mix';

const c = S('customer', 'Customer details');
const customer = [
  c('name', 'Name', 'R'),
  c('email', 'Email', 'R'),
  c('phone', 'Phone', 'O'),
  c('enquiry_for', 'Enquiry for (company or individual)', 'O', { ch: 'company: Company; individual: Individual', ask: 'Y' }),
  c('company_name', 'Company name', 'O', { c: 'enquiry_for=company', ask: 'Y' }),
  c('position', 'Position in the company', 'O', { c: 'enquiry_for=company', ask: 'Y' }),
  c('contact_by', 'Preferred contact method', 'O', { ch: 'whatsapp: WhatsApp; call: Call; email: Email', ask: 'Y' }),
];

const s = S('sea', '1 Sea freight');
const sea = [
  s('direction', 'Import or export', 'R', { ch: DIR, sh: 'direction' }),
  s('region', 'Region of the overseas port', 'R', { ch: 'middle_east: Middle East; indian_subcontinent: Indian subcontinent; east_asia: East Asia; south_east_asia: South East Asia; europe_med: Europe and Mediterranean; africa: Africa; north_america: North America; central_south_america: Central and South America; other: Other' }),
  s('port', 'Overseas port (import: port of loading; export: port of discharge)', 'R'),
  s('arriving_at', 'Arriving at (Oman port)', 'R', { c: 'direction=import', ch: 'sohar: Sohar Port; duqm: Duqm Port; salalah: Salalah Port; muscat: Port Sultan Qaboos (Muscat); not_sure: Not sure / Other' }),
  s('shipment_type', 'Type of sea shipment', 'R', { ch: 'fcl: Full container load (FCL); lcl: Less than container load (LCL); break_bulk: Break bulk or bulk; roro: RoRo (Roll-on/Roll-off)' }),
  // FCL
  s('container_size', 'Container size', 'R', { c: 'shipment_type=fcl', ch: CSIZE }),
  s('container_type', 'Container type', 'R', { c: 'shipment_type=fcl', ch: 'standard: Standard (dry); high_cube: High cube; reefer: Reefer (refrigerated); open_top_flat_rack: Open top or flat rack; iso_tank: ISO tank; not_sure: Not sure / Other' }),
  s('set_temperature', 'Set temperature (°C)', 'R', { c: 'shipment_type=fcl & container_type=reefer' }),
  s('cargo_size', 'Cargo size (length x width x height)', 'R', { c: 'shipment_type=fcl & container_type=open_top_flat_rack', u: 'size' }),
  s('cargo', 'What is the cargo', 'R', { c: 'shipment_type=fcl|lcl|break_bulk', sh: 'cargo' }),
  s('container_count', 'Number of containers', 'R', { c: 'shipment_type=fcl' }),
  s('consignment_weight', 'Consignment weight (whole consignment)', 'R', { c: 'shipment_type=fcl', sh: 'total_weight', u: 'weight' }),
  s('extra_free_days', 'Extra free days at the port', 'O', { c: 'shipment_type=fcl', ch: YN }),
  s('extra_free_days_count', 'How many extra free days', 'R', { c: 'shipment_type=fcl & extra_free_days=yes' }),
  // LCL
  s('package_count', 'Number of packages (cartons, pallets or crates)', 'R', { c: 'shipment_type=lcl', sh: 'package_count' }),
  s('package_size', 'Package size (L x W x H of one package)', 'R', { c: 'shipment_type=lcl', ns: 1, sh: 'package_size', u: 'size' }),
  s('total_weight', 'Total weight', 'R', { c: 'shipment_type=lcl|break_bulk', sh: 'total_weight', u: 'weight' }),
  s('total_volume', 'Total volume (CBM)', 'R', { c: 'shipment_type=lcl|break_bulk', ns: 1, sh: 'total_volume' }),
  s('stackable', 'Can it be stacked', 'R', { c: 'shipment_type=lcl', ch: YNN, sh: 'stackable' }),
  // Break bulk or bulk
  s('bulk_kind', 'Kind of cargo: break bulk or bulk', 'R', { c: 'shipment_type=break_bulk', ch: 'pieces: Break bulk (pieces); loose: Bulk (loose)' }),
  s('largest_piece', 'Largest piece size (L x W x H)', 'R', { c: 'shipment_type=break_bulk', sh: 'largest_piece', u: 'size' }),
  s('heaviest_piece', 'Heaviest piece', 'R', { c: 'shipment_type=break_bulk', sh: 'heaviest_piece', u: 'weight' }),
  s('piece_count', 'Number of pieces ("loose" for bulk)', 'R', { c: 'shipment_type=break_bulk', sh: 'piece_count' }),
  s('doc_packing_list', 'Packing list', 'D', { c: 'shipment_type=break_bulk & bulk_kind=pieces' }),
  // RoRo
  s('vehicle_type', 'Type of vehicle', 'R', { c: 'shipment_type=roro', ch: 'cars: Cars or SUVs; trucks: Trucks or buses; machinery: Machinery on wheels; mix: A mix' }),
  s('vehicle_new_used', 'New or used', 'R', { c: 'shipment_type=roro', ch: 'new: New; used: Used' }),
  s('vehicle_running', 'In running condition', 'R', { c: 'shipment_type=roro', ch: YN }),
  s('vehicle_ev', 'Electric or hybrid', 'R', { c: 'shipment_type=roro', ch: EV }),
  s('vehicle_make_model', 'Make and model', 'R', { c: 'shipment_type=roro' }),
  s('vehicle_count', 'Number of vehicles', 'R', { c: 'shipment_type=roro' }),
  s('vehicle_weight', 'Weight per vehicle', 'R', { c: 'shipment_type=roro', u: 'weight' }),
  ...importBlock(s, SEA_TERMS),
  ...exportBlock(s),
  s('dangerous_goods', 'Dangerous goods', 'R', { c: 'shipment_type=fcl|lcl|break_bulk', ch: DG, sh: 'dangerous_goods' }),
  s('ready_date', 'Cargo ready date', 'R', { sh: 'ready_date' }),
  s('notes', 'Anything else', 'O', { sh: 'notes' }),
];

const a = S('air', '2 Air freight');
const air = [
  a('direction', 'Import or export', 'R', { ch: DIR, sh: 'direction' }),
  a('cargo', 'What is the cargo', 'R', { sh: 'cargo' }),
  a('package_count', 'Number of packages (cartons, pallets or crates)', 'R', { sh: 'package_count' }),
  a('package_size', 'Package size (L x W x H of one package)', 'R', { ns: 1, sh: 'package_size', u: 'size' }),
  a('total_weight', 'Total weight', 'R', { sh: 'total_weight', u: 'weight' }),
  a('total_volume', 'Total volume (CBM)', 'R', { ns: 1, sh: 'total_volume' }),
  a('stackable', 'Can it be stacked', 'R', { ch: YNN, sh: 'stackable' }),
  a('dangerous_goods', 'Dangerous goods', 'R', { ch: DG, sh: 'dangerous_goods' }),
  a('ready_date', 'Cargo ready date', 'R', { sh: 'ready_date' }),
  a('origin_airport', 'Airport of origin (city or airport)', 'R', { c: 'direction=import' }),
  ...importBlock(a, AIR_TERMS),
  a('exhibition', 'For an exhibition (any temporary import that will be re-exported)', 'R', { c: 'direction=import', ch: YN }),
  a('destination_airport', 'Destination airport (city or airport)', 'R', { c: 'direction=export' }),
  ...exportBlock(a),
  a('notes', 'Anything else', 'O', { sh: 'notes' }),
];

const l = S('land', '3 Land transport');
const land = [
  l('direction', 'Where is it going', 'R', { ch: 'into_oman: Into Oman (from another GCC country); out_of_oman: Out of Oman (to another GCC country); within_oman: Within Oman' }),
  l('truck_type', 'Type of truck', 'R', { ch: 'flatbed: Flatbed trailer; low_bed: Low-bed; closed_box: Closed box or curtain side; reefer: Reefer truck with genset; not_sure: Not sure / Other' }),
  l('largest_piece', 'Largest piece size, for oversized cargo (L x W x H)', 'O', { sh: 'largest_piece', u: 'size' }),
  l('terms', 'Shipping terms', 'R', { c: 'direction=into_oman', ch: AIR_TERMS }),
  l('supplier_name', 'Supplier name', 'R', { c: 'direction=into_oman & terms=exw', sh: 'supplier_name' }),
  l('customs_by_us', 'Customs clearance by us', 'R', { c: 'direction=into_oman', ch: YNN, sh: 'customs_by_us' }),
  l('loading_help', 'Loading help needed (crane, forklift or labour at pickup or delivery)', 'R', { ch: YNN }),
  l('pickup_address', 'Pickup address (with area, city and country)', 'R'),
  l('delivery_address', 'Delivery address (with area, city and country)', 'R'),
  l('cargo', 'What is the cargo', 'R', { sh: 'cargo' }),
  l('truck_count', 'Number of trucks', 'R', { ns: 1 }),
  l('total_weight', 'Total weight', 'R', { sh: 'total_weight', u: 'weight' }),
  l('dangerous_goods', 'Dangerous goods', 'R', { ch: DG, sh: 'dangerous_goods' }),
  l('ready_date', 'Cargo ready date', 'R', { sh: 'ready_date' }),
  l('doc_invoice_packing_list', 'Commercial invoice and packing list', 'D'),
  l('notes', 'Anything else', 'O', { sh: 'notes' }),
];

const k = S('customs', '4 Import customs clearance');
const customs = [
  k('arriving_by', 'Arriving by', 'R', { ch: 'sea: Sea; air: Air; road: Road' }),
  k('cleared_at_sea', 'Where is it cleared (sea)', 'R', { c: 'arriving_by=sea', ch: 'sohar: Sohar Port; duqm: Duqm Port; salalah: Salalah Port; elsewhere: Somewhere else' }),
  k('cleared_at_air', 'Where is it cleared (air)', 'R', { c: 'arriving_by=air', ch: 'muscat: Muscat Airport; salalah: Salalah Airport; elsewhere: Somewhere else' }),
  k('cleared_at_road', 'Where is it cleared (road border)', 'R', { c: 'arriving_by=road', ch: 'al_wajajah: Al Wajajah (Hatta); khatm_al_shikla: Khatm Al Shikla / Hafeet; rub_al_khali: Rub\' Al Khali; not_sure: Not sure / Other' }),
  k('cleared_place_sea', 'Which place (sea, somewhere else)', 'R', { c: 'arriving_by=sea & cleared_at_sea=elsewhere' }),
  k('cleared_place_air', 'Which place (air, somewhere else)', 'R', { c: 'arriving_by=air & cleared_at_air=elsewhere' }),
  k('cleared_place_road', 'Which place (road, not sure or other)', 'O', { c: 'arriving_by=road & cleared_at_road=not_sure' }),
  k('clearing_what', 'What is being cleared', 'R', { ch: 'fcl: Full container load (FCL); reefer: Reefer container; lcl: Less than container load (LCL); vehicles: Vehicles; break_bulk: Break bulk (pieces); project: Project or heavy-lift cargo; air_cargo: Air cargo' }),
  k('eta', 'ETA (estimated time of arrival)', 'O'),
  k('customs_code', 'Importer has an Oman customs code', 'R', { ch: YNN }),
  k('container_size', 'Container size', 'R', { ch: CSIZE + '; none: Not in containers' }),
  k('cargo', 'What is the cargo', 'R', { sh: 'cargo' }),
  k('quantity', 'How many (for example 2 x 40 ft, 15 pallets or 3 vehicles)', 'R', { c: 'arriving_by=sea|air' }),
  k('truck_count', 'Number of trucks', 'R', { c: 'arriving_by=road' }),
  k('total_weight', 'Total weight', 'R', { sh: 'total_weight', u: 'weight' }),
  k('cargo_value', 'Cargo value (USD)', 'O', { sh: 'cargo_value' }),
  k('dangerous_goods', 'Dangerous goods', 'R', { ch: DG, sh: 'dangerous_goods' }),
  k('delivery', 'Delivery after clearance', 'R', { c: 'arriving_by=sea|air', ch: YN, sh: 'delivery' }),
  k('delivery_address', 'Delivery address (with area and city)', 'R', { c: 'arriving_by=sea|air & delivery=yes', sh: 'delivery_address' }),
  k('delivery_location', 'Delivery location in Oman (with area and city)', 'R', { c: 'arriving_by=road', sh: 'delivery_address' }),
  k('doc_invoice_packing_list', 'Commercial invoice and packing list', 'D', { c: 'arriving_by=road & clearing_what=break_bulk' }),
  k('notes', 'Anything else', 'O', { sh: 'notes' }),
];

const t = S('transit', '5 Transit through Oman');
const transit = [
  t('entry_point', 'Entering Oman at', 'R', { ch: 'sohar: Sohar Port; not_sure: Not sure / Other' }),
  t('entry_place', 'Which port or border', 'O', { c: 'entry_point=not_sure' }),
  t('moving_what', 'What is moving', 'R', { ch: 'containers: Containers; vehicles: Vehicles (Roll-on/Roll-off); break_bulk: Break bulk or loose cargo' }),
  t('container_size', 'Container size', 'R', { c: 'moving_what=containers', ch: CSIZE }),
  t('container_type', 'Container type', 'R', { c: 'moving_what=containers', ch: CTYPE4 }),
  t('empty_return', 'Where does the empty container go back', 'R', { c: 'moving_what=containers', ch: 'stays: Stays at destination; sohar: Back to Sohar Port; jebel_ali: Jebel Ali; duqm: Duqm Port; not_sure: Not sure / Other' }),
  t('vehicle_ev', 'Electric or hybrid', 'R', { c: 'moving_what=vehicles', ch: EV }),
  t('our_trucks', 'Do you need our trucks', 'R', { ch: 'yes: Yes; no: No, we have our own' }),
  t('consignee', 'Consignee at destination who will clear the goods', 'R', { ch: YNN }),
  t('coming_from', 'Coming from', 'R'),
  t('final_destination', 'Final destination', 'R'),
  t('cargo', 'What is the cargo', 'R', { sh: 'cargo' }),
  t('quantity', 'How many (for example 3 x 40 ft, or 12 vehicles)', 'R'),
  t('total_weight', 'Total weight', 'R', { sh: 'total_weight', u: 'weight' }),
  t('cargo_value', 'Cargo value (USD)', 'R', { sh: 'cargo_value' }),
  t('dangerous_goods', 'Dangerous goods', 'R', { ch: DG, sh: 'dangerous_goods' }),
  t('ready_date', 'Cargo ready date', 'R', { sh: 'ready_date' }),
  t('notes', 'Anything else', 'O', { sh: 'notes' }),
];

const p = S('project', '6 Project and heavy-lift cargo');
const project = [
  p('direction', 'Import or export', 'R', { ch: DIR, sh: 'direction' }),
  p('from', 'From', 'R'),
  p('to', 'To', 'R'),
  p('largest_piece', 'Largest piece size (L x W x H)', 'R', { sh: 'largest_piece', u: 'size' }),
  p('heaviest_piece', 'Heaviest piece', 'R', { sh: 'heaviest_piece', u: 'weight' }),
  p('total_volume', 'Total volume (CBM)', 'R', { ns: 1, sh: 'total_volume' }),
  p('shipped_how', 'How will it be shipped', 'R', { ch: 'break_bulk: Break bulk; flat_rack_open_top: Flat rack or open top; not_sure: Not sure / Other' }),
  p('crane_at_site', 'Crane or offloading at site', 'R', { ch: YNN }),
  p('cargo', 'What is the cargo', 'R', { sh: 'cargo' }),
  p('piece_count', 'Number of pieces', 'R', { sh: 'piece_count' }),
  p('total_weight', 'Total weight', 'R', { sh: 'total_weight', u: 'weight' }),
  p('dangerous_goods', 'Dangerous goods', 'R', { ch: DG, sh: 'dangerous_goods' }),
  p('ready_date', 'Cargo ready date', 'R', { sh: 'ready_date' }),
  ...importBlock(p, SEA_TERMS),
  ...exportBlock(p),
  p('notes', 'Anything else', 'O', { sh: 'notes' }),
];

const w = S('warehouse', '7 Warehousing and 3PL');
const warehouse = [
  w('storage_type', 'Type of storage', 'R', { ch: 'general: General (indoor dry); temperature: Temperature-controlled; free_zone: Free zone or bonded; not_sure: Not sure / Other' }),
  w('temperature', 'Temperature (°C)', 'R', { c: 'storage_type=temperature' }),
  w('location', 'Preferred location', 'R', { ch: 'muscat: Muscat (Rusayl); sohar_fz: Sohar Free Zone; not_sure: Not sure / Other' }),
  w('duration', 'How long for', 'R'),
  w('arriving_as', 'Arriving as', 'R', { ch: 'pallets: Pallets; loose: Loose cartons or pieces; mix: A mix' }),
  w('services', 'Services needed (one or more)', 'R', { ch: 'handling: Handling in and out; pick_pack: Pick and pack; inventory: Inventory management; local_delivery: Local delivery; container_offloading: Container offloading' }),
  w('cargo', 'What is the cargo', 'R', { sh: 'cargo' }),
  w('pallet_count', 'Number of pallets (a rough number is fine)', 'R'),
  w('pallet_weight', 'Weight per pallet', 'R', { u: 'weight' }),
  w('dangerous_goods', 'Dangerous goods', 'R', { ch: DG, sh: 'dangerous_goods' }),
  w('start_date', 'Start date', 'R'),
  w('delivery_areas', 'Delivery areas (only if local delivery is needed)', 'O'),
  w('notes', 'Anything else', 'O', { sh: 'notes' }),
];

const n = S('containers', '8 Buy or lease containers');
const containers = [
  n('buy_or_lease', 'Buy or lease', 'R', { ch: 'buy: Buy; lease: Lease' }),
  n('lease_period', 'Lease period', 'R', { c: 'buy_or_lease=lease' }),
  n('condition', 'New or used', 'R', { ch: 'new: New; used: Used; either: Either' }),
  n('container_size', 'Container size', 'R', { ch: CSIZE }),
  n('container_type', 'Container type', 'R', { ch: CTYPE4 }),
  n('handover', 'Collection or delivery', 'R', { ch: 'collect: I will collect from your yard; deliver: Deliver to my site' }),
  n('delivery_address', 'Delivery address (with area and city)', 'R', { c: 'handover=deliver' }),
  n('container_count', 'Number of containers', 'R'),
  n('needed_by', 'Needed by (date)', 'R'),
  n('notes', 'Anything else', 'O', { sh: 'notes' }),
];

const g = S('agency', '9 Shipping agency (vessels)');
const agency = [
  g('port_of_call', 'Port of call', 'R', { ch: 'sohar: Sohar Port; muscat: Port Sultan Qaboos (Muscat); duqm: Duqm Port; salalah: Salalah Port; other: Another port' }),
  g('port_other', 'Which port', 'R', { c: 'port_of_call=other' }),
  g('services', 'Services needed (one or more)', 'R', { ch: 'port_agency: Port agency / vessel handling; crew_change: Crew change; chandlery: Ship chandlery (supplies); other: Something else' }),
  g('vessel_name', 'Vessel name', 'R'),
  g('imo', 'IMO number', 'O'),
  g('vessel_type_size', 'Vessel type and size', 'O'),
  g('days_in_port', 'Days in port (alongside or at anchor)', 'R'),
  g('crew_movement', 'Crew joining or leaving (only for crew change)', 'O'),
  g('expected_arrival', 'Expected arrival', 'R'),
  g('notes', 'Anything else (also describes "Something else")', 'O', { sh: 'notes' }),
];

const all = [customer, sea, air, land, customs, transit, project, warehouse, containers, agency];
const HEADER = ['service', 'service_name', 'field_id', 'label', 'required', 'condition', 'choices', 'not_sure_allowed', 'ask', 'shared_key', 'unit', 'order'];
const rows = [];
for (const list of all) list.forEach((f, i) => rows.push([f.service, f.service_name, f.field_id, f.label, f.required, f.condition, f.choices, f.not_sure, f.ask, f.shared, f.unit, i + 1]));
module.exports = { HEADER, rows, objects: rows.map(r => Object.fromEntries(HEADER.map((h, i) => [h, r[i]]))) };
if (require.main === module) {
  const by = {}; rows.forEach(r => { by[r[0]] = (by[r[0]] || 0) + 1; });
  console.log(rows.length, 'rows', JSON.stringify(by));
  const ids = rows.map(r => r[2]); console.log('duplicate ids:', ids.filter((x, i) => ids.indexOf(x) !== i));
}
