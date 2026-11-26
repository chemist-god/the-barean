import { describe, expect, it } from "vitest";
import { returnPathFromReferer, safeReturnPath } from "./return-to";

describe("safeReturnPath", () => {
  it("keeps a same-origin path and its query", () => {
    expect(safeReturnPath("/o/city-of-hope-demo")).toBe(
      "/o/city-of-hope-demo",
    );
    expect(safeReturnPath("/o/city-of-hope-demo?tab=people")).toBe(
      "/o/city-of-hope-demo?tab=people",
    );
  });

  it("rejects external, protocol-relative, and refresh-loop targets", () => {
    expect(safeReturnPath("https://evil.example/o")).toBeNull();
    expect(safeReturnPath("//evil.example")).toBeNull();
    expect(safeReturnPath("/\\evil.example")).toBeNull();
    expect(safeReturnPath("/%5Cevil")).toBeNull();
    expect(safeReturnPath("/api/session/refresh?returnTo=/o/a")).toBeNull();
    expect(safeReturnPath("")).toBeNull();
    expect(safeReturnPath(null)).toBeNull();
  });
});

describe("returnPathFromReferer", () => {
  it("accepts only the current origin", () => {
    expect(
      returnPathFromReferer(
        "http://localhost:3000/o/city-of-hope-demo",
        "http://localhost:3000",
      ),
    ).toBe("/o/city-of-hope-demo");
    expect(
      returnPathFromReferer(
        "https://evil.example/o/city-of-hope-demo",
        "http://localhost:3000",
      ),
    ).toBeNull();
  });
});
