// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import SourcesNote from "./SourcesNote";

afterEach(cleanup);

describe("SourcesNote", () => {
  it("shows the pages an answer is based on", () => {
    const sources = { mode: "PAGES", pages: [{ from: 1, to: 1 }, { from: 13, to: 14 }] };
    render(<SourcesNote sources={sources} documentName="long.pdf" />);

    expect(screen.getByText("Sources: pages 1, 13-14")).toBeTruthy();
    expect(screen.getByText(/DocMind read these pages of long.pdf/)).toBeTruthy();
  });

  it("says page, not pages, for a single page", () => {
    render(<SourcesNote sources={{ mode: "PAGES", pages: [{ from: 14, to: 14 }] }} documentName="a.pdf" />);

    expect(screen.getByText("Sources: page 14")).toBeTruthy();
  });

  it("says the whole document was read for a short document", () => {
    render(<SourcesNote sources={{ mode: "WHOLE", pages: [] }} documentName="short.pdf" />);

    expect(screen.getByText("Sources: the whole document")).toBeTruthy();
    expect(screen.getByText("DocMind read all of short.pdf to answer.")).toBeTruthy();
  });

  it("explains that an older document has no page numbers", () => {
    render(<SourcesNote sources={{ mode: "EXCERPTS", pages: [] }} documentName="old.pdf" />);

    expect(screen.getByText("Sources: parts of the document")).toBeTruthy();
    expect(screen.getByText(/Upload it again to get them/)).toBeTruthy();
  });

  it("copes with a document that was deleted since", () => {
    render(<SourcesNote sources={{ mode: "WHOLE", pages: [] }} />);

    expect(screen.getByText("DocMind read all of the document to answer.")).toBeTruthy();
  });

  it("shows nothing without sources", () => {
    const { container } = render(<SourcesNote sources={null} documentName="a.pdf" />);

    expect(container.textContent).toBe("");
  });
});