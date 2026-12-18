// Page logic for the live demo: state in, view values out. Ported from the design handoff, second
// version (03_source/demo_logic.js). Every string, number and code sample on the page is produced
// here. Changes from the design:
// - the importer is the real DromoUploader (see DemoPage.tsx), so the mock importer's values and
//   its translations are gone; importer() builds the real fields, settings and hooks instead
// - results come from the real onResults data when there is a run (realVals)
// - Your fields is editable (dmcf), and the code sample and the importer follow it
// - the setup link is built from and parsed back into the page state (parseSetup)
// Headless mode stays scripted: nothing is sent.
import DD from './demoData.json';

// Industry link values, in page order.
export const LK = DD.map((x) => x.link);
export const DEFAULT_INDUSTRY = 3;

// One switch can need or rule out another.
const NEED = { prm: ['ai'], manonly: ['manual', 'add'], tmplurl: ['tmpl'], cfirst: ['custom'], hook: ['full'], resume: ['full'] };
const DROP = { ai: ['prm'], manual: ['manonly'], add: ['manonly'], tmpl: ['tmplurl'], custom: ['cfirst'], full: ['hook', 'resume'] };
const EITHER = { pre: ['idata'], idata: ['pre'] };
// Switches the page shows in the code sample only: the importer stays as it is.
export const CODE_ONLY = ['delim', 'xml', 'bfin', 'parser', 'full', 'hook', 'resume'];

/** Turns switch k on or off in the overrides T, with the switches it needs or rules out. */
export const setSwitch = (T, k, val) => {
  const c = Object.assign({}, T);
  c[k] = val;
  if (val) {
    (NEED[k] || []).forEach((x) => { c[x] = true; });
    (EITHER[k] || []).forEach((x) => { c[x] = false; });
  } else (DROP[k] || []).forEach((x) => { c[x] = false; });
  return c;
};

const BAD = [['Block', 'BLOCK_SUBMIT', 'Your user has to fix every flagged row before Finish.'], ['Remove rows', 'REMOVE_INVALID_ROWS', 'Rows that still have errors are left out of the results.'], ['Keep rows', 'INCLUDE_INVALID_ROWS', 'Rows come through with their errors listed in metadata.']];
const ROWS_LINK = ['block', '', 'keep'];
const LOC = [['English', 'en'], ['Español', 'es'], ['Français', 'fr'], ['Deutsch', 'de'], ['Português', 'pt'], ['Italiano', 'it'], ['Nederlands', 'nl'], ['Polski', 'pl'], ['日本語', 'ja'], ['한국어', 'ko'], ['中文', 'zh_CN'], ['हिन्दी', 'hi']];
const LOOK_LINK = ['', 'brand', 'dark', 'minimal'];
export const BRAND_DEFAULT = '#0F766E';
const hex6 = (c) => (/^#?[0-9a-fA-F]{6}$/.test(String(c || '')) ? '#' + String(c).replace('#', '').toUpperCase() : null);

// Field types the page offers under Your fields: [type, label in the editor].
export const TYPES = [['string', 'string'], ['email', 'email'], ['phone-number', 'phone number (US)'], ['us-zip-code', 'US ZIP code'], ['date', 'date'], ['usd', 'number (USD)'], ['integer', 'number (whole, 0 or more)'], ['number', 'number'], ['url', 'URL'], ['checkbox', 'checkbox'], ['select', 'select'], ['multi-select', 'multi-select']];
// The type each kind of column in the sample files is imported as.
const KT = { id: 'string', text: 'string', email: 'email', phone: 'phone-number', zip: 'us-zip-code', date: 'date', money: 'usd', int: 'integer', select: 'select', multi: 'multi-select', bool: 'checkbox' };
// What each type is on the real importer, and how the code sample writes it.
const IMP_TYPE = { email: 'email', 'phone-number': ['phone-number', { country: 'US', format: 'national' }], 'us-zip-code': 'us-zip-code', date: 'date', usd: ['number', 'usd'], integer: ['number', { preset: 'integer', min: 0 }], number: 'number', url: 'url', checkbox: 'checkbox', select: 'select', 'multi-select': 'multi-select' };
const CODE_TYPE = { email: '"email"', 'phone-number': '["phone-number", { country: "US", format: "national" }]', 'us-zip-code': '"us-zip-code"', date: '"date"', usd: '["number", "usd"]', integer: '["number", { preset: "integer", min: 0 }]', number: '"number"', url: '"url"', select: '"select"', 'multi-select': '"multi-select"', checkbox: '"checkbox"' };
const isSel = (t) => t === 'select' || t === 'multi-select';

// The live font for "Your own font". The code sample shows a placeholder URL instead.
const LIVE_FONT = { url: 'https://fonts.googleapis.com/css2?family=Lora:wght@400;600&display=swap', family: 'Lora' };
// "Check rows against your own records" checks against this fixed list, two IDs from the sample
// rows on the page. No API call.
const knownIds = (X, iID) => [X.rows[0][iID].r, X.rows[4][iID].r];

const today = () => { const t = new Date(); const p = (n) => String(n).padStart(2, '0'); return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); };

// The switches with their link ids and defaults, the same for every industry.
let SW = null;

export default class DemoLogic {
  constructor(setState, hooks) { this.setState = setState; this.hooks = hooks || {}; }

  track(name, props) { if (this.hooks.track) this.hooks.track(name, props); }

  // Where the page is served: for the setup link, the hosted sample file and the custom step page.
  site() {
    const s = this.hooks.site && this.hooks.site();
    return s || { origin: 'https://demo.dromo.io', base: '/', page: 'https://demo.dromo.io/' };
  }

  /** The switches: [[link id, on by default], ...]. */
  switches() {
    if (!SW) SW = this.dmVals({}).dmSwitches;
    return SW;
  }

  /** Reads a setup link (?industry=&on=&off=&rows=&lang=&look=&color=, and ?mode=headless) into page state. */
  parseSetup(search) {
    const q = new URLSearchParams(search || '');
    const o = {};
    const i = LK.indexOf(q.get('industry') || '');
    if (i >= 0) o.dmi = i;
    if (q.get('mode') === 'headless') o.dmode = 1;
    const ids = this.switches().map((x) => x[0]);
    const list = (k) => String(q.get(k) || '').split(',').map((x) => x.trim()).filter((x) => ids.indexOf(x) >= 0);
    let T = {};
    list('on').forEach((k) => { T = setSwitch(T, k, true); });
    list('off').forEach((k) => { T = setSwitch(T, k, false); });
    if (Object.keys(T).length) o.dmt = T;
    const r = ROWS_LINK.indexOf(q.get('rows') || '-');
    if (r >= 0) o.dmb = r;
    const l = LOC.findIndex((x) => x[1] === q.get('lang'));
    if (l > 0) o.dml = l;
    const t = LOOK_LINK.indexOf(q.get('look') || '-');
    if (t > 0) o.dmth = t;
    const c = hex6(q.get('color'));
    if (c && t === 1) o.dmbc = c;
    return o;
  }

