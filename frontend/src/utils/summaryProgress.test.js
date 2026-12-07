import { describe, expect, it } from "vitest";
import { describeProgress, progressBar } from "./summaryProgress";

describe("describeProgress", () => {
  it("says how many parts of the document are done", () => {
    expect(describeProgress({ phase: "PARTS", done: 2, of: 5 })).toBe("Reading the document: 2 of 5 parts done");
  });

  it("says how far the combining of the notes is", () => {
    expect(describeProgress({ phase: "COMBINING", done: 1, of: 2 })).toBe("Combining the notes: 1 of 2 done");
  });

  it("says when the final summary is being written", () => {
    expect(describeProgress({ phase: "WRITING", done: 0, of: 0 })).toBe("Writing the summary...");
  });

  it("copes with no news yet and with a phase it does not know", () => {
    expect(describeProgress(null)).toBe("Starting...");
    expect(describeProgress({ phase: "SOMETHING_NEW", done: 0, of: 0 })).toBe("Working...");
  });
});

describe("progressBar", () => {
  it("fills up while parts or notes are counted", () => {
    expect(progressBar({ phase: "PARTS", done: 2, of: 5 })).toEqual({ value: 2, max: 5 });
    expect(progressBar({ phase: "COMBINING", done: 0, of: 3 })).toEqual({ value: 0, max: 3 });
  });

  it("is unknown while writing, or before the first news", () => {
    expect(progressBar({ phase: "WRITING", done: 0, of: 0 })).toBeNull();
    expect(progressBar(null)).toBeNull();
  });
});