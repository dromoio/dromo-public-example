// Share links for Your fields. The encoding is the same as the old Schema Builder's
// (?schema=, base64 of URI-encoded JSON), so links people already sent still open, now under
// Your fields. Only the fields travel; the old builder's settings, theme and hooks are dropped.

export type DemoField = {
  label: string;
  key: string;
  type: string;
  required?: boolean;
  unique?: boolean;
  selectOptions?: { label: string; value: string }[];
};

const PARAM = "schema";
const TYPES = ["string", "number", "usd", "date", "email", "phone-number", "url", "checkbox", "select"];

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
        const opts = Array.isArray(f.selectOptions)
          ? f.selectOptions
              .filter((o: any) => o && typeof o.value === "string")
              .map((o: any) => ({ label: String(o.label ?? o.value), value: o.value }))
          : [];
        // Old builder types the demo does not offer become the closest one it does.
        let type = TYPES.includes(f.type) ? f.type : f.type === "multi-select" ? "select" : "string";
        if (type === "select" && !opts.length) type = "string";
        const out: DemoField = {
          label: String(f.label || f.key).slice(0, 80),
          key: String(f.key).replace(/[^A-Za-z0-9_]/g, "_").slice(0, 80),
          type,
          required: !!f.required,
          unique: !!f.unique,
        };
        if (type === "select") out.selectOptions = opts;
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
