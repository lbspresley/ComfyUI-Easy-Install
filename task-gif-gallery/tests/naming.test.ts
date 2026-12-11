import { describe, expect, it } from "vitest";
import { buildGifName, compareByN, formatUtcYyyymmdd, parseGifName } from "@/lib/naming";

describe("naming", () => {
  it("builds UTC YYYYMMDD names", () => {
    const d = new Date(Date.UTC(2026, 2, 11, 15, 30, 0));
    expect(formatUtcYyyymmdd(d)).toBe("20260311");
    expect(buildGifName(1, d)).toBe("1-20260311.gif");
    expect(buildGifName(12, d)).toBe("12-20260311.gif");
  });

  it("round-trips parseGifName", () => {
    const parsed = parseGifName("3-20260311.gif");
    expect(parsed).toEqual({ n: 3, yyyymmdd: "20260311" });
    expect(parseGifName("bad.gif")).toBeNull();
    expect(parseGifName("01-20260311.gif")).toEqual({ n: 1, yyyymmdd: "20260311" });
  });

  it("sorts by n", () => {
    const items = [{ n: 10 }, { n: 2 }, { n: 1 }];
    items.sort(compareByN);
    expect(items.map((i) => i.n)).toEqual([1, 2, 10]);
  });

  it("rejects non-positive n", () => {
    expect(() => buildGifName(0)).toThrow();
  });
});
