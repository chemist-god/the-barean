import { createHash } from "node:crypto";

const DEFAULT_TTL_MS = 15_000;

type Success = { at: number; value: unknown };

/**
 * One Node process shares a refresh. A completed success is remembered briefly
 * so a second tab that still holds the old token does not rotate again.
 * A second instance needs a shared lock; this map does not cross processes.
 */
export function createRefreshLock(
  now: () => number = Date.now,
  ttlMs = DEFAULT_TTL_MS,
) {
  const inflight = new Map<string, Promise<unknown>>();
  const successes = new Map<string, Success>();

  return {
    share<T>(key: string, run: () => Promise<T | null>): Promise<T | null> {
      const remembered = successes.get(key);
      if (remembered && now() - remembered.at <= ttlMs) {
        return Promise.resolve(remembered.value as T);
      }
      const existing = inflight.get(key) as Promise<T | null> | undefined;
      if (existing) return existing;

      const promise = run()
        .then((value) => {
          if (value !== null) successes.set(key, { at: now(), value });
          return value;
        })
        .finally(() => {
          if (inflight.get(key) === promise) inflight.delete(key);
        });
      inflight.set(key, promise);
      return promise;
    },
  };
}

export function refreshLockKey(refreshToken: string): string {
  return createHash("sha256").update(refreshToken, "utf8").digest("hex");
}
