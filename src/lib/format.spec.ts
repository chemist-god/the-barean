import { describe, expect, it } from "vitest";

import { actionLabel, formatDate, formatDateTime } from "./format";

describe("format", () => {
  it("formats in Africa/Accra regardless of the host zone", () => {
    expect(formatDate("2026-11-27T23:30:00.000Z")).toMatch(/27 Nov 2026/);
    expect(formatDateTime("2026-11-27T23:30:00.000Z")).toMatch(/23:30|11:30/);
  });

  it("never shows a fabricated date", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("garbage")).toBe("—");
  });

  it("labels catalogue actions and passes unknown ones through", () => {
    expect(actionLabel("person.read")).toBe("Read people");
    expect(actionLabel("future.thing")).toBe("future.thing");
  });
});
