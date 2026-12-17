import { render, screen, fireEvent, act } from "@testing-library/react";
import { DemoPage } from "./demo/DemoPage";
import { track } from "./demo/tracking";

jest.mock("./demo/tracking", () => ({ ...jest.requireActual("./demo/tracking"), track: jest.fn() }));
// The importer itself needs a browser and Dromo's app; here it only records what the page gives it.
let uploader: any = null;
jest.mock("dromo-uploader-react", () => (props: any) => {
  uploader = props;
  return null;
});

beforeEach(() => {
  (track as jest.Mock).mockClear();
  window.history.replaceState(null, "", "/");
});

test("shows the demo with a sample file picked", () => {
  render(<DemoPage />);
  expect(screen.getByText(/Bring a messy file/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Import with Dromo" })).toBeInTheDocument();
  expect(screen.getAllByText(/Book a demo/).length).toBeGreaterThan(0);
  expect(screen.getByRole("radio", { name: /contacts-export\.csv/ })).toHaveAttribute("aria-checked", "true");
});

test("headless mode shows the scripted API run, not the importer", () => {
  render(<DemoPage />);
  fireEvent.click(screen.getByRole("tab", { name: "Headless API" }));
  expect(screen.queryByRole("button", { name: "Import with Dromo" })).toBeNull();
  expect(screen.getByText(/Send the file through the Headless API/)).toBeInTheDocument();
});

test("the page copy never says free or uses long dashes", () => {
  const { container } = render(<DemoPage />);
  const text = container.textContent || "";
  expect(text).not.toMatch(/\bfree\b/i);
  expect(text).not.toMatch(/[–—]/);
  expect(text).not.toMatch(/paid add-on/i);
  expect(text).not.toMatch(/Dromo's (backend|servers)/i);
});

test("settings groups are all closed on load, under the link to this setup", () => {
  const { container } = render(<DemoPage />);
  const heads = Array.from(container.querySelectorAll(".dmset .dmah"));
  expect(heads.length).toBe(9);
  expect(heads.every((h) => h.getAttribute("aria-expanded") === "false")).toBe(true);
  expect(screen.queryAllByRole("switch").length).toBe(0);
  expect(screen.getByText("Link to this exact setup")).toBeInTheDocument();
  expect(screen.getByText("localhost/?industry=crm")).toBeInTheDocument();
});

test("a code-only switch says so, and the link follows the switches", () => {
  render(<DemoPage />);
  fireEvent.click(screen.getByRole("button", { name: /Data and delivery/ }));
  expect(screen.getAllByText("On this demo it shows in the code sample only.").length).toBe(3);
  fireEvent.click(screen.getByRole("switch", { name: /Send results to your webhook/ }));
  expect(screen.getByText("localhost/?industry=crm&on=full,hook")).toBeInTheDocument();
});

test("copying the setup link fires demo_link_copied", () => {
  jest.useFakeTimers();
  render(<DemoPage />);
  fireEvent.click(screen.getByRole("button", { name: "Copy demo link" }));
  expect(track).toHaveBeenCalledWith("demo_link_copied", { link: "http://localhost/?industry=crm" });
  expect(screen.getByRole("button", { name: "Link copied" })).toBeInTheDocument();
  act(() => {
    jest.runAllTimers();
  });
  jest.useRealTimers();
});

test("a setup link opens the page as it was set", () => {
  window.history.replaceState(null, "", "/?industry=hr&on=ai&rows=keep&look=brand&color=ab12cd");
  render(<DemoPage />);
  expect(screen.getByRole("radio", { name: /employees-hris\.xlsx/ })).toHaveAttribute("aria-checked", "true");
  fireEvent.click(screen.getByRole("button", { name: /Language and look/ }));
  expect(screen.getByLabelText("Brand color")).toHaveValue("#ab12cd");
  expect(screen.getByText("localhost/?industry=hr&on=ai&rows=keep&look=brand&color=AB12CD")).toBeInTheDocument();
});

test("old links still open: ?industry= and #builder", () => {
  window.history.replaceState(null, "", "/?industry=finance#builder");
  render(<DemoPage />);
  expect(screen.getByRole("radio", { name: /invoices-q4\.xlsx/ })).toHaveAttribute("aria-checked", "true");
  expect(window.location.hash).toBe("#build");
});

test("the importer gets the fields, settings and hooks, and the results come from onResults", async () => {
  uploader = null;
  render(<DemoPage />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Import with Dromo" }));
  });
  expect(uploader).toBeTruthy();
  expect(uploader.licenseKey).toBe("54837493-7b72-49b3-8eb4-0cbda89fcb62");
  expect(uploader.user).toEqual({ id: "demo-visitor" });
  expect(uploader.fields.length).toBe(12);
  expect(uploader.settings.importIdentifier).toBe("Contacts");
  expect(uploader.stepHooks.map((h: any) => h.type).sort()).toEqual(["REVIEW_STEP", "UPLOAD_STEP"]);
  expect(uploader.rowHooks.length).toBe(1);
  expect(track).toHaveBeenCalledWith("demo_importer_opened", { industry: "crm", mode: "embedded", own_file: false, via: "button" });
  const rows = [
    { contact_id: "C-1", first_name: "Ada", last_name: "Lovelace", deal_value: 1200.5, full_name: "Ada Lovelace" },
    { contact_id: "C-2", first_name: "Alan", last_name: "Turing", deal_value: 99, full_name: "Alan Turing" },
  ];
  const metadata = {
    rowsWithError: [7],
    rawHeaders: ["Contact ID", "First", "Last", "Notes"],
    fields: { contact_id: { fileHeader: "Contact ID" }, first_name: { fileHeader: "First" }, last_name: { fileHeader: "Last" } },
    errors: [],
  };
  await act(async () => {
    uploader.onResults(rows, metadata);
  });
  expect(screen.getByText("3 rows")).toBeInTheDocument();
  expect(screen.getByText("3 of 4 columns")).toBeInTheDocument();
  expect(screen.getByText("2 clean rows")).toBeInTheDocument();
  expect(screen.getByText("$1,200.50")).toBeInTheDocument();
  expect(screen.getAllByText("Full name").length).toBeGreaterThan(0);
  expect(track).toHaveBeenCalledWith("demo_import_finished", { industry: "crm", rows_out: 2, invalid_data_behavior: "REMOVE_INVALID_ROWS" });
  // Run it again opens the importer once more, with the same sample file loaded.
  const fetchMock = jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob(["a,b"])) });
  (global as any).fetch = fetchMock;
  uploader = null;
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Run it again" }));
  });
  expect(fetchMock).toHaveBeenCalledWith("/samples/contacts-export.csv");
  expect(uploader.settings.initialFile).toBeTruthy();
  expect(track).toHaveBeenCalledWith("demo_importer_opened", { industry: "crm", mode: "embedded", own_file: false, via: "run again" });
});
