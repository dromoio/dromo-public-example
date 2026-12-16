// Page logic for the live demo: state in, view values out. Ported from the design handoff
// (03_source/demo_logic.js). Every string, number and code sample on the page is produced here.
// Changes from the design: the importer is the real DromoUploader (see DemoPage.tsx), so the mock
// importer's values are gone, and results come from the real onResults data when there is a run.
// Headless mode stays scripted: nothing is sent.
export default class DemoLogic {
  constructor(setState, hooks) { this.setState = setState; this.hooks = hooks; }
  dmVals(s) {
    const tok = (ln) => (ln.trim().indexOf('//') === 0 || ln.trim().charAt(0) === '#') ? [{ t: ln, c: 'kcm' }] : ln.split(/("[^"]*")/).filter((x) => x !== '').map((x) => ({ t: x, c: x.charAt(0) === '"' ? 'kst' : '' }));
    const lines = (a) => a.map((ln, i) => ({ n: String(i + 1), tk: tok(ln === '' ? ' ' : ln) }));
    const copy = (txt, key) => () => { try { navigator.clipboard.writeText(txt); } catch (e) {} const o = {}; o[key] = true; this.setState(o); setTimeout(() => { const f = {}; f[key] = false; this.setState(f); }, 2000); };
    // [industry, short, noun, file, title line, [id head, id label, id key, ids], [num head, num label, num key, raw first value, money], [date head, date label, date key], [select head, select label, select key, options, messy values], [email head, email label, email key, emails]]
    const IND = [
      ['Maintenance and field service', 'Maintenance', 'work orders', 'work-orders-dec.xlsx', 'Open work orders, Plant 2 (CMMS export)', ['Work Order', 'Work order ID', 'work_order_id', ['WO-5521', 'WO-5522', 'WO-5523', 'WO-5524']], ['Parts Cost', 'Parts cost', 'parts_cost', ['$1,250.00', '340', 'TBD', '2,075'], true], ['Due', 'Due date', 'due_date'], ['Status', 'Status', 'status', ['Open', 'In progress', 'On hold', 'Done'], ['in progress', 'ON HOLD', 'open', 'In Progress']], ['E-mail', 'Assignee email', 'assignee_email', ['maya@northwind.io', 'jon@harborfreight,com', 'priya@northwind.io', 'ana@fieldstone.com']]],
      ['Financial services', 'Finance', 'invoices', 'invoices-q4.xlsx', 'Open invoices export Q4 (FINAL)', ['Invoice', 'Invoice number', 'invoice_number', ['INV-1042', 'INV-1043', 'INV-1044', 'INV-1045']], ['Amt', 'Amount', 'amount', ['$12,500.00', '8400', 'TBD', '3,200'], true], ['Due', 'Due date', 'due_date'], ['Status', 'Status', 'status', ['Paid', 'Pending', 'Overdue'], ['paid', 'OVERDUE', 'pending', 'Pending']], ['E-mail', 'Billing email', 'billing_email', ['ap@northwind.io', 'billing@lumenyoga,com', 'finance@altura.mx', 'ap@fieldstone.com']]],
      ['HR, payroll and benefits', 'HR', 'employees', 'employees-hris.xlsx', 'Employee roster (HRIS export)', ['Emp #', 'Employee ID', 'employee_id', ['E-1042', 'E-1043', 'E-1044', 'E-1045']], ['Salary', 'Annual salary', 'annual_salary', ['$84,000.00', '72000', 'TBD', '91,500'], true], ['Start Dt', 'Start date', 'start_date'], ['Type', 'Employment type', 'employment_type', ['Full-time', 'Part-time', 'Contractor'], ['full-time', 'CONTRACTOR', 'part-time', 'Full-Time']], ['E-mail', 'Work email', 'work_email', ['maya@northwind.io', 'jon.reyes@northwind,io', 'priya@northwind.io', 'ana@northwind.io']]],
      ['Marketing and CRM', 'CRM', 'contacts', 'contacts-export.csv', 'Contacts export, Q4 trade show', ['Contact ID', 'Contact ID', 'contact_id', ['C-2041', 'C-2042', 'C-2043', 'C-2044']], ['Deal Amt', 'Deal value', 'deal_value', ['$12,500.00', '8400', 'TBD', '3,200'], true], ['Last Touch', 'Last contacted', 'last_contacted'], ['Stage', 'Lifecycle stage', 'lifecycle_stage', ['Lead', 'Qualified', 'Customer'], ['lead', 'QUALIFIED', 'customer', 'Qualified']], ['E-mail', 'Email', 'email', ['maya@northwind.io', 'jon.reyes@gmail,com', 'priya@lumenyoga.co', 'ana@fieldstone.com']]],
      ['Healthcare', 'Healthcare', 'patients', 'patient-roster.csv', 'Patient roster, Clinic 4 (sample data)', ['MRN', 'Patient ID', 'patient_id', ['MRN-30418', 'MRN-30419', 'MRN-30420', 'MRN-30421']], ['Balance', 'Balance due', 'balance_due', ['$1,240.00', '980', 'TBD', '2,150'], true], ['Appt', 'Next appointment', 'next_appointment'], ['Status', 'Status', 'status', ['Active', 'Inactive', 'Discharged'], ['active', 'DISCHARGED', 'inactive', 'Active']], ['E-mail', 'Patient email', 'patient_email', ['maya@northwind.io', 'jon.reyes@gmail,com', 'priya@lumenyoga.co', 'ana@fieldstone.com']]],
      ['Education', 'Education', 'students', 'enrollments-spring.xlsx', 'Spring enrollments (SIS export)', ['Student #', 'Student ID', 'student_id', ['S-77102', 'S-77103', 'S-77104', 'S-77105']], ['Tuition', 'Tuition due', 'tuition_due', ['$4,250.00', '3900', 'TBD', '2,075'], true], ['Start', 'Start date', 'start_date'], ['Status', 'Enrollment status', 'enrollment_status', ['Enrolled', 'Waitlisted', 'Withdrawn'], ['enrolled', 'WAITLISTED', 'withdrawn', 'Enrolled']], ['E-mail', 'Student email', 'student_email', ['maya.okafor@state.edu', 'jon.reyes@state,edu', 'priya.shah@state.edu', 'ana.kim@state.edu']]],
      ['Logistics and trade', 'Logistics', 'shipments', 'shipments-wk49.csv', 'Shipments week 49 (carrier export)', ['Order', 'Order number', 'order_number', ['PO-88213', 'PO-88214', 'PO-88215', 'PO-88216']], ['Freight $', 'Freight cost', 'freight_cost', ['$1,200.00', '340', 'TBD', '2,075'], true], ['Ship Date', 'Ship date', 'ship_date'], ['Status', 'Status', 'status', ['In transit', 'Delivered', 'Delayed'], ['in transit', 'DELIVERED', 'delayed', 'In Transit']], ['E-mail', 'Contact email', 'contact_email', ['dispatch@northwind.io', 'ops@harborfreight,com', 'dock@altura.mx', 'ana@fieldstone.com']]],
      ['Sustainability', 'Sustainability', 'meter readings', 'utility-bills-2026.xlsx', 'Utility bills by site (2026)', ['Meter', 'Meter ID', 'meter_id', ['M-4410', 'M-4411', 'M-4412', 'M-4413']], ['kWh', 'Usage (kWh)', 'usage_kwh', ['12,500', '8400', 'TBD', '3,200'], false], ['Period End', 'Period end', 'period_end'], ['Fuel', 'Energy type', 'energy_type', ['Electricity', 'Natural gas', 'Diesel'], ['electricity', 'NATURAL GAS', 'diesel', 'Electricity']], ['E-mail', 'Site contact email', 'site_contact_email', ['maya@northwind.io', 'jon@harborfreight,com', 'priya@northwind.io', 'ana@fieldstone.com']]],
      ['Construction and real estate', 'Real estate', 'units', 'rent-roll-dec.xlsx', 'Rent roll, Harbor Point (property export)', ['Unit', 'Unit ID', 'unit_id', ['U-101', 'U-102', 'U-103', 'U-104']], ['Rent', 'Monthly rent', 'monthly_rent', ['$2,450.00', '1980', 'TBD', '3,150'], true], ['Lease End', 'Lease end', 'lease_end'], ['Status', 'Unit status', 'unit_status', ['Occupied', 'Vacant', 'Notice'], ['occupied', 'VACANT', 'notice', 'Occupied']], ['E-mail', 'Tenant email', 'tenant_email', ['maya@northwind.io', 'jon.reyes@gmail,com', 'priya@lumenyoga.co', 'ana@fieldstone.com']]],
      ['Risk, audit and compliance', 'Risk', 'vendors', 'vendor-inventory.xlsx', 'Vendor inventory (GRC export)', ['Vendor ID', 'Vendor ID', 'vendor_id', ['V-0412', 'V-0413', 'V-0414', 'V-0415']], ['Contract $', 'Contract value', 'contract_value', ['$48,000.00', '12000', 'TBD', '9,600'], true], ['Review Due', 'Next review', 'next_review'], ['Risk', 'Risk tier', 'risk_tier', ['Low', 'Medium', 'High'], ['low', 'HIGH', 'medium', 'Medium']], ['E-mail', 'Owner email', 'owner_email', ['maya@northwind.io', 'jon@harborfreight,com', 'priya@northwind.io', 'ana@fieldstone.com']]],
      ['ERP, finance and operations', 'ERP', 'purchase orders', 'purchase-orders-dec.csv', 'Purchase orders, December (ERP export)', ['PO #', 'PO number', 'po_number', ['PO-7001', 'PO-7002', 'PO-7003', 'PO-7004']], ['Total', 'Order total', 'order_total', ['$5,150.00', '840', 'TBD', '2,075'], true], ['Need By', 'Need-by date', 'need_by_date'], ['Status', 'Status', 'status', ['Draft', 'Approved', 'Received'], ['draft', 'APPROVED', 'received', 'Approved']], ['E-mail', 'Buyer email', 'buyer_email', ['maya@northwind.io', 'jon@harborfreight,com', 'priya@northwind.io', 'ana@fieldstone.com']]],
      ['Insurance and benefits', 'Insurance', 'policies', 'policy-export.csv', 'Policy export, in force (agency system)', ['Policy No', 'Policy number', 'policy_number', ['POL-20418', 'POL-20419', 'POL-20420', 'POL-20421']], ['Premium', 'Annual premium', 'annual_premium', ['$1,240.00', '980', 'TBD', '2,150'], true], ['Effective', 'Effective date', 'effective_date'], ['Status', 'Policy status', 'policy_status', ['Active', 'Pending', 'Lapsed'], ['active', 'LAPSED', 'pending', 'Active']], ['E-mail', 'Policyholder email', 'policyholder_email', ['maya@northwind.io', 'jon.reyes@gmail,com', 'priya@lumenyoga.co', 'ana@fieldstone.com']]]
    ];
    const IV = ['maintenance', 'finance', 'hr', 'crm', 'healthcare', 'education', 'logistics', 'sustainability', 'real-estate', 'risk', 'erp', 'insurance'];
    const DRAW = ['12/15/26', '3 Dec 2026', '2026-12-20', '1/9/27'], DOUT = ['2026-12-15', '2026-12-03', '2026-12-20', '2027-01-09'];
    const num = (x) => { const y = String(x).replace(/[$,]/g, ''); return /^\d+(\.\d+)?$/.test(y) ? String(parseFloat(y)) : null; };
    const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const STATS = {"contacts-export.csv":{"rows":100,"fixed":192,"out":97,"flag":15,"badrows":13,"valid":87},"employees-hris.xlsx":{"rows":100,"fixed":200,"out":97,"flag":15,"badrows":13,"valid":87},"enrollments-spring.xlsx":{"rows":100,"fixed":188,"out":97,"flag":15,"badrows":13,"valid":87},"invoices-q4.xlsx":{"rows":100,"fixed":196,"out":97,"flag":15,"badrows":13,"valid":87},"patient-roster.csv":{"rows":100,"fixed":191,"out":97,"flag":15,"badrows":13,"valid":87},"policy-export.csv":{"rows":100,"fixed":185,"out":97,"flag":15,"badrows":13,"valid":87},"purchase-orders-dec.csv":{"rows":100,"fixed":205,"out":97,"flag":15,"badrows":13,"valid":87},"rent-roll-dec.xlsx":{"rows":100,"fixed":198,"out":97,"flag":15,"badrows":13,"valid":87},"shipments-wk49.csv":{"rows":100,"fixed":190,"out":97,"flag":15,"badrows":13,"valid":87},"utility-bills-2026.xlsx":{"rows":100,"fixed":181,"out":97,"flag":15,"badrows":13,"valid":87},"vendor-inventory.xlsx":{"rows":100,"fixed":183,"out":97,"flag":15,"badrows":13,"valid":87},"work-orders-dec.xlsx":{"rows":100,"fixed":207,"out":97,"flag":15,"badrows":13,"valid":87}};
    const di = s.dmi === undefined ? 3 : s.dmi, d = IND[di];
    const SX = STATS[d[3]];
    const IDN = d[2].charAt(0).toUpperCase() + d[2].slice(1);
    const [ID, NU, DT, SE, EM] = [d[5], d[6], d[7], d[8], d[9]];
    const fixEmail = (e) => e.replace(/,(?=[a-z]+$)/, '.');
    // the file as the user's spreadsheet holds it: title, blank, header, 5 rows (row 4 repeats row 2)
    const order = [0, 1, 2, 1, 3];
    const raw = order.map((k) => [ID[3][k], NU[3][k], DRAW[k], SE[4][k], EM[3][k]]);
    const badCell = (r, c) => (c === 1 && raw[r][1] === 'TBD') || (c === 4 && /,[a-z]+$/.test(raw[r][4])) || (c === 0 && (r === 1 || r === 3));
    const optOf = (v) => SE[3].find((o) => o.toLowerCase() === String(v).toLowerCase()) || v;
    const isFix = (ri, ci) => { const v = raw[ri][ci]; return !badCell(ri, ci) && ((ci === 1 && num(v) !== null && v !== num(v)) || (ci === 2 && v !== DOUT[order[ri]]) || (ci === 3 && v !== optOf(v))); };
    // [id, title, setting shown, description, where the line goes, line when changed, on by default]
    const FEAT = [['Upload', [
        ['multi', 'Several files at once', 'allowMultiUploads', 'Combine files into one import. Each row keeps its file name.', 'top', 'allowMultiUploads: true,', false],
        ['manual', 'Type or paste rows', 'manualInputDisabled', 'Your user can paste or type rows with no file at all.', 'top', 'manualInputDisabled: true,', true],
        ['tmpl', 'Template download', 'templateDownloadFilename', 'A template built from your fields, offered on the upload screen.', 'top', 'templateDownloadFilename: "' + slug(d[2]).replace(/_/g, '-') + '-template",', false],
        ['help', 'Your own help text', 'uploadStep.helpText', 'Tell your user which export to bring. Plain text or HTML.', 'up', 'helpText: "Export your ' + d[2] + ', then drop the file here.",', false],
        ['pre', 'Skip the upload screen', 'initialFile', 'Hand Dromo a file from your own code and open on the next step.', 'top', 'initialFile: myFile, // a File from your own input', false]]],
      ['Column matching', [
        ['fuzzy', 'Suggested matches', 'matchingStep.fuzzyMatchHeaders', 'Dromo suggests a match for each column. Off means exact names only.', 'ma', 'fuzzyMatchHeaders: false,', true],
        ['map', 'Remember column matches', 'autoMapHeaders', 'Later files for the same import map themselves. AI match suggestions need this on too.', 'top', 'autoMapHeaders: true,', false],
        ['schema', 'Ask about your fields only', 'matchingStep.matchToSchema', 'Skip the extra columns in a wide file and match just your fields.', 'ma', 'matchToSchema: true,', false],
        ['custom', 'Let users add columns', 'allowCustomFields', 'Your user can keep a column that is not in your schema.', 'top', 'allowCustomFields: true,', false],
        ['unmap', 'Keep unmatched columns', 'passThroughUnmappedColumns', 'Columns nobody matched still reach your code, under $unmapped.', 'top', 'passThroughUnmappedColumns: true,', false],
        ['hdr', 'Preset the header row', 'matchingStep.headerRowOverride', 'You already know the header is on row 3. Tell Dromo and skip the question.', 'ma', 'headerRowOverride: 2,', false]]],
      ['Fixing and review', [
        ['ai', 'AI Transform Data', 'reviewStep.enableUserTransformations', 'Your user types a change in plain words. Dromo shows it before applying.', 're', 'enableUserTransformations: true,', false],
        ['prm', 'Your own suggested prompts', 'reviewStep.transformDataPrompts', 'Put your own one-click prompts in the Transform Data window.', 're', 'transformDataPrompts: ["Fill blank ' + SE[1] + ' cells with ' + SE[3][0] + '"],', false],
        ['nav', 'Error Navigator', 'reviewStep.enableNavigatingErrors', 'Step through each error with Previous and Next.', 're', 'enableNavigatingErrors: true,', false],
        ['hl', 'Show what Dromo changed', 'reviewStep.highlightAutoFixes', 'Highlight every cell Dromo fixed so your user can check it.', 're', 'highlightAutoFixes: true,', false],
        ['add', 'Adding rows', 'reviewStep.allowAddingRows', 'Your user can add rows on the review screen.', 're', 'allowAddingRows: false,', true],
        ['rem', 'Removing rows', 'reviewStep.allowRemovingRows', 'Your user can delete rows on the review screen.', 're', 'allowRemovingRows: false,', true],
        ['skip', 'Skip the bulk fix step', 'skipBulkFixStep', 'Go from matching straight to review.', 'top', 'skipBulkFixStep: true,', false]]]];
    const ALLF = [].concat.apply([], FEAT.map((g) => g[1]));
    const T = s.dmt || {}, on = (k) => { const f = ALLF.find((x) => x[0] === k); return T[k] === undefined ? !!(f && f[6]) : !!T[k]; };
    const flip = (k) => () => { const c = Object.assign({}, T); c[k] = !on(k); const f = ALLF.find((x) => x[0] === k); this.hooks.track('demo_setting_changed', { setting: f[2], value: c[k] }); if (k === 'prm' && c[k]) c.ai = true; if (k === 'ai' && !c[k]) c.prm = false; this.setState({ dmt: c }); };
    const changed = (g) => ALLF.filter((f) => f[4] === g && on(f[0]) !== f[6]).map((f) => f[5]);
    const gi = s.dmg === undefined ? 0 : s.dmg;
    const BAD = [['Block', 'BLOCK_SUBMIT', 'Your user has to fix every flagged row before Finish.'], ['Remove rows', 'REMOVE_INVALID_ROWS', 'Rows that still have errors are left out of the results.'], ['Keep rows', 'INCLUDE_INVALID_ROWS', 'Rows come through with their errors listed in metadata.']];
    const bi = s.dmb === undefined ? 1 : s.dmb;
    const LOC = [['English', 'en'], ['Español', 'es'], ['Français', 'fr'], ['Deutsch', 'de'], ['Português', 'pt'], ['Italiano', 'it'], ['Nederlands', 'nl'], ['Polski', 'pl'], ['日本語', 'ja'], ['한국어', 'ko'], ['中文', 'zh_CN'], ['हिन्दी', 'hi']];
    const li = s.dml || 0;
    const TH = [['Dromo', null, '#0052CC'], ['Your brand', { primaryButton: { backgroundColor: '#0F766E' } }, '#0F766E'], ['Dark', 'dark', '#3b82f6'], ['Minimal', 'minimal', '#000000']];
    const ti = s.dmth || 0;
    // clean rows after the user fixes what was flagged: the repeat is deleted, the bad email corrected, TBD cleared
    const outRows = [0, 1, 2, 3].map((k) => [ID[3][k], num(NU[3][k]), DOUT[k], slug(optOf(SE[4][k])), fixEmail(EM[3][k])]);
    const keys = [ID[2], NU[2], DT[2], SE[2], EM[2]];
    const jsonOf = (rows, n) => ['['].concat([].concat.apply([], rows.slice(0, 2).map((r) => ['  {'].concat(keys.map((k, i) => '    "' + k + '": ' + (r[i] === null ? 'null' : (i === 1 ? r[i] : '"' + r[i] + '"')) + (i < 4 ? ',' : ''))).concat(['  },'])))).concat(['  // ' + (n - 2) + ' more rows', ']']);
    const TYPES = [['string', 'string'], ['number', 'number'], ['usd', 'number (usd)'], ['date', 'date'], ['email', 'email'], ['phone-number', 'phone number'], ['url', 'url'], ['checkbox', 'checkbox'], ['select', 'select']];
    const baseF = [ID, NU, DT, SE, EM].map((x, i) => ({ label: x[1], key: x[2], type: ['string', NU[4] ? 'usd' : 'number', 'date', 'select', 'email'][i], selectOptions: i === 3 ? SE[3].map((o) => ({ label: o, value: slug(o) })) : undefined, required: i === 0, unique: i === 0 }));
    const curF = s.dmcf || baseF;
    const setF = (i, o) => { const c = curF.map((f) => Object.assign({}, f)); if (o === null) c.splice(i, 1); else Object.assign(c[i], o); this.setState({ dmcf: c, res: null, dmr: false }); };
    const cval = (f) => { const v = [].concat(f.required ? ['{ validate: "required" }'] : [], f.unique ? ['{ validate: "unique" }'] : []); return v.length ? ', validators: [' + v.join(', ') + ']' : ''; };
    const ctype = (f) => f.type === 'string' ? '' : ', type: ' + (f.type === 'usd' ? '["number", "usd"]' : '"' + f.type + '"');
    const fieldLines = (ind) => [].concat.apply([], curF.map((f) => (f.type === 'select' || f.type === 'multi-select') && f.selectOptions && f.selectOptions.length
      ? ['  { label: "' + f.label + '", key: "' + f.key + '"' + ctype(f) + cval(f) + ',', ind + 'selectOptions: ['].concat(f.selectOptions.map((o) => ind + '  { label: "' + o.label + '", value: "' + o.value + '" },'), [ind + '] },'])
      : ['  { label: "' + f.label + '", key: "' + f.key + '"' + ctype(f) + cval(f) + ' },']));
    const blk = (ind, name, g) => { const c = changed(g); return c.length ? [ind + name + ': {'].concat(c.map((x) => ind + '  ' + x)).concat([ind + '},']) : []; };
    // The styleOverrides the importer gets for each look. Kept in step with THL, the lines the code sample shows.
    const THS = [null, { primaryButton: { backgroundColor: '#0F766E' } }, { global: { backgroundColor: '#1a1a1a', textColor: '#e5e7eb' }, primaryButton: { backgroundColor: '#3b82f6', textColor: '#ffffff' } }, { global: { backgroundColor: '#F3F4F6', textColor: '#1F2937' }, primaryButton: { backgroundColor: '#000000', textColor: '#FFFFFF' } }];
    const THL = { 1: ['primaryButton: { backgroundColor: "#0F766E" },'], 2: ['global: { backgroundColor: "#1a1a1a", textColor: "#e5e7eb" },', 'primaryButton: { backgroundColor: "#3b82f6", textColor: "#ffffff" },'], 3: ['global: { backgroundColor: "#F3F4F6", textColor: "#1F2937" },', 'primaryButton: { backgroundColor: "#000000", textColor: "#FFFFFF" },'] };
    const setLines = (ind) => [ind + 'importIdentifier: "' + IDN + '",', ind + 'developmentMode: true, // test imports; remove for production'].concat(on('map') ? [ind + 'backendSyncMode: "MAPPINGS_ONLY",'] : []).concat(changed('top').map((x) => ind + x)).concat([ind + 'invalidDataBehavior: "' + BAD[bi][1] + '",']).concat(li ? [ind + 'locale: "' + LOC[li][1] + '",'] : []).concat(blk(ind, 'uploadStep', 'up'), blk(ind, 'matchingStep', 'ma'), blk(ind, 'reviewStep', 're')).concat(ti ? [ind + 'styleOverrides: {'].concat(THL[ti].map((x) => ind + '  ' + x), [ind + '},']) : []);
    const FW = [['React', 'npm install dromo-uploader-react', () => ['import DromoUploader from "dromo-uploader-react";', '', '<DromoUploader', '  licenseKey="YOUR_FRONTEND_LICENSE_KEY"', '  fields={['].concat(fieldLines('    ').map((l) => '  ' + l)).concat(['  ]}', '  settings={{'], setLines('    '), ['  }}', '  user={{ id: "user_123" }}', '  onResults={(rows, metadata) => saveRows(rows)}', '>', '  Import ' + d[2], '</DromoUploader>']), 'https://developer.dromo.io/getting-started/react', 'React quickstart'],
      ['Angular', 'npm install dromo-uploader-angular', () => ['// app.module.ts: add DromoUploaderModule to imports', 'import { DromoUploaderModule } from "dromo-uploader-angular";', '', '// my-uploader.component.ts', 'import { Component } from "@angular/core";', '', '@Component({', '  selector: "my-uploader",', '  template: `', '    <lib-dromo-uploader [licenseKey]="licenseKey" [fields]="fields"', '      [settings]="settings" [user]="user" [onResults]="onResults">', '      Import ' + d[2], '    </lib-dromo-uploader>`,', '})', 'export class MyUploaderComponent {', '  licenseKey = "YOUR_FRONTEND_LICENSE_KEY";', '  user = { id: "user_123" };', '  onResults = (rows: any[], metadata: any) => this.saveRows(rows);', '  fields: any[] = ['].concat(fieldLines('      ').map((l) => '  ' + l)).concat(['  ];', '  settings: any = {'], setLines('    '), ['  };', '  saveRows(rows: any[]) { /* send to your API */ }', '}']), 'https://developer.dromo.io/getting-started/angular', 'Angular quickstart'],
      ['JavaScript', 'npm install dromo-uploader-js', () => ['import DromoUploader from "dromo-uploader-js";', '', 'const dromo = new DromoUploader(', '  "YOUR_FRONTEND_LICENSE_KEY",', '  ['].concat(fieldLines('    ').map((l) => '  ' + l)).concat(['  ],', '  {'], setLines('    '), ['  },', '  { id: "user_123" }', ');', 'dromo.onResults((rows, metadata) => saveRows(rows));', 'dromo.open();']), 'https://developer.dromo.io/getting-started/javascript', 'JavaScript quickstart']];
    const fi = s.dmfw || 0, fw = FW[fi], code = fw[2]();
    const RR = !(s.dmode === 1) && s.res ? s.res : null; // the real run's results, embedded mode
    const shown = s.dmode === 1 ? !!s.dmr && !(bi === 0 && !s.dmfx) : !!RR;
    const hl = s.dmode === 1, hs = s.dmhs || 0, own = !!s.dmo && !hl, fx = !!s.dmfx;
    const usd = (iso) => { const p = iso.split('-'); return Number(p[1]) + '/' + Number(p[2]) + '/' + p[0]; };
    const outN = fx || bi === 0 ? SX.out : bi === 1 ? SX.valid : SX.rows;
    const hrun = () => { this.hooks.track('demo_headless_run', { industry: IV[di], outcome: needs ? 'needs_review' : 'successful' }); this.setState({ dmhs: 1, dmfx: false, dmr: false }); [2, 3, 4].forEach((n, i) => setTimeout(() => this.setState({ dmhs: n }), 900 * (i + 1))); };
    const needs = bi === 0 && !fx;
    const API = 'https://app.dromo.io/api/v1/headless/imports/';
    const hset = bi === 1 ? [] : ['         "settings": {"invalidDataBehavior": "' + BAD[bi][1] + '"},'];
    const hall = [[1, '# 1. Create the import'], [1, '$ curl -X POST "' + API + '" \\'], [1, '    -H "Content-Type: application/json" \\'], [1, '    -H "X-Dromo-License-Key: YOUR_BACKEND_LICENSE_KEY" \\'], [1, '    -d \'{"schema_id": "YOUR_SCHEMA_ID",']].concat(hset.map((x) => [1, x]), [[1, '         "original_filename": "' + d[3] + '"}\''], [1, '{ "id": "911224fa-...", "status": "AWAITING_UPLOAD",'], [1, '  "upload": "https://..." }'], [1, ''],
      [2, '# 2. Upload the file to the "upload" URL'], [2, '$ curl -X PUT "https://..." --data-binary "@' + d[3] + '"'], [2, ''],
      [3, '# 3. Dromo runs it: header row, column matching, fixes, your hooks'], [3, '{ "status": "RUNNING" }'], [3, ''],
      [4, '# 4. Your webhook fires, or you ask for the status'], [4, '$ curl "' + API + '{id}/" \\'], [4, '    -H "X-Dromo-License-Key: YOUR_BACKEND_LICENSE_KEY"']], needs ? [[4, '{ "status": "NEEDS_REVIEW", "review_url": "https://..." }']] : [[4, '{ "status": "SUCCESSFUL" }'], [4, ''], [4, '# 5. Fetch the clean rows'], [4, '$ curl "' + API + '{id}/url/" \\'], [4, '    -H "X-Dromo-License-Key: YOUR_BACKEND_LICENSE_KEY"'], [4, '{ "presigned_url": "https://..." }'], [4, '# ' + outN + ' rows of JSON at that URL']]);
    const hterm = hall.filter((x) => x[0] <= hs).map((x) => x[1]);
    // preview rows for the outcome the visitor chose
    const pv = fx || bi === 0 ? outRows.map((r) => ({ r: r, e: [] })) : bi === 1 ? [outRows[0], outRows[3]].map((r) => ({ r: r, e: [] })) : order.map((k, ri) => ({ r: [raw[ri][0], badCell(ri, 1) ? raw[ri][1] : num(raw[ri][1]), DOUT[k], slug(optOf(raw[ri][3])), raw[ri][4]], e: [0, 1, 2, 3, 4].filter((c) => badCell(ri, c)) }));
    const show = (v, ci) => v === null ? '(empty)' : ci === 1 ? (num(v) === null ? v : (NU[4] ? '$' : '') + fmt(v) + (NU[4] ? '.00' : '')) : ci === 2 ? usd(v) : ci === 3 ? (SE[3].find((o) => slug(o) === v) || v) : v;
    const tab = hl ? (s.dmrt === 1 ? 1 : 0) : s.dmrt === undefined ? (s.dmr ? 0 : 2) : s.dmrt;
    const D = 'https://developer.dromo.io';
    // The settings the real importer gets: the same switches the code sample shows.
    const importerSettings = () => {
      const st = { importIdentifier: IDN, developmentMode: true, backendSyncMode: on('map') ? 'MAPPINGS_ONLY' : 'DISABLED', invalidDataBehavior: BAD[bi][1] };
      if (on('multi')) st.allowMultiUploads = true;
      if (!on('manual')) st.manualInputDisabled = true;
      if (on('tmpl')) st.templateDownloadFilename = slug(d[2]).replace(/_/g, '-') + '-template';
      if (on('help')) st.uploadStep = { helpText: 'Export your ' + d[2] + ', then drop the file here.' };
      if (on('map')) st.autoMapHeaders = true;
      if (on('custom')) st.allowCustomFields = true;
      if (on('unmap')) st.passThroughUnmappedColumns = true;
      if (on('skip')) st.skipBulkFixStep = true;
      const ma = {}; if (!on('fuzzy')) ma.fuzzyMatchHeaders = false; if (on('schema')) ma.matchToSchema = true; if (on('hdr')) ma.headerRowOverride = 2;
      if (Object.keys(ma).length) st.matchingStep = ma;
      const re = {}; if (on('ai')) re.enableUserTransformations = true; if (on('prm')) re.transformDataPrompts = ['Fill blank ' + SE[1] + ' cells with ' + SE[3][0]]; if (on('nav')) re.enableNavigatingErrors = true; if (on('hl')) re.highlightAutoFixes = true; if (!on('add')) re.allowAddingRows = false; if (!on('rem')) re.allowRemovingRows = false;
      if (Object.keys(re).length) st.reviewStep = re;
      if (li) st.locale = LOC[li][1];
      return st;
    };
    const V = {
      dmSettings: importerSettings(), dmPreload: on('pre'), dmTheme: ti, dmStyle: THS[ti], dmBadKey: BAD[bi][1], dmFileName: d[3],
      dmModes: ['Embedded importer', 'Headless API'].map((t, i) => ({ t: t, on: i === (s.dmode || 0) ? 'true' : 'false', pick: () => this.setState({ dmode: i, dmm: 0, dmr: false, dmrt: undefined, dmhs: 0, dmfx: false, res: null }) })),
      dmEmb: !hl, dmHl: hl,
      dmSkip: () => this.hooks.open('skip link'), dmOpen: () => this.hooks.open('button'), dmOpenL: own ? 'Import your file' : 'Import with Dromo', dmDl: 'Download ' + d[3], dmDlUrl: '/samples/' + d[3],
      dmPriv: on('map') ? 'Opens the real importer. The file is read in your browser. Column matches and select values are saved for next time; your rows are not.' : 'Opens the real importer. Private Mode is on, so the file is read in your browser.',
      dmOwnX: own, dmSample: !own, dmOwnT: 'Your file opens with the ' + (s.dmcf ? 'fields under Your fields' : d[0] + ' fields') + '. For your own columns, set them under Your fields first, then run it from there.',
      dmHRun: hrun, dmHRunL: hs ? 'Send it again' : 'Send ' + d[3], dmHTerm: lines(hterm.length ? hterm : ['# Press the button to send ' + d[3] + ' through the Headless API.']),
      dmHNeeds: hs >= 4 && needs, dmHDone: hs >= 4 && !needs, dmHReview: () => this.hooks.open('review link'), dmHSent: hs > 0, dmHChips: [['Created', 1], ['File received', 2], ['Running', 3], [needs ? 'Needs review' : 'Successful', 4]].map((x) => ({ t: x[0], cls: 'dmhc' + (hs >= x[1] ? (x[1] === 4 && needs ? ' warn' : ' on') : '') })),
      dmHDoneT: fx ? 'A person fixed the flagged cells from the review link. ' + outN + ' clean rows are ready.' : bi === 1 ? 'No person needed. The ' + SX.badrows + ' rows with errors were left out, so ' + outN + ' rows are ready.' : 'No person needed. All ' + outN + ' rows are ready, with the errors listed in the import metadata.',
      dmHShow: () => this.setState({ dmr: true, dmrt: 0 }), dmHStepsOn: !hl || hs === 0,
      dmHFacts: [['No person in the loop', 'Files arrive by API, from an SFTP folder on a schedule, or as JSON.'], ['The same rules', 'One schema, one set of hooks and settings for embedded and headless.'], ['A person only when needed', 'A file Dromo cannot finish gets a review link that opens the importer on the problem.'], ['Your code hears about it', 'A webhook fires when the import completes. No polling needed.'], ['Many files at once', 'Create up to 10 imports in one request.']].map((x) => ({ t: x[0], d: x[1] })),
      dmGrp: FEAT.map((g, i) => ({ t: g[0], open: i === gi, cnt: g[1].filter((f) => on(f[0])).length + ' of ' + g[1].length + ' on', exp: i === gi ? 'true' : 'false', pick: () => this.setState({ dmg: i === gi ? -1 : i }), items: g[1].map((x) => ({ t: x[1], k: x[2], d: x[3], on: on(x[0]) ? 'true' : 'false', flip: flip(x[0]) })) })),
      dmGrpN: ALLF.length + 3 + ' settings to try before you import. The code under What you get follows every switch.',
      dmG4: gi === 3, dmG4x: gi === 3 ? 'true' : 'false', dmG4p: () => this.setState({ dmg: gi === 3 ? -1 : 3 }), dmG5: gi === 4, dmG5x: gi === 4 ? 'true' : 'false', dmG5p: () => this.setState({ dmg: gi === 4 ? -1 : 4 }),
      dmG4c: BAD[bi][0], dmG5c: LOC[li][0] + ', ' + TH[ti][0],
      dmF: '("' + d[3] + '", ' + d[1] + ')  → ' + (shown ? outN + (bi === 2 && !fx ? ' rows' : ' clean rows') : SX.rows + ' rows, ' + SX.flag + ' cells to fix'),
      dmInd: IND.map((x, i) => ({ t: x[0], f: x[3], on: i === di ? 'true' : 'false', pick: () => { this.hooks.track('demo_industry_selected', { industry: IV[i] }); this.setState({ dmi: i, dmr: false, dmhs: 0, dmfx: false, dmm: 0, dmrt: undefined, res: null, dmcf: null }); } })),
      dmPicked: d[0], dmFile: d[3], dmTitle: d[4], dmNoun: d[2],
      dmMeta: 'first 5 of ' + SX.rows + ' rows',
      dmHead: [ID[0], NU[0], DT[0], SE[0], EM[0]].map((h) => ({ t: h })),
      dmGrid: [].concat.apply([], raw.map((r, ri) => r.map((v, ci) => ({ t: v, cls: 'dmc' + (badCell(ri, ci) ? ' bad' : isFix(ri, ci) ? ' fix' : '') })))),
      dmSteps: [['Finds the header row', hl ? 'The file opens with a title line and a blank row. Dromo works out that the header is on row 3.' : 'The file opens with a title line and a blank row. Dromo pre-selects row 3 as the header, and your user confirms it.'],
        ['Matches your columns', '"' + NU[0] + '" to ' + NU[1] + ', "' + DT[0] + '" to ' + DT[1] + ', "' + EM[0] + '" to ' + EM[1] + '.' + (hl ? '' : ' Your user can change any match.')],
        ['Fixes values in bulk', '"' + SE[4][1] + '" and "' + SE[4][0] + '" become ' + optOf(SE[4][1]) + ' and ' + optOf(SE[4][0]) + '. ' + DRAW[0] + ', ' + DRAW[1] + ' and ' + DRAW[3] + ' become one date format.'],
        ['Reads numbers as people type them', '"' + NU[3][0] + '" becomes ' + num(NU[3][0]) + ' and "' + NU[3][3] + '" becomes ' + num(NU[3][3]) + '.'],
        [hl ? 'Flags what needs a person' : 'Flags what only your user can fix', 'The email "' + EM[3][1] + '", "TBD" in ' + NU[1] + ' and the repeated ' + ID[3][1] + ' row.' + (hl ? ' Your setting decides whether those rows are left out, kept or sent to a person.' : '')]].map((x, i) => ({ n: String(i + 1), t: x[0], d: x[1] })),
      dmKeyB: hl ? 'Needs a person' : 'Your user fixes it',
      dmOwnOn: own ? 'true' : 'false', dmOwn: () => this.setState({ dmo: !s.dmo, dmr: false, res: null }),
      dmWaitT: hl ? 'Send the file above and the rows land here. The API calls show in the terminal as they run.' : 'Finish the import above and the rows land here. The code for your setup is ready now, under Code for this setup.', dmWaitOn: tab < 2 && !shown,
      dmBad: BAD.map((x, i) => ({ t: x[0], on: i === bi ? 'true' : 'false', pick: () => { this.hooks.track('demo_setting_changed', { setting: 'invalidDataBehavior', value: x[1] }); this.setState({ dmb: i, dmr: false, dmhs: 0, dmfx: false, dmrt: undefined, res: null }); } })), dmBadD: BAD[bi][2],
      dmLoc: LOC.map((x, i) => ({ t: x[0], on: i === li ? 'true' : 'false', pick: () => { this.hooks.track('demo_setting_changed', { setting: 'locale', value: x[1] }); this.setState({ dml: i }); } })),
      dmTh: TH.map((x, i) => ({ t: x[0], sw: 'background:' + x[2], on: i === ti ? 'true' : 'false', pick: () => { this.hooks.track('demo_setting_changed', { setting: 'styleOverrides', value: x[0] }); this.setState({ dmth: i }); } })),
      dmShown: shown,
      dmSum: [['In', SX.rows + ' rows'], ['Matched', '5 of 5 columns'], ['Fixed by Dromo', SX.fixed + ' values']].concat(fx || bi === 0 ? [['Fixed by ' + (hl ? 'a person' : 'your user'), SX.flag + ' cells'], ['Out', outN + ' rows, 3 repeats deleted']] : bi === 1 ? [['Left out', SX.badrows + ' rows with errors'], ['Out', outN + ' clean rows']] : [['Kept with errors', SX.badrows + ' rows'], ['Out', outN + ' rows']]).map((x) => ({ k: x[0], v: x[1] })),
      dmResP: hl ? 'When a headless import succeeds, your webhook fires and the clean rows wait at a download URL as JSON, one object per row, keyed by your field keys. Here is what that looks like for ' + d[0] + '.' : 'When your user clicks Finish, Dromo calls onResults with one object per row, keyed by your field keys. Here is what that looks like for ' + d[0] + ', with the settings you picked.',
      dmRT: [['rows', (RR ? RR.bi === 2 : bi === 2 && !fx) ? 'Rows' : 'Clean rows'], ['json', hl ? 'JSON' : 'onResults'], ['code', 'Code for this setup']].slice(0, hl ? 2 : 3).map((x, i) => ({ t: x[1], on: i === tab ? 'true' : 'false', pick: () => this.setState({ dmrt: i }) })),
      dmRows: tab === 0 && shown, dmJson: tab === 1 && shown, dmCode: tab === 2 && !hl, dmCodeH: tab === 2 && hl, dmHAll: lines(hall.map((x) => x[1])),
      dmOHead: [ID[1], NU[1], DT[1], SE[1], EM[1]].map((h) => ({ t: h })),
      dmOGrid: [].concat.apply([], pv.map((x) => x.r.map((v, ci) => ({ t: show(v, ci), cls: 'dmc' + (v === null ? ' nil' : x.e.indexOf(ci) >= 0 ? ' err' : '') })))),
      dmOCap: fx || bi === 0 ? 'First 4 of ' + outN + ' rows, formatted for reading. "TBD" was cleared, the email corrected and the 3 repeated rows deleted. Your code gets the raw values: see the next tab.' : bi === 1 ? 'First 2 of ' + outN + ' rows, formatted for reading. The ' + SX.badrows + ' rows with errors were left out, including 3 of the 5 sample rows above. Your code gets the raw values: see the next tab.' : 'First 5 of ' + outN + ' rows. Rows with errors come through, and each error is listed in metadata for your code to handle.',
      dmOut: lines(jsonOf(pv.filter((x) => !x.e.length).map((x) => x.r), outN)), dmOutL: hl ? 'JSON at the presigned URL' : 'onResults(rows, metadata)',
      dmFwTabs: FW.map((f, i) => ({ t: f[0], on: i === fi ? 'true' : 'false', pick: () => this.setState({ dmfw: i }) })),
      dmInstall: fw[1], dmCodeL: lines(code), dmDoc: fw[3], dmDocL: fw[4],
      dmCopyC: copy(code.join('\n'), 'dmcc'), dmCopyCL: s.dmcc ? 'Copied' : 'Copy code', dmCopyI: copy(fw[1], 'dmci'), dmCopyIL: s.dmci ? 'Copied' : 'Copy',
      dmCodeNote: 'Matches the settings you picked above',
      dmReset: () => this.setState({ dmr: false, dmrt: undefined, dmhs: 0, dmfx: false, res: null }),
      dmBF: curF.map((f, i) => ({ n: String(i + 1), l: f.label, k: f.key, ty: f.type, tyOpts: TYPES.filter((t) => t[0] !== 'select' || f.type === 'select' || (f.selectOptions && f.selectOptions.length)).map((t) => ({ v: t[0], t: t[1] + (t[0] === 'select' && f.selectOptions ? ', ' + f.selectOptions.length + ' options' : '') })), req: f.required ? 'true' : 'false', uni: f.unique ? 'true' : 'false', fr: () => setF(i, { required: !f.required }), fu: () => setF(i, { unique: !f.unique }), setL: (v) => setF(i, { label: v }), setK: (v) => setF(i, { key: v.replace(/[^A-Za-z0-9_]/g, '_') }), setTy: (v) => setF(i, { type: v }), del: curF.length > 1 ? () => setF(i, null) : null })),
      dmFields: curF, dmImportId: IDN, dmIndustry: IV[di], dmIndustryName: d[0],
      dmBFFrom: s.dmcf ? 'Your fields, started from the ' + d[1] + ' fields' : 'Starting from the ' + d[1] + ' fields', dmBAdd: () => { const n = curF.filter((f) => /^new_field_\d+$/.test(f.key)).length + 1; this.setState({ dmcf: curF.concat([{ label: 'New field ' + n, key: 'new_field_' + n, type: 'string', required: false, unique: false }]), res: null, dmr: false }); }, dmBRun: () => { this.setState({ dmode: 0, dmr: false, dmhs: 0, dmfx: false, dmrt: undefined, res: null }); this.hooks.open('your fields'); }, dmBShare: () => { this.hooks.share(curF); this.setState({ dmbs: true }); setTimeout(() => this.setState({ dmbs: false }), 2000); }, dmBShareL: s.dmbs ? 'Link copied' : 'Copy share link', dmBReset: s.dmcf ? () => this.setState({ dmcf: null, res: null, dmr: false }) : null,
      dmMore: [['Hooks', 'Your own rules, in your own code. Check a value against your database, fill a field from two others, or warn on anything over a limit.', D + '/reference/hooks'],
        ['Custom steps', 'Add your own screen inside the import, after header selection or column matching.', D + '/guides/custom-steps'],
        ['PDF and other files', 'CSV, TSV, Excel and XML work out of the box. A custom file parser opens the importer to PDF or any other format.', D + '/reference/custom-file-parsers'],
        ['Check against your own data', 'Validate a value against your database while your user is still on the review screen.', D + '/guides/validate-external-data'],
        ['Rules across rows', 'Catch what a single cell cannot show, such as a total that does not add up across rows.', D + '/guides/validate-multiple-rows'],
        ['Bring your own AI', 'Run column matching and transformations on your own OpenAI, Anthropic, Amazon Bedrock or Google Gemini key, or turn AI off.', D + '/guides/bring-your-own-ai'],
        ['Bring your own storage', 'Keep imported files in your own bucket.', D + '/guides/bring-your-own-storage'],
        ['Webhooks', 'Your systems hear about every finished import.', D + '/reference/webhooks'],
        ['User events', 'Know when your user clicks a button inside the importer, and react in your own app.', D + '/reference/on-user-event'],
        ['Save and resume', 'A user who leaves halfway comes back to the same step with their work kept.', D + '/guides/saving-progress'],
        ['Your look, your words', 'Colors, fonts, corners and 34 languages. No Dromo branding.', D + '/reference/settings/style-overrides'],
        ['Schema Studio', 'Build and save schemas in the dashboard and load them by ID.', D + '/guides/schema-builder']].map((x, i) => ({ n: String(i + 1), t: x[0], d: x[1], url: x[2] }))
    };
    if (RR) Object.assign(V, this.realVals(RR, d, show, lines, fmt, usd));
    return V;
  }

  // Results of a real import: onResults rows and metadata, collected in DemoPage.tsx.
  // rr: { rows, inN, errRows, errors, matched, fields, bi, own }
  realVals(rr, d, show, lines, fmt, usd) {
    const F = rr.fields, outN = rr.rows.length, errN = rr.errRows.length;
    const money = (v) => { const n = Number(v); return isNaN(n) ? String(v) : '$' + fmt(n.toFixed(2)); };
    const cell = (f, v) => {
      if (v === null || v === undefined || v === '') return '(empty)';
      if (f.type === 'usd') return typeof v === 'number' || /^-?\d+(\.\d+)?$/.test(String(v)) ? money(v) : String(v);
      if (f.type === 'number') return typeof v === 'number' ? fmt(v) : String(v);
      if (f.type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? usd(String(v)) : String(v);
      if (f.type === 'select') { const o = (f.selectOptions || []).find((x) => x.value === v); return o ? o.label : String(v); }
      if (f.type === 'checkbox') return v === true ? 'Yes' : v === false ? 'No' : String(v);
      return typeof v === 'object' ? JSON.stringify(v) : String(v);
    };
    const keep = rr.bi === 2, shownN = Math.min(keep ? 5 : 4, outN);
    const errAt = (ri, key) => rr.errors.some((e) => e.rowIndex === ri && e.fieldKey === key);
    const js = (v) => v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(v);
    const json = ['['].concat([].concat.apply([], rr.rows.slice(0, 2).map((r, ri) => ['  {'].concat(F.map((f, i) => '    "' + f.key + '": ' + js(r[f.key]) + (i < F.length - 1 ? ',' : ''))).concat([ri < Math.min(2, outN) - 1 || outN > 2 ? '  },' : '  }'])))).concat(outN > 2 ? ['  // ' + (outN - 2) + (outN === 3 ? ' more row' : ' more rows'), ']'] : [']']);
    const file = rr.own ? 'your file' : d[3];
    return {
      dmSum: [].concat(rr.inN ? [['In', rr.inN + ' rows']] : [], [['Matched', rr.matched + ' of ' + F.length + ' columns']],
        rr.bi === 1 ? [['Left out', errN + ' rows with errors'], ['Out', outN + ' clean rows']] : keep ? [['Kept with errors', errN + ' rows'], ['Out', outN + ' rows']] : [['Out', outN + ' clean rows']]).map((x) => ({ k: x[0], v: x[1] })),
      dmOHead: F.map((f) => ({ t: f.label })), dmOCols: F.length,
      dmOGrid: [].concat.apply([], rr.rows.slice(0, shownN).map((r, ri) => F.map((f) => { const v = r[f.key]; return { t: cell(f, v), cls: 'dmc' + (v === null || v === undefined || v === '' ? ' nil' : errAt(ri, f.key) ? ' err' : '') }; }))),
      dmOCap: outN === 0 ? 'No rows came through.' : 'First ' + shownN + ' of ' + outN + ' rows, formatted for reading.' + (rr.bi === 1 && errN ? ' The ' + errN + ' rows with errors were left out.' : keep ? ' Rows with errors come through, and each error is listed in metadata for your code to handle.' : '') + ' Your code gets the raw values: see the next tab.',
      dmOut: lines(json),
      dmF: '("' + file + '", ' + d[1] + ')  → ' + outN + (keep ? ' rows' : ' clean rows'),
    };
  }
}

