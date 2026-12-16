// The fields the page builds for each industry must match the handoff's schema files, which are
// what the sample files were made for.
import DemoLogic from "./demoLogic";

const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "schemas");
const schemas = fs.readdirSync(dir).filter((f) => f.endsWith(".schema.json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const logic = new DemoLogic(() => {}, { open: () => {}, track: () => {}, share: () => {} });

test("there is a schema for every industry on the page", () => {
  const n = logic.dmVals({}).dmInd.length;
  expect(schemas.length).toBe(n);
});

test.each(Array.from({ length: 12 }, (_, i) => i))("industry %i fields match its schema", (i) => {
  const v = logic.dmVals({ dmi: i });
  const schema = schemas.find((s) => s.file === v.dmFileName);
  expect(schema).toBeTruthy();
  expect(v.dmFields.map((f) => [f.label, f.key])).toEqual(schema.fields.map((f) => [f.label, f.key]));
});

test("settings follow the switches: defaults", () => {
  const st = logic.dmVals({}).dmSettings;
  expect(st.developmentMode).toBe(true);
  expect(st.backendSyncMode).toBe("DISABLED");
  expect(st.invalidDataBehavior).toBe("REMOVE_INVALID_ROWS");
});
