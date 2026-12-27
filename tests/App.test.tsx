import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/App";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
// Small steps let React render between timers, as it does in a browser.
async function advance(ms: number) {
  for (let left = ms; left > 0; left -= 50) await act(() => vi.advanceTimersByTimeAsync(50));
}
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const panel = (name: string) => within(screen.getByRole("region", { name }));

test("typing fast leaves the common version on the wrong list and the protected one right", async () => {
  render(<App />);
  await advance(4000);
  press("Type fast on a slow server");
  await advance(6000);
  expect(panel("Common version").getByText("Wrong list. You searched “lamp”, this is “l”.")).toBeTruthy();
  expect(panel("Protected version").getByRole("status").textContent).toBe("4 results for “lamp”");
  expect(panel("Protected version").getAllByText("cancelled")).toHaveLength(3);
});

test("the protected version recovers from two failures by itself", async () => {
  render(<App />);
  await advance(4000);
  press("Server fails twice");
  await advance(4000);
  expect(panel("Common version").getByText("Something went wrong.")).toBeTruthy();
  expect(panel("Protected version").getByRole("status").textContent).toBe("4 results for “tent”");
});

test("after an outage, trying again finishes the same search", async () => {
  render(<App />);
  await advance(4000);
  press("Server goes down, then returns");
  await advance(5000);
  press("Try again");
  await advance(1000);
  expect(panel("Protected version").getByRole("status").textContent).toBe("3 results for “stove”");
  expect((screen.getByLabelText("Search camping gear") as HTMLInputElement).value).toBe("stove");
});

test("a scenario started while the page loads still has a previous list to keep", async () => {
  render(<App />);
  await advance(100);
  press("Server goes down, then returns");
  await advance(5000);
  expect(panel("Protected version").getByRole("status").textContent).toMatch(/list below is from the previous search/);
  expect(panel("Protected version").getByText("Alpine tent")).toBeTruthy();
});

test("a scenario can be played again, even halfway through", async () => {
  render(<App />);
  press("Type fast on a slow server");
  await advance(1500);
  for (let i = 0; i < 2; i++) {
    press("Type fast on a slow server");
    await advance(6000);
    expect(panel("Common version").getAllByText("arrived late, shown anyway")).toHaveLength(3);
    expect(panel("Protected version").getAllByText("cancelled")).toHaveLength(3);
  }
});

test("typing takes over from a running scenario", async () => {
  render(<App />);
  await advance(4000);
  press("Type fast on a slow server");
  await advance(900);
  fireEvent.change(screen.getByLabelText("Search camping gear"), { target: { value: "zzz" } });
  await advance(6000);
  expect((screen.getByLabelText("Search camping gear") as HTMLInputElement).value).toBe("zzz");
  expect(panel("Protected version").getByText(/No products match/)).toBeTruthy();
});

test("the page switches to Portuguese", () => {
  render(<App />);
  press("Português");
  expect(document.documentElement.lang).toBe("pt-BR");
  expect(screen.getByRole("region", { name: "Versão protegida" })).toBeTruthy();
});
