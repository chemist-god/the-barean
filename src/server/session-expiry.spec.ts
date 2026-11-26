import { describe, expect, it } from "vitest";
import { accessTokenNeedsRefresh } from "./session-expiry";

const now = Date.parse("2026-11-25T16:00:00.000Z");

describe("accessTokenNeedsRefresh", () => {
  it("refreshes inside the skew window and when the timestamp is unusable", () => {
    expect(
      accessTokenNeedsRefresh("2026-11-25T16:00:20.000Z", now),
    ).toBe(true);
    expect(
      accessTokenNeedsRefresh("2026-11-25T16:02:00.000Z", now),
    ).toBe(false);
    expect(accessTokenNeedsRefresh("not-a-date", now)).toBe(true);
  });
});
