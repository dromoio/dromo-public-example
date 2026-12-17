// Share links for Your fields. The encoding is the same as the old Schema Builder's
// (?schema=, base64 of URI-encoded JSON), so links people already sent still open, now under
// Your fields. Only the fields travel; the old builder's settings, theme and hooks are dropped.

export type DemoOption = { label: string; value: string; alternateMatches?: string[] };

export type DemoField = {
  label: string;
  key: string;
  type: string;
  required?: boolean;
  unique?: boolean;
  selectOptions?: DemoOption[];
  /** The kind of column in the sample files (id, email, money...), for the field rule switches. */
  kind?: string;
};

const PARAM = "schema";
// The types Your fields offers (see TYPES in demoLogic.js).
const TYPES = [
  "string",
  "email",
  "phone-number",
  "us-zip-code",
  "date",
  "usd",
  "integer",
  "number",
  "url",
  "checkbox",
  "select",
  "multi-select",
];
const KINDS = ["id", "text", "email", "phone", "zip", "date", "money", "int", "select", "multi", "bool"];

const encode = (state: unknown) => btoa(encodeURIComponent(JSON.stringify(state)));

/** Reads ?schema= from the address, old builder links included. Null when absent or unreadable. */
export const readSharedFields = (): DemoField[] | null => {
  const raw = new URLSearchParams(window.location.search).get(PARAM);
  if (!raw) return null;
  try {
    const st = JSON.parse(decodeURIComponent(atob(raw)));
    const list: any[] = Array.isArray(st?.fields) ? st.fields : [];
    const fields = list
      .filter((f) => f && typeof f.key === "string" && f.key)
      .slice(0, 30)
      .map((f) => {
        const opts: DemoOption[] = Array.isArray(f.selectOptions)
          ? f.selectOptions
              .filter((o: any) => o && typeof o.value === "string")
              .slice(0, 50)
              .map((o: any) => {
                const out: DemoOption = { label: String(o.label ?? o.value).slice(0, 80), value: o.value.slice(0, 80) };
                if (Array.isArray(o.alternateMatches)) {
                  const alt = o.alternateMatches
                    .filter((a: any) => typeof a === "string")
                    .slice(0, 10)
                    .map((a: string) => a.slice(0, 80));
                  if (alt.length) out.alternateMatches = alt;
                }
                return out;
              })
          : [];
        // Old builder types the demo does not offer become the closest one it does.
        let type = TYPES.includes(f.type) ? f.type : "string";
        if ((type === "select" || type === "multi-select") && !opts.length) type = "string";
        const out: DemoField = {
          label: String(f.label || f.key).slice(0, 80),
          key: String(f.key).replace(/[^A-Za-z0-9_]/g, "_").slice(0, 80),
          type,
          required: !!f.required,
          unique: !!f.unique,
        };
        if (type === "select" || type === "multi-select") out.selectOptions = opts;
        if (typeof f.kind === "string" && KINDS.includes(f.kind)) out.kind = f.kind;
        return out;
      });
    return fields.length ? fields : null;
  } catch {
    return null;
  }
};

/** The address to copy: this page with ?schema= for these fields, opening at Your fields. */
export const shareUrl = (fields: DemoField[], importIdentifier: string): string => {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set(PARAM, encode({ fields, importIdentifier }));
  url.hash = "build";
  return url.toString();
};
