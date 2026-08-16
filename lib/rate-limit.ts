/**
 * Minimal in-memory sliding-window limiter.
 * On serverless this is per-instance (best-effort); swap for Upstash/Redis
 * for hard guarantees. Documented in docs/ARCHITECTURE.md.
 */
class SlidingWindow {
  private hits = new Map<string, number[]>();
  constructor(private max: number, private windowMs: number) {}

  allow(key: string): boolean {
    const now = Date.now();
    const arr = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (arr.length >= this.max) {
      this.hits.set(key, arr);
      return false;
    }
    arr.push(now);
    this.hits.set(key, arr);
    return true;
  }

  reset(key: string) {
    this.hits.delete(key);
  }
}

export const loginLimiter = new SlidingWindow(5, 5 * 60 * 1000); // 5 tries / 5 min
export const reminderLimiter = new SlidingWindow(20, 60 * 60 * 1000); // 20 sends / hour / user
