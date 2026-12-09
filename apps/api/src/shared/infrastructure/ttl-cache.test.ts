import { describe, expect, it, vi } from "vitest";
import { TtlCache } from "./ttl-cache";

describe("TtlCache", () => {
  it("expires entries after the ttl", () => {
    let now = 0;
    const cache = new TtlCache<number>(1000, 10, () => now);
    cache.set("a", 1);
    now = 999;
    expect(cache.get("a")).toBe(1);
    now = 1000;
    expect(cache.get("a")).toBeUndefined();
  });

  it("drops the oldest entry when full", () => {
    const cache = new TtlCache<number>(1000, 2);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    expect([cache.get("a"), cache.get("b"), cache.get("c")]).toEqual([undefined, 2, 3]);
  });

  it("shares one load between concurrent callers and caches it", async () => {
    const cache = new TtlCache<string>(1000);
    const load = vi.fn(async () => "v");
    const results = await Promise.all([cache.getOrLoad("k", load), cache.getOrLoad("k", load)]);
    await cache.getOrLoad("k", load);
    expect(results).toEqual(["v", "v"]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not cache a failed load", async () => {
    const cache = new TtlCache<string>(1000);
    await expect(cache.getOrLoad("k", async () => Promise.reject(new Error("down")))).rejects.toThrow("down");
    await expect(cache.getOrLoad("k", async () => "ok")).resolves.toBe("ok");
  });
});
