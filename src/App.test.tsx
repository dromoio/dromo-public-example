import { render, screen, fireEvent } from "@testing-library/react";
import { DemoPage } from "./demo/DemoPage";

test("shows the demo with a sample file picked", () => {
  render(<DemoPage />);
  expect(screen.getByText(/Bring a messy file/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Import with Dromo" })).toBeInTheDocument();
  expect(screen.getAllByText(/Book a demo/).length).toBeGreaterThan(0);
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
});
