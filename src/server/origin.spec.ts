import { describe, expect, it } from "vitest";

import { isSameOriginRequest } from "./origin";

const base = { method: "POST", host: "localhost:3000" };

describe("isSameOriginRequest", () => {
  it("accepts a same-origin fetch", () => {
    expect(
      isSameOriginRequest({
        ...base,
        origin: "http://localhost:3000",
        secFetchSite: "same-origin",
      }),
    ).toBe(true);
  });

  it("rejects another site, a sibling port, and a missing origin without fetch metadata", () => {
    expect(
      isSameOriginRequest({ ...base, origin: "https://evil.example", secFetchSite: "cross-site" }),
    ).toBe(false);
    expect(
      isSameOriginRequest({ ...base, origin: "http://localhost:4000", secFetchSite: null }),
    ).toBe(false);
    expect(isSameOriginRequest({ ...base, origin: null, secFetchSite: null })).toBe(false);
    expect(
      isSameOriginRequest({ ...base, origin: "http://localhost:3000", secFetchSite: "same-site" }),
    ).toBe(false);
    expect(isSameOriginRequest({ ...base, origin: "null", secFetchSite: null })).toBe(false);
  });
});
