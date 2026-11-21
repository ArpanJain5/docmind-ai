import { describe, expect, it } from "vitest";
import { describePages, formatPages, formatSize } from "./format";

describe("formatSize", () => {
  it("shows bytes, kilobytes and megabytes", () => {
    expect(formatSize(500)).toBe("500 B");
    expect(formatSize(1536)).toBe("2 KB");
    expect(formatSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

describe("formatPages", () => {
  it("uses the singular for one page", () => {
    expect(formatPages(1)).toBe("1 page");
    expect(formatPages(3)).toBe("3 pages");
  });
});

describe("describePages", () => {
  it("says page for a single page", () => {
    expect(describePages([{ from: 14, to: 14 }])).toBe("page 14");
  });

  it("says pages for several pages and writes a run of pages as a range", () => {
    expect(describePages([{ from: 1, to: 1 }, { from: 13, to: 14 }])).toBe("pages 1, 13-14");
    expect(describePages([{ from: 2, to: 5 }])).toBe("pages 2-5");
  });
});