  dmVals(s) {
    const tok = (ln) => (ln.trim().indexOf('//') === 0 || ln.trim().charAt(0) === '#') ? [{ t: ln, c: 'kcm' }] : ln.split(/("[^"]*")/).filter((x) => x !== '').map((x) => ({ t: x, c: x.charAt(0) === '"' ? 'kst' : '' }));
    const lines = (a) => a.map((ln, i) => ({ n: String(i + 1), tk: tok(ln === '' ? ' ' : ln) }));
    const copy = (txt, key) => () => { try { navigator.clipboard.writeText(txt); } catch (e) {} const o = {}; o[key] = true; this.setState(o); setTimeout(() => { const f = {}; f[key] = false; this.setState(f); }, 2000); };
    const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const q = (v) => '"' + v + '"';
    const site = this.site();
    // one entry per industry, from the design's sample file generator: fields, the first 5 rows of
    // the file with what Dromo does to each cell, 4 clean rows, counts
    const di = s.dmi === undefined ? DEFAULT_INDUSTRY : s.dmi, X = DD[di], F = X.fields, NF = F.length, R5 = X.rows;
    const d = [X.name, X.short, X.noun, X.file, X.title], SX = X.stats, IDN = X.idn;
    const fx1 = (kind) => F.findIndex((f) => f.kind === kind), iID = fx1('id'), iNU = fx1('money'), iDT = fx1('date'), iSE = fx1('select'), iEM = fx1('email'), iIN = fx1('int'), iMU = fx1('multi'), iPH = fx1('phone'), iZP = fx1('zip'), iBO = fx1('bool');
    const role = (i) => [F[i].h, F[i].l, F[i].k];
    const ID = role(iID), NU = role(iNU), DT = role(iDT), EM = role(iEM), SE = role(iSE).concat([F[iSE].opts.map((o) => o[0]), X.pairs.map((p) => p[0])]);
    // an example of a cell Dromo changed in a column, from the rows on screen
    const exLof = (cs) => cs.find((c) => c.r.indexOf(',') > -1) || cs[0];
    const ex = (i) => { const c = R5.map((r) => r[i]).filter((c) => c.s === 'fix'); return c.length ? c : [{ r: '', d: '' }]; };
    const exL = exLof(ex(iMU));
    const MC = (() => { const pref = [iNU, iDT, iPH].map((k) => F[k]); const diff = F.filter((f) => f.h.toLowerCase() !== f.l.toLowerCase()); const out = pref.filter((f) => diff.indexOf(f) > -1); diff.forEach((f) => { if (out.length < 3 && out.indexOf(f) < 0) out.push(f); }); return out.length ? out : pref; })();
    const CP = X.comp, P2 = [X.pairs[0]].concat(X.pairs.filter((p) => p[1] !== X.pairs[0][1]).slice(0, 1));
    const TPL = slug(d[2]).replace(/_/g, '-');
    const hl = s.dmode === 1, own = !!s.dmo && !hl;

    // [id, title, setting shown, description, where the line goes, line when changed, on by default]
    const FEAT = [['Upload', [
        ['multi', 'Several files at once', 'allowMultiUploads', 'Combine files into one import. Each row keeps its file name.', 'top', 'allowMultiUploads: true,', false],
        ['manual', 'Type or paste rows', 'manualInputDisabled', 'Your user can paste or type rows with no file at all.', 'top', 'manualInputDisabled: true,', true],
        ['manonly', 'Typing only, no file', 'manualInputOnly', 'Hide the drop zone and open on an empty table to fill in.', 'top', 'manualInputOnly: true,', false],
        ['tmpl', 'Template download', 'templateDownloadFilename', 'A template built from your fields, offered on the upload screen.', 'top', 'templateDownloadFilename: "' + TPL + '-template",', true],
        ['tmplurl', 'Your own template file', 'uploadStep.templateDownloadOverrideURL', 'The template button hands out your file, with your notes and example rows.', 'up', 'templateDownloadOverrideURL: "https://your-app.com/' + TPL + '-template.xlsx",', false],
        ['help', 'Your own help text', 'uploadStep.helpText', 'Tell your user which export to bring. Plain text or HTML.', 'up', 'helpText: "Export your ' + d[2] + ', then drop the file here.",', true],
        ['pre', 'Skip the upload screen', 'initialFile', 'Hand Dromo a file from your own code and open on the next step.', 'top', 'initialFile: myFile, // a File from your own input', false],
        ['idata', 'Start from rows in your app', 'initialData', 'Open the importer on data you already hold, with no file at all.', 'top', 'initialData: rowsFromYourApp, // objects keyed by your field keys', false],
        ['sheet', 'Pick the sheet for them', 'uploadStep.sheetOverride', 'A workbook with several sheets opens on the one you name.', 'up', 'sheetOverride: "Data",', false],
        ['delim', 'Set the delimiter', 'delimiter', 'Dromo detects the delimiter. Set it when you already know it, such as a pipe.', 'top', 'delimiter: "|",', false],
        ['xml', 'Shape XML files', 'xmlParsingOptions', 'Say which XML tags repeat and what each one is called as a column.', 'top', ['xmlParsingOptions: {', '  forceArrayTags: ["' + slug(d[2]).replace(/ies$/, 'y').replace(/s$/, '') + '"],', '  headerAlias: { ' + EM[2] + ': "' + EM[1] + '" },', '},'], false]]],
      ['Column matching', [
        ['fuzzy', 'Suggested matches', 'matchingStep.fuzzyMatchHeaders', 'Dromo suggests a match for each column. Off means exact names only.', 'ma', 'fuzzyMatchHeaders: false,', true],
        ['map', 'Remember column matches', 'autoMapHeaders', 'Later files for the same import map themselves. AI match suggestions need this on too.', 'top', 'autoMapHeaders: true,', false],
        ['schema', 'Ask about your fields only', 'matchingStep.matchToSchema', 'Skip the extra columns in a wide file and match just your fields.', 'ma', 'matchToSchema: true,', false],
        ['custom', 'Let users add columns', 'allowCustomFields', 'Your user can keep a column that is not in your schema.', 'top', 'allowCustomFields: true,', false],
        ['cfirst', 'Offer "add column" first', 'matchingStep.suggestCustomFirst', 'Put the add-a-column choice at the top of the match list.', 'ma', 'suggestCustomFirst: true,', false],
        ['unmap', 'Keep unmatched columns', 'passThroughUnmappedColumns', 'Columns nobody matched still reach your code, under $unmapped.', 'top', 'passThroughUnmappedColumns: true,', false],
        ['hdr', 'Preset the header row', 'matchingStep.headerRowOverride', 'You already know the header is on row 2. Tell Dromo and skip the question.', 'ma', 'headerRowOverride: 1,', false]]],
      ['Field rules', [
        ['alt', 'Your own column names', 'field.alternateMatches', 'The names this file uses are listed in the schema, so its columns match on their own. Off: Dromo suggests matches and your user confirms them.', 'fld', '', true],
        ['exact', 'Exact option names only', 'select: exactMatchOnly', 'No suggested matches for options. Only your labels, values and alternate names count.', 'fld', '', false],
        ['desc', 'Hints on fields', 'field.description', 'A ? beside each field that explains what belongs in it.', 'fld', '', true],
        ['reqmap', 'A column that must be matched', 'field.requireMapping', 'Your user cannot move on until this field has a column.', 'fld', '', true],
        ['m2o', 'Several columns into one field', 'field.manyToOne', 'Two email columns in the file can both feed one field.', 'fld', '', false],
        ['reqw', 'Required only when another is filled', 'validate: "require_with"', 'One of the built-in rules: required, unique, regex, length and more.', 'fld', '', false],
        ['hid', 'A field your code fills', 'field.hidden', 'Never shown to your user. A hook sets it and it arrives in the results.', 'fld', '', false]]],
      ['Fixing and review', [
        ['ai', 'AI Transform Data', 'reviewStep.enableUserTransformations', 'Your user types a change in plain words. Dromo shows it before applying.', 're', 'enableUserTransformations: true,', false],
        ['prm', 'Your own suggested prompts', 'reviewStep.transformDataPrompts', 'Put your own one-click prompts in the Transform Data window.', 're', 'transformDataPrompts: ["Fill blank ' + SE[1] + ' cells with ' + SE[3][0] + '"],', false],
        ['nav', 'Error Navigator', 'reviewStep.enableNavigatingErrors', 'Step through each error with Previous and Next.', 're', 'enableNavigatingErrors: true,', true],
        ['hl', 'Show what Dromo changed', 'reviewStep.highlightAutoFixes', 'Highlight every cell Dromo fixed so your user can check it.', 're', 'highlightAutoFixes: true,', true],
        ['add', 'Adding rows', 'reviewStep.allowAddingRows', 'Your user can add rows on the review screen.', 're', 'allowAddingRows: false,', true],
        ['rem', 'Removing rows', 'reviewStep.allowRemovingRows', 'Your user can delete rows on the review screen.', 're', 'allowRemovingRows: false,', true],
        ['skip', 'Skip the bulk fix step', 'skipBulkFixStep', 'Go from matching straight to review.', 'top', 'skipBulkFixStep: true,', false],
        ['empty', 'Block an empty import', 'allowEmptySubmit', 'Finish stays off when no rows would be sent.', 'top', 'allowEmptySubmit: false,', false]]],
      ['Your own code', [
        ['chook', 'Clean a whole column', 'columnHooks', 'Your function runs once on a column. Here it trims and lowercases every email.', 'prop', '', false],
        ['rhook', 'Check every row', 'rowHooks', 'Your function runs on each row and again when it is edited. Here it warns on a large amount.', 'prop', '', false],
        ['bhook', 'Check rows against your own records', 'bulkRowHooks', 'One call with all the rows, so you can ask your own API what already exists.', 'prop', '', false],
        ['shook', 'Add a field after upload', 'stepHooks: UPLOAD_STEP', 'Look at the file, then add or remove fields before matching starts.', 'prop', '', false],
        ['confirm', 'Your own confirm message', 'stepHooks: REVIEW_STEP_PRE_SUBMIT', 'Say what the import will do before your user confirms, with your own button text.', 'prop', '', false],
        ['bfin', 'Stop an import at the end', 'beforeFinish', 'Your code gets the last word. Return a message and the user stays on review.', 'prop', '', false],
        ['cstep', 'Add your own step', 'customSteps', 'Your own screen inside the importer, after any of three steps.', 'prop', '', false],
        ['parser', 'PDF and other formats', 'fileParsers', 'CSV, TSV, Excel and XML work as is. Your parser opens the importer to anything else.', 'prop', '', false],
        ['uev', 'Hear every button click', 'onUserEvent', 'Send importer clicks to your own analytics.', 'prop', '', false]]],
      ['Words and labels', [
        ['title', 'Your own title', 'title', 'Replace "Add ' + IDN + '" at the top of the importer.', 'top', 'title: "Import your ' + d[2] + '",', true],
        ['textui', 'Rename the steps', 'textOverrides.ui', 'Your own step names, titles and subtitles.', 'txt', '', false],
        ['helpall', 'Help text on every step', 'matchingStep.helpText, matchValuesStep.helpText, reviewStep.helpText', 'Guidance on matching, bulk fix and review, not only on upload.', 'hlp', '', false],
        ['proc', 'A message while your checks run', 'reviewStep.processingText', 'Shown while your hooks run before review.', 're', 'processingText: "Checking your ' + d[2] + ' against your account.",', false]]],
      ['Data and delivery', [
        ['full', 'Keep imports in your Dromo dashboard', 'backendSyncMode: "FULL_DATA"', 'Private Mode is the default. Turn this on in your own app to see each import and its file in the dashboard.', 'sync', '', false],
        ['hook', 'Send results to your webhook', 'webhookUrl', 'Your systems hear about every finished import. Needs imports kept.', 'top', 'webhookUrl: "https://your-app.com/hooks/dromo",', false],
        ['resume', 'Save and resume', 'savePartialSession', 'A user who leaves halfway comes back to the same step. Needs imports kept.', 'top', 'savePartialSession: true,', false],
        ['meta', 'Tag the import with your own IDs', 'importMetadata', 'Your record IDs travel with the import and come back in the results.', 'top', 'importMetadata: { accountId: "acct_123", batch: "december" },', false]]]];
    const LOOKF = [['foot', 'Buttons pinned to the bottom', 'styleOverrides.global.actionBarPosition', 'Back and the main button stay in a bar at the foot of the importer.', 'actionBarPosition: "footer",'],
      ['tbar', 'Toolbar on its own row', 'styleOverrides.global.toolbarPosition', 'Search, filters and export sit under the step title.', 'toolbarPosition: "belowHeader",'],
      ['font', 'Your own font', 'styleOverrides.global.customFontURL', 'Load your brand font into the importer.', ['customFontURL: "https://your-app.com/fonts/brand.woff2",', 'customFontFamily: "Brand Sans",']],
      ['sq', 'Square corners', 'styleOverrides.global.borderRadius', 'Match the corner radius of your own product.', 'borderRadius: "0px",']];
    const ALLF = [].concat.apply([], FEAT.map((g) => g[1])).concat(LOOKF.map((x) => [x[0], x[1], x[2], x[3], 'sty', x[4], false]));
    const T = s.dmt || {}, on = (k) => { const f = ALLF.find((x) => x[0] === k); return T[k] === undefined ? !!(f && f[6]) : !!T[k]; };
    const flip = (k) => () => {
      const f = ALLF.find((x) => x[0] === k), val = !on(k);
      this.track('demo_setting_changed', { setting: f[2], value: val });
      this.setState({ dmt: setSwitch(T, k, val), dmlk: false });
    };
    const flat = (a) => [].concat.apply([], a.map((x) => Array.isArray(x) ? x : [x]));
    // switches that start on and whose code line is the setting itself: the line shows while they are on
    const POS = ['tmpl', 'help', 'title', 'nav', 'hl'];
    const changed = (g) => flat(ALLF.filter((f) => f[4] === g && (POS.indexOf(f[0]) >= 0 ? on(f[0]) : on(f[0]) !== f[6])).map((f) => f[5]));
    const isCh = (f) => on(f[0]) !== f[6];
    const gi = s.dmg === undefined ? -1 : s.dmg;
    const bi = s.dmb === undefined ? 1 : s.dmb;
    const li = s.dml || 0;
    const brand = hex6(s.dmbc) || BRAND_DEFAULT;
    const TH = [['Dromo', '#0052CC'], ['Your brand', brand], ['Dark', '#3b82f6'], ['Minimal', '#000000']];
    const ti = s.dmth || 0;

    // Your fields: the industry's 12 fields, or the visitor's own (dmcf)
    const DEFV = (f) => ({ required: f.kind === 'id' || f.kind === 'email' || f.kind === 'select', unique: f.kind === 'id' || f.kind === 'email' });
    const baseF = F.map((f) => Object.assign({ label: f.l, key: f.k, type: KT[f.kind], kind: f.kind }, DEFV(f), f.opts ? { selectOptions: f.opts.map((o) => Object.assign({ label: o[0], value: o[1] }, o[2].length ? { alternateMatches: o[2] } : {})) } : {}));
    const curF = s.dmcf || baseF;
    // the header each sample column carries in the file, by field key: listed as an alternate name so the column matches on its own
    const HK = {}; F.forEach((f) => { HK[f.k] = f.h; });
    // what each sample field starts with, by key: a hint, and for the ID a format rule
    const DK = {}, RXK = {}; F.forEach((f) => { if (f.d) DK[f.k] = f.d; if (f.rx) RXK[f.k] = f.rx; });
    const DATE_HINT = 'Dates like 7/10/26 or 2026-07-10.';
    const descOf = (f, i) => on('desc') ? (DK[f.key] || (i === rDT ? DATE_HINT : '')) : '';
    const uniqOf = (f) => f.type === 'email' ? 'unique_case_insensitive' : 'unique';
    const altOf = (f) => on('alt') && HK[f.key] && HK[f.key].toLowerCase() !== String(f.label).toLowerCase() ? HK[f.key] : '';
    // the field each field rule switch works on: by its kind, or for a field without one, by type
    const roleIn = (kind, type) => { let i = curF.findIndex((f) => f.kind === kind); if (i < 0 && type) i = curF.findIndex((f) => !f.kind && f.type === type); return i; };
    const rID = (() => { const i = roleIn('id'); if (i >= 0) return i; const u = curF.findIndex((f) => !f.kind && f.unique); return u >= 0 ? u : curF.length ? 0 : -1; })();
    const rNU = roleIn('money', 'usd'), rDT = roleIn('date', 'date'), rSE = roleIn('select', 'select'), rEM = roleIn('email', 'email');
    const keyAt = (i) => (i >= 0 ? curF[i].key : null);
    const nuK = keyAt(rNU), idK = keyAt(rID), emK = keyAt(rEM);
    // the computed field needs both of its source fields
    const ia = curF.findIndex((f) => f.key === CP.a), ib = curF.findIndex((f) => f.key === CP.b);
    const compOk = ia >= 0 && ib >= 0;
    const compAfter = compOk ? (CP.kind === 'concat' ? CP.b : curF[Math.max(ia, ib)].key) : '';
    const setF = (i, o) => { const c = curF.map((f) => Object.assign({}, f)); if (o === null) c.splice(i, 1); else Object.assign(c[i], o); this.setState({ dmcf: c, res: null }); };

    // the code sample
    const val = (f, ex2) => { const v = [].concat(f.required ? ['{ validate: "required" }'] : [], f.unique ? ['{ validate: "' + uniqOf(f) + '" }'] : [], RXK[f.key] ? ['{ validate: "regex_match", regex: "' + RXK[f.key][0].replace(/\\/g, '\\\\') + '", errorMessage: "' + RXK[f.key][1] + '" }'] : [], ex2 || []); return v.length ? ', validators: [' + v.join(', ') + ']' : ''; };
    const hasOpts = (f) => isSel(f.type) && f.selectOptions && f.selectOptions.length;
    const fieldLines = (ind) => [].concat.apply([], curF.map((f, i) => {
      const t = f.type === 'select' && i === rSE && on('exact') ? '["select", { exactMatchOnly: true }]' : CODE_TYPE[f.type];
      const head = '  { label: "' + f.label + '", key: "' + f.key + '"' + (t ? ', type: ' + t : '') + (i === rID && on('reqmap') ? ', requireMapping: true' : '') + (altOf(f) ? ', alternateMatches: ["' + altOf(f) + '"]' : '') + (descOf(f, i) ? ', description: "' + descOf(f, i) + '"' : '') + (i === rEM && on('m2o') ? ', manyToOne: true' : '') + val(f, i === rNU && on('reqw') && rDT >= 0 ? ['{ validate: "require_with", fields: ["' + curF[rDT].key + '"] }'] : []);
      return hasOpts(f) ? [head + ','].concat([ind + 'selectOptions: ['], f.selectOptions.map((o) => ind + '  { label: "' + o.label + '", value: "' + o.value + '"' + (o.alternateMatches && o.alternateMatches.length ? ', alternateMatches: [' + o.alternateMatches.map(q).join(', ') + ']' : '') + ' },'), [ind + '] },']) : [head + ' },'];
    })).concat(on('hid') ? ['  { label: "Import batch", key: "import_batch", hidden: true }, // set by your hook'] : []);
    const HLP = { ma: 'helpText: "Match each column to one of your fields.",', mv: 'helpText: "Pick the option each value belongs to.",', re: 'helpText: "Fix the cells marked in red, then finish.",' };
    const blk = (ind, name, g) => { const c = changed(g).concat(on('helpall') && HLP[g] ? [HLP[g]] : []); return c.length ? [ind + name + ': {'].concat(c.map((x) => ind + '  ' + x)).concat([ind + '},']) : []; };
    const THG = { 2: ['backgroundColor: "#1a1a1a",', 'textColor: "#e5e7eb",'], 3: ['backgroundColor: "#F3F4F6",', 'textColor: "#1F2937",'] };
    const THB = { 1: 'primaryButton: { backgroundColor: "' + brand + '" },', 2: 'primaryButton: { backgroundColor: "#3b82f6", textColor: "#ffffff" },', 3: 'primaryButton: { backgroundColor: "#000000", textColor: "#FFFFFF" },' };
    const styL = (ind) => { const g = (THG[ti] || []).concat(changed('sty')); const o = (g.length ? ['global: {'].concat(g.map((x) => '  ' + x), ['},']) : []).concat(THB[ti] ? [THB[ti]] : []); return o.length ? [ind + 'styleOverrides: {'].concat(o.map((x) => ind + '  ' + x), [ind + '},']) : []; };
    const sync = on('full') ? 'FULL_DATA' : on('map') ? 'MAPPINGS_ONLY' : '';
    const setLines = (ind) => [ind + 'importIdentifier: "' + IDN + '",', ind + 'developmentMode: true, // test imports; remove for production'].concat(sync ? [ind + 'backendSyncMode: "' + sync + '",'] : []).concat(changed('top').map((x) => ind + x)).concat([ind + 'invalidDataBehavior: "' + BAD[bi][1] + '",']).concat(li ? [ind + 'locale: "' + LOC[li][1] + '",'] : []).concat(blk(ind, 'uploadStep', 'up'), blk(ind, 'matchingStep', 'ma'), blk(ind, 'matchValuesStep', 'mv'), blk(ind, 'reviewStep', 're')).concat(on('textui') ? [ind + 'textOverrides: {', ind + '  ui: {', ind + '    STEP_UPLOAD: "Choose file",', ind + '    STEP_REVIEW: "Check and submit",', ind + '    COLUMN_MATCH_SUBTITLE: "Match each column to one of your fields",', ind + '  },', ind + '},'] : []).concat(styL(ind));
    // hooks and other things passed beside settings. Every schema starts with one computed field.
    const BASEROW = CP.kind === 'concat' ? ['(record) => {', '  record.row.' + CP.k + '.value = record.row.' + CP.a + '.value + " " + record.row.' + CP.b + '.value;', '  return record;', '}'] : ['(record) => {', '  record.row.' + CP.k + '.value = Number(record.row.' + CP.a + '.resultValue) * Number(record.row.' + CP.b + '.resultValue);', '  return record;', '}'];
    const BASESTEP = ['(instance) => instance.addField({ label: "' + CP.l + '", key: "' + CP.k + '", readOnly: true }, { after: "' + compAfter + '" })'];
    const BODY = {
      chook: ['(values) => values.map((v) => ({ index: v.index, value: v.value.trim().toLowerCase() }))'],
      rhook: ['(record) => {', '  if (Number(record.row.' + nuK + '.resultValue) > 100000)', '    record.row.' + nuK + '.info = [{ message: "Unusually large. Please check.", level: "warning" }];', '  return record;', '}'],
      bhook: ['async (records) => {', '  const known = await yourApi.existingIds(records.map((r) => r.row.' + idK + '.value));', '  return records.map((r) => {', '    if (known.has(r.row.' + idK + '.value))', '      r.row.' + idK + '.info = [{ message: "Already in your account", level: "error" }];', '    return r;', '  });', '}'],
      shook: ['(instance) => instance.addField({ label: "Region", key: "region" })'],
      confirm: ['(instance) => instance.setConfirmationMessage(', '  "<div>These ' + d[2] + ' will be added to your account.</div>",', '  { submitButtonText: "Add them", cancelButtonText: "Go back" }', ')'],
      bfin: ['(rows, metadata) => periodIsOpen() ? undefined : { cancel: true, message: "This period is closed." }'],
      cstep: ['{ id: "confirm", insertAfter: "SELECT_MATCH", label: "Confirm", url: "https://your-app.com/confirm-step.html" }'],
      parser: ['{ extensions: ["pdf"], parseFile: (buffer, fileName) => yourPdfToRows(buffer) }'],
      uev: ['(event) => analytics.track("importer_click", event)'] };
    // a hook that works on a field the visitor removed under Your fields is left out
    const okHook = (k) => on(k) && (k === 'rhook' ? !!nuK : k === 'bhook' ? !!idK : k === 'chook' ? !!emK : true);
    const wrap = (ind, pre, body, post) => body.map((l, i) => ind + (i === 0 ? pre : '') + l + (i === body.length - 1 ? post : ''));
    const stepL = (compOk ? [['base', 'REVIEW_STEP']] : []).concat([['shook', 'UPLOAD_STEP'], ['confirm', 'REVIEW_STEP_PRE_SUBMIT']].filter((x) => on(x[0])));
    const SB = (k) => k === 'base' ? BASESTEP : BODY[k];
    const rowL = (compOk ? [BASEROW] : []).concat(okHook('rhook') ? [BODY.rhook] : []);
    const many = (ind, bodies, ann) => [].concat.apply([], bodies.map((b) => wrap(ind, '', ann ? b.map(ann) : b, ',')));
    const propsReact = () => [].concat(
      rowL.length ? [].concat(['  rowHooks={['], many('    ', rowL), ['  ]}']) : [],
      stepL.length ? [].concat(['  stepHooks={['], [].concat.apply([], stepL.map((x) => wrap('    ', '{ type: "' + x[1] + '", callback: ', SB(x[0]), ' },'))), ['  ]}']) : [],
      okHook('chook') ? wrap('  ', 'columnHooks={[{ fieldName: "' + emK + '", callback: ', BODY.chook, ' }]}') : [],
      okHook('bhook') ? wrap('  ', 'bulkRowHooks={[', BODY.bhook, ']}') : [],
      on('bfin') ? wrap('  ', 'beforeFinish={', BODY.bfin, '}') : [],
      on('cstep') ? wrap('  ', 'customSteps={[', BODY.cstep, ']}') : [],
      on('parser') ? wrap('  ', 'fileParsers={[', BODY.parser, ']}') : [],
      on('uev') ? wrap('  ', 'onUserEvent={', BODY.uev, '}') : []);
    const propsJs = () => [].concat(
      [].concat.apply([], stepL.map((x) => wrap('', 'dromo.registerStepHook("' + x[1] + '", ', SB(x[0]), ');'))),
      [].concat.apply([], rowL.map((b) => wrap('', 'dromo.registerRowHook(', b, ');'))),
      okHook('chook') ? wrap('', 'dromo.registerColumnHook("' + emK + '", ', BODY.chook, ');') : [],
      okHook('bhook') ? wrap('', 'dromo.registerBulkRowHook(', BODY.bhook, ');') : [],
      on('bfin') ? wrap('', 'dromo.beforeFinish(', BODY.bfin, ');') : [],
      on('cstep') ? wrap('', 'dromo.registerCustomStep(', BODY.cstep, ');') : [],
      on('parser') ? wrap('', 'dromo.registerFileParser(', BODY.parser, ');') : [],
      on('uev') ? wrap('', 'dromo.onUserEvent(', BODY.uev, ');') : []);
    const ngIn = (rowL.length ? ['rowHooks'] : []).concat(stepL.length ? ['stepHooks'] : []).concat([['chook', 'columnHooks'], ['bhook', 'bulkRowHooks'], ['bfin', 'beforeFinish'], ['cstep', 'customSteps']].filter((x) => okHook(x[0])).map((x) => x[1]));
    const ngTpl = () => { const o = []; for (let i = 0; i < ngIn.length; i += 2) o.push('      ' + ngIn.slice(i, i + 2).map((n) => '[' + n + ']="' + n + '"').join(' ')); return o; };
    const ngA = (l) => l.replace('(record)', '(record: any)').replace('(instance)', '(instance: any)');
    const propsNg = () => [].concat(
      rowL.length ? [].concat(['  rowHooks = ['], many('    ', rowL, ngA), ['  ];']) : [],
      stepL.length ? [].concat(['  stepHooks = ['], [].concat.apply([], stepL.map((x) => wrap('    ', '{ type: "' + x[1] + '", callback: ', SB(x[0]).map(ngA), ' },'))), ['  ];']) : [],
      okHook('chook') ? wrap('  ', 'columnHooks = [{ fieldName: "' + emK + '", callback: ', BODY.chook.map((l) => l.replace('(values)', '(values: any[])').replace('(v)', '(v: any)')), ' }];') : [],
      okHook('bhook') ? wrap('  ', 'bulkRowHooks = [', BODY.bhook.map((l) => l.replace('(records)', '(records: any[])').replace(/\(r\)/g, '(r: any)')), '];') : [],
      on('bfin') ? wrap('  ', 'beforeFinish = ', BODY.bfin.map((l) => l.replace('(rows, metadata)', '(rows: any[], metadata: any)')), ';') : [],
      on('cstep') ? wrap('  ', 'customSteps = [', BODY.cstep, '];') : [],
      on('parser') || on('uev') ? ['  // ' + [on('parser') ? 'fileParsers' : '', on('uev') ? 'onUserEvent' : ''].filter(Boolean).join(' and ') + ': shown on the React and JavaScript tabs'] : []);
    const FW = [['React', 'npm install dromo-uploader-react', () => ['import DromoUploader from "dromo-uploader-react";', '', '<DromoUploader', '  licenseKey="YOUR_FRONTEND_LICENSE_KEY"', '  fields={['].concat(fieldLines('    ').map((l) => '  ' + l)).concat(['  ]}', '  settings={{'], setLines('    '), ['  }}', '  user={{ id: "user_123" }}', '  onResults={(rows, metadata) => saveRows(rows)}'], propsReact(), ['>', '  Import ' + d[2], '</DromoUploader>']), 'https://developer.dromo.io/getting-started/react', 'React quickstart'],
      ['Angular', 'npm install dromo-uploader-angular', () => ['// app.module.ts: add DromoUploaderModule to imports', 'import { DromoUploaderModule } from "dromo-uploader-angular";', '', '// my-uploader.component.ts', 'import { Component } from "@angular/core";', '', '@Component({', '  selector: "my-uploader",', '  template: `', '    <lib-dromo-uploader [licenseKey]="licenseKey" [fields]="fields"', '      [settings]="settings" [user]="user" [onResults]="onResults"' + (ngIn.length ? '' : '>')].concat(ngTpl().map((l, i, a) => l + (i === a.length - 1 ? '>' : '')), ['      Import ' + d[2], '    </lib-dromo-uploader>`,', '})', 'export class MyUploaderComponent {', '  licenseKey = "YOUR_FRONTEND_LICENSE_KEY";', '  user = { id: "user_123" };', '  onResults = (rows: any[], metadata: any) => this.saveRows(rows);', '  fields: any[] = ['].concat(fieldLines('      ').map((l) => '  ' + l)).concat(['  ];', '  settings: any = {'], setLines('    '), ['  };'], propsNg(), ['  saveRows(rows: any[]) { /* send to your API */ }', '}'])), 'https://developer.dromo.io/getting-started/angular', 'Angular quickstart'],
      ['JavaScript', 'npm install dromo-uploader-js', () => ['import DromoUploader from "dromo-uploader-js";', '', 'const dromo = new DromoUploader(', '  "YOUR_FRONTEND_LICENSE_KEY",', '  ['].concat(fieldLines('    ').map((l) => '  ' + l)).concat(['  ],', '  {'], setLines('    '), ['  },', '  { id: "user_123" }', ');', 'dromo.onResults((rows, metadata) => saveRows(rows));'], propsJs(), ['dromo.open();']), 'https://developer.dromo.io/getting-started/javascript', 'JavaScript quickstart']];
    const fi = s.dmfw || 0, fw = FW[fi], code = fw[2]();

    // the link to this exact setup: only what differs from the defaults
    const chF = ALLF.filter(isCh);
    const query = '?industry=' + LK[di] + (chF.some((f) => on(f[0])) ? '&on=' + chF.filter((f) => on(f[0])).map((f) => f[0]).join(',') : '') + (chF.some((f) => !on(f[0])) ? '&off=' + chF.filter((f) => !on(f[0])).map((f) => f[0]).join(',') : '') + (bi !== 1 ? '&rows=' + ROWS_LINK[bi] : '') + (li ? '&lang=' + LOC[li][1] : '') + (ti ? '&look=' + LOOK_LINK[ti] + (ti === 1 ? '&color=' + brand.slice(1) : '') : '');
    const linkUrl = site.page + query;
    const copyLink = () => { try { navigator.clipboard.writeText(linkUrl); } catch (e) {} this.track('demo_link_copied', { link: linkUrl }); this.setState({ dmlk: true }); setTimeout(() => this.setState({ dmlk: false }), 2000); };

    // the real importer: fields, settings and hooks, from the same switches the code sample shows
    const importer = () => {
      const fields = curF.map((f, i) => {
        const validators = [];
        if (f.required) validators.push({ validate: 'required' });
        if (f.unique) validators.push({ validate: uniqOf(f) });
        if (RXK[f.key]) validators.push({ validate: 'regex_match', regex: RXK[f.key][0], errorMessage: RXK[f.key][1] });
        if (i === rNU && on('reqw') && rDT >= 0) validators.push({ validate: 'require_with', fields: [curF[rDT].key] });
        const out = { label: f.label, key: f.key };
        const t = IMP_TYPE[f.type];
        if (t) out.type = f.type === 'select' && i === rSE && on('exact') ? ['select', { exactMatchOnly: true }] : t;
        if (validators.length) out.validators = validators;
        if (isSel(f.type)) out.selectOptions = (f.selectOptions || []).map((o) => Object.assign({ label: o.label, value: o.value }, o.alternateMatches && o.alternateMatches.length ? { alternateMatches: o.alternateMatches.slice() } : {}));
        if (i === rID && on('reqmap')) out.requireMapping = true;
        if (altOf(f)) out.alternateMatches = [altOf(f)];
        if (descOf(f, i)) out.description = descOf(f, i);
        if (i === rEM && on('m2o')) out.manyToOne = true;
        return out;
      }).concat(on('hid') ? [{ label: 'Import batch', key: 'import_batch', hidden: true }] : []);

      const st = { importIdentifier: IDN, developmentMode: false, backendSyncMode: on('map') ? 'MAPPINGS_ONLY' : 'DISABLED', invalidDataBehavior: BAD[bi][1] };
      if (on('multi')) st.allowMultiUploads = true;
      if (!on('manual')) st.manualInputDisabled = true;
      if (on('manonly')) st.manualInputOnly = true;
      if (on('tmpl')) st.templateDownloadFilename = TPL + '-template';
      // the first 5 rows of the sample file, as the file holds them, keyed by field key
      if (on('idata') && !own) st.initialData = R5.map((r) => { const o = {}; F.forEach((f, ci) => { if (curF.some((g) => g.key === f.k)) o[f.k] = r[ci].r; }); return o; });
      if (on('map')) st.autoMapHeaders = true;
      if (on('custom')) st.allowCustomFields = true;
      if (on('unmap')) st.passThroughUnmappedColumns = true;
      if (on('skip')) st.skipBulkFixStep = true;
      if (on('empty')) st.allowEmptySubmit = false;
      if (on('title')) st.title = 'Import your ' + d[2];
      if (on('meta')) st.importMetadata = { accountId: 'acct_123', batch: 'december' };
      if (on('textui')) st.textOverrides = { ui: { STEP_UPLOAD: 'Choose file', STEP_REVIEW: 'Check and submit', COLUMN_MATCH_SUBTITLE: 'Match each column to one of your fields' } };
      if (li) st.locale = LOC[li][1];
      const up = {};
      if (on('tmplurl')) up.templateDownloadOverrideURL = site.origin + site.base + 'samples/' + d[3];
      if (on('help')) up.helpText = 'Export your ' + d[2] + ', then drop the file here.';
      // the sample files have one sheet each, so this only applies to a visitor's own workbook
      if (on('sheet') && own) up.sheetOverride = 'Data';
      if (Object.keys(up).length) st.uploadStep = up;
      const ma = {};
      if (!on('fuzzy')) ma.fuzzyMatchHeaders = false;
      if (on('schema')) ma.matchToSchema = true;
      if (on('cfirst')) ma.suggestCustomFirst = true;
      if (on('hdr')) ma.headerRowOverride = 1;
      if (on('helpall')) ma.helpText = 'Match each column to one of your fields.';
      if (Object.keys(ma).length) st.matchingStep = ma;
      if (on('helpall')) st.matchValuesStep = { helpText: 'Pick the option each value belongs to.' };
      const re = {};
      if (on('ai')) re.enableUserTransformations = true;
      if (on('prm')) re.transformDataPrompts = ['Fill blank ' + SE[1] + ' cells with ' + SE[3][0]];
      if (on('nav')) re.enableNavigatingErrors = true;
      if (on('hl')) re.highlightAutoFixes = true;
      if (!on('add')) re.allowAddingRows = false;
      if (!on('rem')) re.allowRemovingRows = false;
      if (on('proc')) re.processingText = 'Checking your ' + d[2] + ' against your account.';
      if (on('helpall')) re.helpText = 'Fix the cells marked in red, then finish.';
      if (Object.keys(re).length) st.reviewStep = re;
      // the look and the look switches write into one styleOverrides.global
      const g = Object.assign({}, ti === 2 ? { backgroundColor: '#1a1a1a', textColor: '#e5e7eb' } : ti === 3 ? { backgroundColor: '#F3F4F6', textColor: '#1F2937' } : {});
      if (on('foot')) g.actionBarPosition = 'footer';
      if (on('tbar')) g.toolbarPosition = 'belowHeader';
      if (on('font')) { g.customFontURL = LIVE_FONT.url; g.customFontFamily = LIVE_FONT.family; }
      if (on('sq')) g.borderRadius = '0px';
      const so = {};
      if (Object.keys(g).length) so.global = g;
      if (ti === 1) so.primaryButton = { backgroundColor: brand };
      if (ti === 2) so.primaryButton = { backgroundColor: '#3b82f6', textColor: '#ffffff' };
      if (ti === 3) so.primaryButton = { backgroundColor: '#000000', textColor: '#FFFFFF' };
      if (Object.keys(so).length) st.styleOverrides = so;

      // hooks. None of them calls out of the page.
      const hk = { rowHooks: [], stepHooks: [], columnHooks: [], bulkRowHooks: [], customSteps: [], onUserEvent: null };
      const cell = (rec, k, v) => { rec.row[k] = Object.assign({}, rec.row[k], v); };
      const empty = (x) => x === null || x === undefined || String(x).trim() === '';
      if (compOk) {
        let added = false;
        hk.stepHooks.push({ type: 'REVIEW_STEP', callback: (instance) => { if (added) return undefined; added = true; return instance.addField({ label: CP.l, key: CP.k, readOnly: true }, { after: compAfter }); } });
        hk.rowHooks.push((record) => {
          const a = record.row[CP.a], b = record.row[CP.b];
          if (CP.kind === 'concat') {
            cell(record, CP.k, { value: [a && a.value, b && b.value].filter((x) => !empty(x)).map((x) => String(x).trim()).join(' ') });
          } else {
            const x = a && a.resultValue, y = b && b.resultValue, n = Number(x) * Number(y);
            cell(record, CP.k, { value: empty(x) || empty(y) || !isFinite(n) ? '' : Math.round(n * 100) / 100 });
          }
          return record;
        });
      }
      if (okHook('rhook')) hk.rowHooks.push((record) => { const c = record.row[nuK]; if (c && Number(c.resultValue) > 100000) cell(record, nuK, { info: [{ message: 'Unusually large. Please check.', level: 'warning' }] }); return record; });
      if (on('hid')) { const day = today(); hk.rowHooks.push((record) => { cell(record, 'import_batch', { value: day }); return record; }); }
      if (okHook('chook')) hk.columnHooks.push({ fieldName: emK, callback: (values) => values.map((v) => ({ index: v.index, value: empty(v.value) ? v.value : String(v.value).trim().toLowerCase() })) });
      if (okHook('bhook')) {
        const known = knownIds(X, iID);
        hk.bulkRowHooks.push((records) => records.map((r) => { const c = r.row[idK]; if (c && known.indexOf(c.value) >= 0) cell(r, idK, { info: [{ message: 'Already in your account', level: 'error' }] }); return r; }));
      }
      if (on('shook')) { let added = false; hk.stepHooks.push({ type: 'UPLOAD_STEP', callback: (instance) => { if (added) return undefined; added = true; return instance.addField({ label: 'Region', key: 'region' }); } }); }
      if (on('confirm')) hk.stepHooks.push({ type: 'REVIEW_STEP_PRE_SUBMIT', callback: (instance) => instance.setConfirmationMessage('<div>These ' + d[2] + ' will be added to your account.</div>', { submitButtonText: 'Add them', cancelButtonText: 'Go back' }) });
      if (on('cstep')) hk.customSteps.push({ id: 'confirm', insertAfter: 'SELECT_MATCH', label: 'Confirm', url: site.origin + site.base + 'custom-step-confirm.html' });
      // the page always listens to clicks for its step events; with this on it also logs each click
      if (on('uev')) hk.onUserEvent = (event) => { const p = (event && event.payload) || {}; console.info('Dromo importer click', { button: p.buttonName, step: p.step }); };
      return { fields, settings: st, hooks: hk };
    };
    const imp = importer();
    // the columns a real run brings back, for the results table
    const resultCols = curF.map((f) => ({ label: f.label, key: f.key, type: f.type, selectOptions: f.selectOptions })).concat(compOk ? [{ label: CP.l, key: CP.k, type: CP.kind === 'product' ? 'usd' : 'string' }] : [], on('shook') ? [{ label: 'Region', key: 'region', type: 'string' }] : [], on('hid') ? [{ label: 'Import batch', key: 'import_batch', type: 'date' }] : []);

    const RR = !hl && s.res ? s.res : null; // the real run's results, embedded mode
    const fx = !!s.dmfx;
    const shown = hl ? !!s.dmr && !(bi === 0 && !fx) : !!RR;
    const hs = s.dmhs || 0;
    const outN = fx || bi === 0 ? SX.out : bi === 1 ? SX.valid : SX.rows;
    const needs = bi === 0 && !fx;
    const hrun = () => { this.track('demo_headless_run', { industry: LK[di], outcome: needs ? 'needs_review' : 'successful' }); this.setState({ dmhs: 1, dmfx: false, dmr: false }); [2, 3, 4].forEach((n, i) => setTimeout(() => this.setState({ dmhs: n }), 900 * (i + 1))); };
    const API = 'https://app.dromo.io/api/v1/headless/imports/';
    const hset = bi === 1 ? [] : ['         "settings": {"invalidDataBehavior": "' + BAD[bi][1] + '"},'];
    const hall = [[1, '# 1. Create the import'], [1, '$ curl -X POST "' + API + '" \\'], [1, '    -H "Content-Type: application/json" \\'], [1, '    -H "X-Dromo-License-Key: YOUR_BACKEND_LICENSE_KEY" \\'], [1, '    -d \'{"schema_id": "YOUR_SCHEMA_ID",']].concat(hset.map((x) => [1, x]), [[1, '         "original_filename": "' + d[3] + '"}\''], [1, '{ "id": "911224fa-...", "status": "AWAITING_UPLOAD",'], [1, '  "upload": "https://..." }'], [1, ''],
      [2, '# 2. Upload the file to the "upload" URL'], [2, '$ curl -X PUT "https://..." --data-binary "@' + d[3] + '"'], [2, ''],
      [3, '# 3. Dromo runs it: header row, column matching, fixes, your hooks'], [3, '{ "status": "RUNNING" }'], [3, ''],
      [4, '# 4. Your webhook fires, or you ask for the status'], [4, '$ curl "' + API + '{id}/" \\'], [4, '    -H "X-Dromo-License-Key: YOUR_BACKEND_LICENSE_KEY"']], needs ? [[4, '{ "status": "NEEDS_REVIEW", "review_url": "https://..." }']] : [[4, '{ "status": "SUCCESSFUL" }'], [4, ''], [4, '# 5. Fetch the clean rows'], [4, '$ curl "' + API + '{id}/url/" \\'], [4, '    -H "X-Dromo-License-Key: YOUR_BACKEND_LICENSE_KEY"'], [4, '{ "presigned_url": "https://..." }'], [4, '# ' + outN + ' rows of JSON at that URL']]);
    const hterm = hall.filter((x) => x[0] <= hs).map((x) => x[1]);
    // the scripted headless results: the columns with the computed field, and the rows for each outcome
    const NC = NF + 1, OH = F.map((f) => f.l).concat([CP.l]);
    const jv = (v) => v === null ? 'null' : Array.isArray(v) ? '[' + v.map(q).join(', ') + ']' : typeof v === 'string' ? q(v) : String(v);
    const jsonOf = (rows, n) => ['['].concat([].concat.apply([], rows.slice(0, 2).map((r) => ['  {'].concat(r.cells.map((c, i) => '    "' + F[i].k + '": ' + jv(c.j) + ','), ['    "' + CP.k + '": ' + jv(r.comp[1])], ['  },'])))).concat(['  // ' + (n - 2) + ' more rows', ']']);
    const keep = bi === 2 && !fx;
    const pv = keep ? R5.map((r, ri) => ({ cells: r.map((c) => ({ d: c.s === 'bad' ? c.r : c.d, j: c.j, e: c.s === 'bad' })), comp: X.comp5[ri] })) : X.clean.map((r) => ({ cells: r.cells.map((c) => ({ d: c.d, j: c.j, e: false })), comp: r.comp }));
    const tab = hl ? (s.dmrt === 1 ? 1 : 0) : s.dmrt === undefined ? (RR ? 0 : 2) : s.dmrt;
    const D = 'https://developer.dromo.io';
    const clear = { dmr: false, dmrt: undefined, dmhs: 0, dmfx: false, res: null };
    const V = {
      dmSwitches: ALLF.map((f) => [f[0], f[6]]), dmOn: ALLF.reduce((o, f) => { o[f[0]] = on(f[0]); return o; }, {}),
      dmImpFields: imp.fields, dmSettings: imp.settings, dmHooks: imp.hooks, dmResultCols: resultCols,
      dmPreload: on('pre') && !own, dmFileName: d[3], dmComp: compOk ? { label: CP.l, key: CP.k } : null,
      dmModes: ['Embedded importer', 'Headless API'].map((t, i) => ({ t: t, on: i === (s.dmode || 0) ? 'true' : 'false', pick: () => this.setState(Object.assign({ dmode: i }, clear)) })),
      dmEmb: !hl, dmHl: hl,
      dmSkip: () => this.hooks.open('skip link'), dmOpen: () => this.hooks.open('button'), dmOpenL: own ? 'Import your file' : 'Import with Dromo', dmDl: 'Download ' + d[3], dmDlT: SX.rows + ' rows with the problems below built in.',
      dmPriv: on('map') ? 'Opens the real importer. The file is read in your browser. Column matches and select values are saved for next time; your rows are not.' : 'Opens the real importer. Private Mode is on, so the file is read in your browser.',
      dmOwnX: own, dmSample: !own, dmOwnT: 'Your file opens with the ' + (s.dmcf ? 'fields under Your fields' : d[0] + ' fields') + '. For your own columns, set them under Your fields first, then run it from there.',
      dmHRun: hrun, dmHRunL: hs ? 'Send it again' : 'Send ' + d[3], dmHTerm: lines(hterm.length ? hterm : ['# Press the button to send ' + d[3] + ' through the Headless API.']),
      dmHNeeds: hs >= 4 && needs, dmHDone: hs >= 4 && !needs, dmHReview: () => this.hooks.open('review link'), dmHSent: hs > 0, dmHChips: [['Created', 1], ['File received', 2], ['Running', 3], [needs ? 'Needs review' : 'Successful', 4]].map((x) => ({ t: x[0], cls: 'dmhc' + (hs >= x[1] ? (x[1] === 4 && needs ? ' warn' : ' on') : '') })),
      dmHDoneT: fx ? 'A person fixed the flagged cells from the review link. ' + outN + ' clean rows are ready.' : bi === 1 ? 'No person needed. The ' + SX.badrows + ' rows with errors were left out, so ' + outN + ' rows are ready.' : 'No person needed. All ' + outN + ' rows are ready, with the errors listed in the import metadata.',
      dmHShow: () => this.setState({ dmr: true, dmrt: 0 }),
      dmHFacts: [['No person in the loop', 'Files arrive by API, from an SFTP folder on a schedule, or as JSON.'], ['The same rules', 'One schema, one set of hooks and settings for embedded and headless.'], ['A person only when needed', 'A file Dromo cannot finish gets a review link that opens the importer on the problem.'], ['Your code hears about it', 'A webhook fires when the import completes. No polling needed.'], ['Many files at once', 'Create up to 10 imports in one request.']].map((x) => ({ t: x[0], d: x[1] })),
      dmGrp: FEAT.map((g, i) => ({ t: g[0], open: i === gi, cnt: g[1].filter((f) => on(f[0])).length + ' of ' + g[1].length + ' on', exp: i === gi ? 'true' : 'false', pick: () => this.setState({ dmg: i === gi ? -1 : i }), items: g[1].map((x) => ({ id: x[0], t: x[1], k: x[2], d: x[3], co: CODE_ONLY.indexOf(x[0]) >= 0, on: on(x[0]) ? 'true' : 'false', flip: flip(x[0]) })) })),
      dmGrpN: 'Switch on what you want to see. The importer and the code under What you get follow every change.',
      dmLink: linkUrl.replace(/^https?:\/\//, ''), dmLinkUrl: linkUrl, dmLinkC: copyLink, dmLinkL: s.dmlk ? 'Link copied' : 'Copy demo link',
      dmLookF: LOOKF.map((x) => ({ id: x[0], t: x[1], k: x[2], d: x[3], on: on(x[0]) ? 'true' : 'false', flip: flip(x[0]) })),
      dmBrOn: ti === 1, dmBrC: brand, dmBrSet: (c) => { const h = hex6(c); if (h) this.setState({ dmbc: h, dmlk: false }); },
      dmBrDone: () => this.track('demo_setting_changed', { setting: 'styleOverrides.primaryButton.backgroundColor', value: brand }),
      dmG4: gi === 7, dmG4x: gi === 7 ? 'true' : 'false', dmG4p: () => this.setState({ dmg: gi === 7 ? -1 : 7 }), dmG5: gi === 8, dmG5x: gi === 8 ? 'true' : 'false', dmG5p: () => this.setState({ dmg: gi === 8 ? -1 : 8 }),
      dmG4c: BAD[bi][0], dmG5c: LOC[li][0] + ', ' + ['Dromo', 'brand', 'dark', 'minimal'][ti],
      dmF: '("' + d[3] + '", ' + d[1] + ')  → ' + (shown ? outN + (bi === 2 && !fx ? ' rows' : ' clean rows') : SX.rows + ' rows, ' + SX.flag + ' cells to fix'),
      dmInd: DD.map((x, i) => ({ t: x.name, f: x.file, on: i === di ? 'true' : 'false', pick: () => { this.track('demo_industry_selected', { industry: LK[i] }); this.setState(Object.assign({ dmi: i, dmcf: null, dmlk: false }, clear)); } })),
      dmPicked: d[0], dmFile: d[3], dmTitle: d[4], dmNoun: d[2],
      dmMeta: 'first 5 of ' + SX.rows + ' rows, ' + NC + ' columns', dmCols: NC,
      dmHead: F.map((f) => f.h).concat([X.extra]).map((h) => ({ t: h })),
      dmGrid: [].concat.apply([], R5.map((r, ri) => r.map((c) => ({ t: c.r, cls: 'dmc' + (c.s === 'bad' ? ' bad' : c.s === 'fix' ? ' fix' : '') })).concat([{ t: X.notes5[ri], cls: 'dmc' }]))),
      dmSteps: [['Finds the header row', hl ? 'A title line sits above the header. Dromo works out that the header is on row 2.' : 'A title line sits above the header. Dromo pre-selects row 2 and your user confirms it.'],
        ['Matches your columns', MC.map((f) => q(f.h) + ' to ' + f.l).join(', ') + '. The schema lists the names this file uses.' + (hl ? '' : ' For any other name Dromo suggests a match and your user confirms it.')],
        ['Sets aside what you did not ask for', 'The ' + q(X.extra) + ' column is not in your schema, so it is not imported.'],
        ['Reads numbers as people type them', q(ex(iNU)[0].r) + ' becomes ' + ex(iNU)[0].d + '. ' + q(ex(iIN)[0].r) + ' becomes ' + ex(iIN)[0].d + '.'],
        ['Turns every date into one format', R5.filter((r) => r[iDT].s === 'fix').slice(0, 2).map((r) => q(r[iDT].r)).join(' and ') + ' become ' + R5.filter((r) => r[iDT].s === 'fix').slice(0, 2).map((r) => r[iDT].d).join(' and ') + '.'],
        ['Maps values to your options', P2.map((p) => q(p[0]) + ' becomes ' + p[1]).join(' and ') + ', across the whole column at once.'],
        ['Splits lists into separate values', q(exL.r) + ' becomes ' + exL.d + ', each one checked against your options.'],
        ['Turns yes and no into true and false', '"Y", "TRUE" and "1" all become a ticked box in ' + F[iBO].l + '.'],
        ['Formats phone numbers', q(ex(iPH)[0].r) + ' becomes ' + ex(iPH)[0].d + '.'],
        ['Repairs ZIP codes', R5.filter((r) => r[iZP].s === 'fix').slice(0, 2).map((r) => q(r[iZP].r) + ' becomes ' + r[iZP].d).join(' and ') + '.'],
        ['Works out ' + CP.l.toLowerCase(), X.hooktext],
        [hl ? 'Flags what needs a person' : 'Flags what only your user can fix', 'The email ' + q(R5[2][iEM].r) + ', "TBD" in ' + NU[1] + ' and the repeated ' + R5[1][iID].r + '. Further down: a blank ' + ID[1] + ', a short phone number and a negative number in ' + F[iIN].l + '.' + (hl ? ' Your setting decides whether those rows are left out, kept or sent to a person.' : '')]].map((x, i) => ({ n: String(i + 1), t: x[0], d: x[1] })),
      dmKeyB: hl ? 'Needs a person' : 'Your user fixes it',
      dmOwnOn: own ? 'true' : 'false', dmOwn: () => this.setState({ dmo: !s.dmo, dmr: false, res: null }),
      dmWaitT: hl ? 'Send the file above and the rows land here. The API calls show in the terminal as they run.' : 'Finish the import above and the rows land here. The code for your setup is ready now, under Code for this setup.', dmWaitOn: tab < 2 && !shown,
      dmBad: BAD.map((x, i) => ({ t: x[0], on: i === bi ? 'true' : 'false', pick: () => { this.track('demo_setting_changed', { setting: 'invalidDataBehavior', value: x[1] }); this.setState(Object.assign({ dmb: i, dmlk: false }, clear)); } })), dmBadD: BAD[bi][2],
      dmLoc: LOC.map((x, i) => ({ t: x[0], on: i === li ? 'true' : 'false', pick: () => { this.track('demo_setting_changed', { setting: 'locale', value: x[1] }); this.setState({ dml: i, dmlk: false }); } })),
      dmTh: TH.map((x, i) => ({ t: x[0], sw: x[1], on: i === ti ? 'true' : 'false', pick: () => { this.track('demo_setting_changed', { setting: 'styleOverrides', value: x[0] }); this.setState({ dmth: i, dmlk: false }); } })),
      dmShown: shown,
      dmSum: [['In', SX.rows + ' rows'], ['Matched', NF + ' of ' + NC + ' columns'], ['Fixed by Dromo', SX.fixed + ' values']].concat(fx || bi === 0 ? [['Fixed by ' + (hl ? 'a person' : 'your user'), SX.flag + ' cells'], ['Out', outN + ' rows, ' + SX.dups + ' repeats deleted']] : bi === 1 ? [['Left out', SX.badrows + ' rows with errors'], ['Out', outN + ' clean rows']] : [['Kept with errors', SX.badrows + ' rows'], ['Out', outN + ' rows']]).map((x) => ({ k: x[0], v: x[1] })),
      dmResP: hl ? 'When a headless import succeeds, your webhook fires and the clean rows wait at a download URL as JSON, one object per row, keyed by your field keys. Here is what that looks like for ' + d[0] + '.' : 'When your user clicks Finish, Dromo calls onResults with one object per row, keyed by your field keys. Here is what that looks like for ' + d[0] + ', with the settings you picked.',
      dmRT: [['rows', (RR ? RR.bi === 2 : keep) ? 'Rows' : 'Clean rows'], ['json', hl ? 'JSON' : 'onResults'], ['code', 'Code for this setup']].slice(0, hl ? 2 : 3).map((x, i) => ({ t: x[1], on: i === tab ? 'true' : 'false', pick: () => this.setState({ dmrt: i }) })),
      dmRows: tab === 0 && shown, dmJson: tab === 1 && shown, dmCode: tab === 2 && !hl,
      dmOHead: OH.map((h) => ({ t: h })), dmOCols: NC,
      dmOGrid: [].concat.apply([], pv.map((x) => x.cells.map((c) => ({ t: c.d === '' ? '(empty)' : c.d, cls: 'dmc' + (c.e ? ' err' : c.d === '' ? ' nil' : '') })).concat([{ t: x.comp[0] === '' ? '(empty)' : x.comp[0], cls: 'dmc' + (x.comp[0] === '' ? ' nil' : '') }]))),
      dmOCap: fx || bi === 0 ? 'First 4 of ' + outN + ' rows, formatted for reading. ' + (hl ? 'A person' : 'Your user') + ' fixed the ' + SX.flag + ' flagged cells and deleted the ' + SX.dups + ' repeated rows. Your code gets the raw values: see the next tab.' : bi === 1 ? 'First 4 of ' + outN + ' rows, formatted for reading. The ' + SX.badrows + ' rows with errors were left out, including 3 of the 5 sample rows above. Your code gets the raw values: see the next tab.' : 'First 5 of ' + outN + ' rows. Rows with errors come through, and each error is listed in metadata for your code to handle.',
      dmOut: lines(jsonOf(pv.filter((x) => !x.cells.some((c) => c.e)), outN)), dmOutL: hl ? 'JSON at the presigned URL' : 'onResults(rows, metadata)',
      dmFwTabs: FW.map((f, i) => ({ t: f[0], on: i === fi ? 'true' : 'false', pick: () => this.setState({ dmfw: i }) })),
      dmInstall: fw[1], dmCodeText: code.join('\n'), dmCodeL: lines(code), dmDoc: fw[3], dmDocL: fw[4],
      dmCopyC: copy(code.join('\n'), 'dmcc'), dmCopyCL: s.dmcc ? 'Copied' : 'Copy code', dmCopyI: copy(fw[1], 'dmci'), dmCopyIL: s.dmci ? 'Copied' : 'Copy',
      dmCodeNote: 'Matches the settings you picked above',
      dmReset: hl ? () => this.setState(clear) : () => this.hooks.open('run again'),
      dmBF: curF.map((f, i) => ({ n: String(i + 1), l: f.label, k: f.key, ty: f.type, tyOpts: TYPES.filter((t) => !isSel(t[0]) || (f.selectOptions && f.selectOptions.length)).map((t) => ({ v: t[0], t: t[1] + (isSel(t[0]) && f.selectOptions ? ', ' + f.selectOptions.length + ' options' : '') })), req: f.required ? 'true' : 'false', uni: f.unique ? 'true' : 'false', fr: () => setF(i, { required: !f.required }), fu: () => setF(i, { unique: !f.unique }), setL: (v) => setF(i, { label: v }), setK: (v) => setF(i, { key: v.replace(/[^A-Za-z0-9_]/g, '_') }), setTy: (v) => setF(i, { type: v }), del: curF.length > 1 ? () => setF(i, null) : null })),
      dmFields: curF, dmImportId: IDN, dmIndustry: LK[di], dmIndustryName: d[0],
      dmBFFrom: s.dmcf ? 'Your fields, started from the ' + d[1] + ' fields' : 'Starting from the ' + d[1] + ' fields', dmBAdd: () => { const n = curF.filter((f) => /^new_field_\d+$/.test(f.key)).length + 1; this.setState({ dmcf: curF.concat([{ label: 'New field ' + n, key: 'new_field_' + n, type: 'string', required: false, unique: false }]), res: null }); }, dmBRun: () => { this.setState({ dmode: 0, dmr: false, dmhs: 0, dmfx: false, dmrt: undefined, res: null }); this.hooks.open('your fields'); }, dmBShare: () => { this.hooks.share(curF); this.setState({ dmbs: true }); setTimeout(() => this.setState({ dmbs: false }), 2000); }, dmBShareL: s.dmbs ? 'Link copied' : 'Copy share link', dmBReset: s.dmcf ? () => this.setState({ dmcf: null, res: null }) : null,
      dmMore: [['Hooks', 'Your own rules, in your own code. Check a value against your database, fill a field from two others, or warn on anything over a limit.', D + '/reference/hooks'],
        ['Custom steps', 'Add your own screen inside the import, after header selection, column matching or value matching.', D + '/guides/custom-steps'],
        ['PDF and other files', 'CSV, TSV, Excel and XML work out of the box. A custom file parser opens the importer to PDF or any other format.', D + '/reference/custom-file-parsers'],
        ['Check against your own data', 'Validate a value against your database while your user is still on the review screen.', D + '/guides/validate-external-data'],
        ['Rules across rows', 'Catch what a single cell cannot show, such as a total that does not add up across rows.', D + '/guides/validate-multiple-rows'],
        ['Bring your own AI', 'Run column matching and transformations on your own OpenAI, Azure OpenAI, Anthropic, Amazon Bedrock or Google Gemini key, or turn AI off.', D + '/guides/bring-your-own-ai'],
        ['Bring your own storage', 'Keep imported files in your own bucket.', D + '/guides/bring-your-own-storage'],
        ['Webhooks', 'Your systems hear about every finished import.', D + '/reference/webhooks'],
        ['User events', 'Know when your user clicks a button inside the importer, and react in your own app.', D + '/reference/on-user-event'],
        ['Save and resume', 'A user who leaves halfway comes back to the same step with their work kept.', D + '/guides/saving-progress'],
        ['Your look, your words', 'Colors, fonts, corners and 34 languages. No Dromo branding.', D + '/reference/settings/style-overrides'],
        ['Schema Studio', 'Build and save schemas in the dashboard and load them by ID.', D + '/guides/schema-builder']].map((x, i) => ({ n: String(i + 1), t: x[0], d: x[1], url: x[2] }))
    };
    if (RR) Object.assign(V, this.realVals(RR, d, lines, fmt));
    return V;
  }

  // Results of a real import: onResults rows and metadata, collected in DemoPage.tsx.
  // rr: { rows, inN, errRows, errors, matched, fileCols, cols, bi, own }
  realVals(rr, d, lines, fmt) {
    const C = rr.cols, outN = rr.rows.length, errN = rr.errRows.length;
    const usd = (iso) => { const p = iso.split('-'); return Number(p[1]) + '/' + Number(p[2]) + '/' + p[0]; };
    const money = (v) => { const n = Number(v); return isNaN(n) ? String(v) : (n < 0 ? '-$' : '$') + fmt(Math.abs(n).toFixed(2)); };
    const isNum = (v) => typeof v === 'number' || /^-?\d+(\.\d+)?$/.test(String(v));
    const label = (c, v) => { const o = (c.selectOptions || []).find((x) => x.value === v); return o ? o.label : String(v); };
    const cell = (c, v) => {
      if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return '(empty)';
      if (c.type === 'usd') return isNum(v) ? money(v) : String(v);
      if (c.type === 'number' || c.type === 'integer') return typeof v === 'number' ? fmt(v) : String(v);
      if (c.type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? usd(String(v)) : String(v);
      if (c.type === 'select') return label(c, v);
      if (c.type === 'multi-select') return Array.isArray(v) ? v.map((x) => label(c, x)).join(', ') : String(v);
      if (c.type === 'checkbox') return v === true ? 'Yes' : v === false ? 'No' : String(v);
      if (c.type === 'phone-number') { const p = String(v).replace(/\D/g, ''); return p.length === 10 ? '(' + p.slice(0, 3) + ') ' + p.slice(3, 6) + '-' + p.slice(6) : String(v); }
      return typeof v === 'object' ? JSON.stringify(v) : String(v);
    };
    const keep = rr.bi === 2, shownN = Math.min(keep ? 5 : 4, outN);
    const errAt = (ri, key) => rr.errors.some((e) => e.rowIndex === ri && e.fieldKey === key);
    const js = (v) => v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(v);
    // keys in the rows: the columns the page knows, in order, then any other key the run brought back
    const keys = C.map((c) => c.key).filter((k) => rr.rows.some((r) => k in r)).concat(rr.rows.length ? Object.keys(rr.rows[0]).filter((k) => !C.some((c) => c.key === k)) : []);
    const cols = keys.map((k) => C.find((c) => c.key === k) || { label: k, key: k, type: 'string' });
    const json = ['['].concat([].concat.apply([], rr.rows.slice(0, 2).map((r, ri) => ['  {'].concat(keys.map((k, i) => '    "' + k + '": ' + js(r[k]) + (i < keys.length - 1 ? ',' : ''))).concat([ri < Math.min(2, outN) - 1 || outN > 2 ? '  },' : '  }'])))).concat(outN > 2 ? ['  // ' + (outN - 2) + (outN === 3 ? ' more row' : ' more rows'), ']'] : [']']);
    const file = rr.own ? 'your file' : d[3];
    return {
      dmSum: [].concat(rr.inN ? [['In', rr.inN + ' rows']] : [], [['Matched', rr.matched + ' of ' + (rr.fileCols || C.length) + ' columns']],
        rr.bi === 1 ? [['Left out', errN + ' rows with errors'], ['Out', outN + ' clean rows']] : keep ? [['Kept with errors', errN + ' rows'], ['Out', outN + ' rows']] : [['Out', outN + ' clean rows']]).map((x) => ({ k: x[0], v: x[1] })),
      dmOHead: cols.map((c) => ({ t: c.label })), dmOCols: Math.max(1, cols.length),
      dmOGrid: [].concat.apply([], rr.rows.slice(0, shownN).map((r, ri) => cols.map((c) => { const t = cell(c, r[c.key]); return { t: t, cls: 'dmc' + (t === '(empty)' ? ' nil' : errAt(ri, c.key) ? ' err' : '') }; }))),
      dmOCap: outN === 0 ? 'No rows came through.' : 'First ' + shownN + ' of ' + outN + ' rows, formatted for reading.' + (rr.bi === 1 && errN ? ' The ' + errN + ' rows with errors were left out.' : keep ? ' Rows with errors come through, and each error is listed in metadata for your code to handle.' : '') + ' Your code gets the raw values: see the next tab.',
      dmOut: lines(json),
      dmF: '("' + file + '", ' + d[1] + ')  → ' + outN + (keep ? ' rows' : ' clean rows'),
    };
  }
}
