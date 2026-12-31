import { describe, expect, it } from "vitest";
import { short } from "./format.ts";
import { parseSaved } from "./store.ts";

describe("parseSaved", () => {
  it("starts with defaults when nothing useful is saved", () => {
    for (const text of [null, "", "{", "[]", "7"]) {
      expect(parseSaved(text).favourites).toContain("plank-make-mahogany");
    }
  });

  it("keeps an empty favourites list", () => {
    expect(parseSaved('{"favourites":[]}').favourites).toEqual([]);
  });

  it("drops anything that no longer exists", () => {
    const saved = parseSaved(JSON.stringify({
      favourites: ["gone", "plank-make-oak", "plank-make-oak"],
      setups: { "plank-make-oak": { way: "gone", options: { vouchers: "vouchers", gone: "x" } } },
      custom: [{ id: "broken" }],
      order: "gone",
    }));
    expect(saved.favourites).toEqual(["plank-make-oak"]);
    expect(saved.setups["plank-make-oak"]).toEqual({ options: { vouchers: "vouchers" } });
    expect(saved.custom).toEqual([]);
    expect(saved.order).toBe("mine");
  });
});

it("shortens numbers", () => {
  expect([443, -1954, 822_714, 999_960, 1_148_400, 0, -0.2].map((n) => short(n, true)))
    .toEqual(["+443", "-1,954", "+822.7k", "+1.00m", "+1.15m", "0", "0"]);
});
