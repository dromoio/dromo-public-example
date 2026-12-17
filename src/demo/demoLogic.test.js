// The page logic: fields per industry against the handoff's schema files (which the sample files
// were made for), switches that need or rule out others, the setup link, and the importer settings
// and hooks the switches produce.
import DemoLogic, { setSwitch, CODE_ONLY, LK, DEFAULT_INDUSTRY } from "./demoLogic";

const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "schemas");
const schemas = fs.readdirSync(dir).filter((f) => f.endsWith(".schema.json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const tracked = [];
const site = () => ({ origin: "https://demo.example.com", base: "/", page: "https://demo.example.com/" });
const logic = new DemoLogic(() => {}, { open: () => {}, track: (name, props) => tracked.push([name, props]), share: () => {}, site });
const vals = (s) => logic.dmVals(s || {});
const withOn = (...ks) => ks.reduce((T, k) => setSwitch(T, k, true), {});
const codeOf = (s, fw) => vals(Object.assign({}, s, { dmfw: fw || 0 })).dmCodeText;

test("there is a schema for every industry on the page, and CRM opens first", () => {
  expect(schemas.length).toBe(vals().dmInd.length);
  expect(LK.length).toBe(12);
  expect(DEFAULT_INDUSTRY).toBe(3);
  expect(vals().dmIndustry).toBe("crm");
});

test.each(Array.from({ length: 12 }, (_, i) => i))("industry %i: importer fields and computed field match its schema", (i) => {
  const v = vals({ dmi: i });
  const schema = schemas.find((s) => s.file === v.dmFileName);
  expect(schema).toBeTruthy();
  expect(v.dmImpFields).toEqual(schema.fields);
  expect(v.dmImpFields.length).toBe(12);
  expect(v.dmSettings.importIdentifier).toBe(schema.importIdentifier);
  expect(v.dmComp).toEqual({ label: schema.computedField.label, key: schema.computedField.key });
});

test("the page has 54 switches, 7 of them code only", () => {
  expect(vals().dmSwitches.length).toBe(54);
  const ids = vals().dmSwitches.map((x) => x[0]);
  CODE_ONLY.forEach((k) => expect(ids).toContain(k));
  const coShown = [].concat(...vals().dmGrp.map((g) => g.items)).filter((x) => x.co).map((x) => x.id);
  expect(coShown.sort()).toEqual(CODE_ONLY.slice().sort());
});

test("all settings groups are closed on load", () => {
  const v = vals();
  expect(v.dmGrp.length).toBe(7);
  expect(v.dmGrp.every((g) => !g.open)).toBe(true);
  expect(v.dmG4).toBe(false);
  expect(v.dmG5).toBe(false);
});

describe("switches that need or rule out others", () => {
  test("NEED: turning one on turns on what it needs", () => {
    expect(setSwitch({}, "prm", true)).toMatchObject({ prm: true, ai: true });
    expect(setSwitch({}, "manonly", true)).toMatchObject({ manonly: true, manual: true, add: true });
    expect(setSwitch({}, "tmplurl", true)).toMatchObject({ tmplurl: true, tmpl: true });
    expect(setSwitch({}, "cfirst", true)).toMatchObject({ cfirst: true, custom: true });
    expect(setSwitch({}, "hook", true)).toMatchObject({ hook: true, full: true });
    expect(setSwitch({}, "resume", true)).toMatchObject({ resume: true, full: true });
  });
  test("DROP: turning one off turns off what needs it", () => {
    expect(setSwitch({ ai: true, prm: true }, "ai", false)).toMatchObject({ ai: false, prm: false });
    expect(setSwitch({ manonly: true }, "manual", false)).toMatchObject({ manual: false, manonly: false });
    expect(setSwitch({ manonly: true }, "add", false)).toMatchObject({ add: false, manonly: false });
    expect(setSwitch({ tmpl: true, tmplurl: true }, "tmpl", false)).toMatchObject({ tmpl: false, tmplurl: false });
    expect(setSwitch({ custom: true, cfirst: true }, "custom", false)).toMatchObject({ custom: false, cfirst: false });
    expect(setSwitch({ full: true, hook: true, resume: true }, "full", false)).toMatchObject({ full: false, hook: false, resume: false });
  });
  test("EITHER: a file to start from or rows to start from, not both", () => {
    expect(setSwitch({ idata: true }, "pre", true)).toMatchObject({ pre: true, idata: false });
    expect(setSwitch({ pre: true }, "idata", true)).toMatchObject({ idata: true, pre: false });
  });
  test("the page shows the result of a flip", () => {
    let st = {};
    const l = new DemoLogic((o) => { st = Object.assign({}, st, o); }, { open: () => {}, track: () => {}, share: () => {}, site });
    const item = (id) => [].concat(...l.dmVals(st).dmGrp.map((g) => g.items)).find((x) => x.id === id);
    item("prm").flip();
    expect(item("ai").on).toBe("true");
    item("ai").flip();
    expect(item("prm").on).toBe("false");
  });
});

describe("the setup link", () => {
  const roundTrip = (s) => {
    const v = vals(s);
    const back = logic.parseSetup(new URL(v.dmLinkUrl).search);
    return [v, vals(back)];
  };
  test("defaults give a link with only the industry", () => {
    expect(vals().dmLinkUrl).toBe("https://demo.example.com/?industry=crm");
  });
  test("build then parse gives the same state", () => {
    const states = [
      {},
      { dmi: 0, dmt: withOn("prm", "full", "hook", "foot", "sq", "idata"), dmb: 0, dml: 3, dmth: 2 },
      { dmi: 7, dmt: setSwitch(setSwitch(withOn("custom", "cfirst", "font"), "manual", false), "fuzzy", false), dmb: 2, dml: 11, dmth: 1, dmbc: "#AB12CD" },
      { dmi: 11, dmt: withOn(...CODE_ONLY), dmth: 3 },
    ];
    states.forEach((s) => {
      const [a, b] = roundTrip(s);
      expect(b.dmOn).toEqual(a.dmOn);
      expect(b.dmIndustry).toBe(a.dmIndustry);
      expect(b.dmSettings).toEqual(a.dmSettings);
      expect(b.dmCodeText).toEqual(a.dmCodeText);
      expect(b.dmLinkUrl).toBe(a.dmLinkUrl);
    });
  });
  test("parse reads every part", () => {
    const o = logic.parseSetup("?industry=hr&on=ai,prm&off=manual&rows=keep&lang=de&look=brand&color=ab12cd&mode=headless");
    expect(o.dmi).toBe(LK.indexOf("hr"));
    expect(o.dmt).toMatchObject({ ai: true, prm: true, manual: false });
    expect(o.dmb).toBe(2);
    expect(o.dml).toBe(3);
    expect(o.dmth).toBe(1);
    expect(o.dmbc).toBe("#AB12CD");
    expect(o.dmode).toBe(1);
  });
  test("unknown values are ignored", () => {
    expect(logic.parseSetup("?industry=nope&on=zzz&rows=x&lang=xx&look=y&color=red")).toEqual({});
  });
  test("copying the link fires demo_link_copied with the link", () => {
    jest.useFakeTimers();
    tracked.length = 0;
    const v = vals({ dmt: withOn("ai") });
    v.dmLinkC();
    jest.runAllTimers();
    jest.useRealTimers();
    expect(tracked).toEqual([["demo_link_copied", { link: "https://demo.example.com/?industry=crm&on=ai" }]]);
  });
});

describe("importer settings", () => {
  test("defaults", () => {
    const st = vals().dmSettings;
    expect(st.developmentMode).toBe(false);
    expect(st.backendSyncMode).toBe("DISABLED");
    expect(st.invalidDataBehavior).toBe("REMOVE_INVALID_ROWS");
  });
  test("backendSyncMode in the code sample: FULL_DATA, MAPPINGS_ONLY or left out", () => {
    expect(codeOf({})).not.toMatch(/backendSyncMode/);
    expect(codeOf({ dmt: withOn("map") })).toMatch(/backendSyncMode: "MAPPINGS_ONLY"/);
    expect(codeOf({ dmt: withOn("full") })).toMatch(/backendSyncMode: "FULL_DATA"/);
    expect(codeOf({ dmt: withOn("full", "map") })).toMatch(/backendSyncMode: "FULL_DATA"/);
    [1, 2].forEach((fw) => expect(codeOf({ dmt: withOn("map") }, fw)).toMatch(/backendSyncMode: "MAPPINGS_ONLY"/));
  });
  test("backendSyncMode on the real importer: never FULL_DATA on the demo", () => {
    expect(vals({ dmt: withOn("map") }).dmSettings.backendSyncMode).toBe("MAPPINGS_ONLY");
    expect(vals({ dmt: withOn("full") }).dmSettings.backendSyncMode).toBe("DISABLED");
  });
  test("code-only switches change the code sample, not the importer", () => {
    const base = vals();
    CODE_ONLY.forEach((k) => {
      const v = vals({ dmt: setSwitch({}, k, true) });
      expect(v.dmSettings).toEqual(base.dmSettings);
      expect(v.dmImpFields).toEqual(base.dmImpFields);
      expect(v.dmCodeText).not.toEqual(base.dmCodeText);
    });
  });
  test("live switches reach the importer", () => {
    const st = vals({ dmt: withOn("tmplurl", "helpall", "textui", "meta", "foot", "tbar", "font", "sq", "ai", "prm"), dmth: 2, dml: 1 }).dmSettings;
    expect(st.uploadStep.templateDownloadOverrideURL).toBe("https://demo.example.com/samples/contacts-export.csv");
    expect(st.templateDownloadFilename).toBeTruthy();
    expect(st.matchingStep.helpText).toBeTruthy();
    expect(st.matchValuesStep.helpText).toBeTruthy();
    expect(st.reviewStep.helpText).toBeTruthy();
    expect(Object.keys(st.textOverrides.ui).sort()).toEqual(["COLUMN_MATCH_SUBTITLE", "STEP_REVIEW", "STEP_UPLOAD"]);
    expect(st.importMetadata).toBeTruthy();
    expect(st.styleOverrides.global).toMatchObject({ backgroundColor: "#1a1a1a", actionBarPosition: "footer", toolbarPosition: "belowHeader", borderRadius: "0px" });
    expect(st.styleOverrides.global.customFontURL).toMatch(/^https:\/\//);
    expect(st.reviewStep.enableUserTransformations).toBe(true);
    expect(st.reviewStep.transformDataPrompts.length).toBe(1);
    expect(st.locale).toBe("es");
  });
  test("the brand color goes to the primary button", () => {
    expect(vals({ dmth: 1, dmbc: "#123ABC" }).dmSettings.styleOverrides.primaryButton).toEqual({ backgroundColor: "#123ABC" });
  });
  test("start from rows: the first 5 sample rows; skip the upload: the sample file", () => {
    const v = vals({ dmt: withOn("idata") });
    expect(v.dmSettings.initialData.length).toBe(5);
    expect(Object.keys(v.dmSettings.initialData[0]).length).toBe(12);
    expect(vals({ dmt: withOn("pre") }).dmPreload).toBe(true);
  });
  test("a field your code fills is hidden and set by a row hook to today", () => {
    const v = vals({ dmt: withOn("hid") });
    expect(v.dmImpFields[v.dmImpFields.length - 1]).toEqual({ label: "Import batch", key: "import_batch", hidden: true });
    const rec = { index: 0, row: {} };
    v.dmHooks.rowHooks.forEach((h) => h(rec));
    expect(rec.row.import_batch.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("hooks", () => {
  test("the computed field is added on review, read only, and filled by a row hook (concat)", async () => {
    const v = vals();
    const hook = v.dmHooks.stepHooks.find((h) => h.type === "REVIEW_STEP");
    expect(hook).toBeTruthy();
    const calls = [];
    await hook.callback({ addField: (...a) => { calls.push(a); return Promise.resolve(); } });
    expect(calls).toEqual([[{ label: "Full name", key: "full_name", readOnly: true }, { after: "last_name" }]]);
    const rec = { index: 0, row: { first_name: { value: " Ada " }, last_name: { value: "Lovelace" } } };
    v.dmHooks.rowHooks[0](rec);
    expect(rec.row.full_name.value).toBe("Ada Lovelace");
  });
  test.each(Array.from({ length: 12 }, (_, i) => i))("industry %i: computed field hook matches its schema", async (i) => {
    const v = vals({ dmi: i });
    const cf = schemas.find((s) => s.file === v.dmFileName).computedField;
    const calls = [];
    await v.dmHooks.stepHooks.find((h) => h.type === "REVIEW_STEP").callback({ addField: (...a) => { calls.push(a); } });
    expect(calls[0][0]).toEqual({ label: cf.label, key: cf.key, readOnly: true });
    expect(cf.from).toContain(calls[0][1].after);
    const [a, b] = cf.from;
    const rec = { index: 0, row: { [a]: { value: "2", resultValue: 2 }, [b]: { value: "3.5", resultValue: 3.5 } } };
    v.dmHooks.rowHooks[0](rec);
    expect(rec.row[cf.key].value).toBe(cf.how === "multiply" ? 7 : "2 3.5");
    if (cf.how === "multiply") {
      const empty = { index: 0, row: { [a]: { value: "", resultValue: "" }, [b]: { value: "3", resultValue: 3 } } };
      v.dmHooks.rowHooks[0](empty);
      expect(empty.row[cf.key].value).toBe("");
    }
  });
  test("the computed field is left out when Your fields drops a source field", () => {
    const fields = vals().dmFields.filter((f) => f.key !== "last_name");
    const v = vals({ dmcf: fields });
    expect(v.dmComp).toBeNull();
    expect(v.dmHooks.stepHooks.length).toBe(0);
    expect(v.dmCodeText).not.toMatch(/full_name/);
  });
  test("hooks the switches add never call out of the page", async () => {
    const v = vals({ dmt: withOn("chook", "rhook", "bhook", "shook", "confirm", "cstep", "uev") });
    const h = v.dmHooks;
    expect(h.columnHooks.length).toBe(1);
    expect(h.bulkRowHooks.length).toBe(1);
    expect(h.customSteps[0]).toMatchObject({ id: "confirm", insertAfter: "SELECT_MATCH", url: "https://demo.example.com/custom-step-confirm.html" });
    expect(typeof h.onUserEvent).toBe("function");
    expect(h.stepHooks.map((x) => x.type).sort()).toEqual(["REVIEW_STEP", "REVIEW_STEP_PRE_SUBMIT", "UPLOAD_STEP"]);
    const out = h.columnHooks[0].callback([{ index: 0, value: "  MiXed CASE " }, { index: 1, value: null }]);
    expect(out).toEqual([{ index: 0, value: "mixed case" }, { index: 1, value: null }]);
    const known = vals().dmImpFields[0].key;
    const recs = h.bulkRowHooks[0]([{ index: 0, row: { [known]: { value: "nobody" } } }]);
    expect(recs[0].row[known].info).toBeUndefined();
  });
});
