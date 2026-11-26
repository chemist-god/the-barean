import { describe, expect, it } from "vitest";
import { createRefreshLock } from "./refresh-lock";

describe("createRefreshLock", () => {
  it("runs once while concurrent callers wait", async () => {
    const lock = createRefreshLock();
    let calls = 0;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const run = () => {
      calls += 1;
      return gate.then(() => "rotated");
    };

    const first = lock.share("session", run);
    const second = lock.share("session", run);
    release();

    await expect(Promise.all([first, second])).resolves.toEqual([
      "rotated",
      "rotated",
    ]);
    expect(calls).toBe(1);
  });

  it("reuses a successful rotation for a late caller with the same key", async () => {
    let now = 1_000;
    const lock = createRefreshLock(() => now, 15_000);
    let calls = 0;
    const run = async () => {
      calls += 1;
      return "rotated";
    };

    await expect(lock.share("session", run)).resolves.toBe("rotated");
    now = 2_000;
    await expect(lock.share("session", run)).resolves.toBe("rotated");
    expect(calls).toBe(1);

    now = 20_000;
    await expect(lock.share("session", run)).resolves.toBe("rotated");
    expect(calls).toBe(2);
  });

  it("does not remember a failed rotation", async () => {
    const lock = createRefreshLock();
    let calls = 0;
    const run = async () => {
      calls += 1;
      return null;
    };

    await expect(lock.share("session", run)).resolves.toBeNull();
    await expect(lock.share("session", run)).resolves.toBeNull();
    expect(calls).toBe(2);
  });
});
