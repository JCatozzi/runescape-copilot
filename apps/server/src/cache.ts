export interface Cached<T> {
  value: T;
  updatedAt: number;
}

/**
 * Loads on demand and keeps the value for `ttl` ms. Everyone asking at once
 * shares one request. If a refresh fails, the old value is served and the next
 * try waits `retry` ms, so an outage doesn't turn into a flood of requests.
 */
export function cached<T>(
  load: () => Promise<T>,
  { ttl, retry = 15_000, now = Date.now }: { ttl: number; retry?: number; now?: () => number },
): () => Promise<Cached<T>> {
  let current: Cached<T> | undefined;
  let pending: Promise<Cached<T>> | undefined;
  let failure: { error: unknown; at: number } | undefined;

  const orOld = (error: unknown): Cached<T> => {
    if (current) return current;
    throw error;
  };

  return async () => {
    if (current && now() - current.updatedAt < ttl) return current;
    if (failure && now() - failure.at < retry) return orOld(failure.error);
    pending ??= load()
      .then(
        (value) => {
          failure = undefined;
          return (current = { value, updatedAt: now() });
        },
        (error: unknown) => {
          failure = { error, at: now() };
          console.error("Refresh failed:", error);
          return orOld(error);
        },
      )
      .finally(() => {
        pending = undefined;
      });
    return pending;
  };
}
