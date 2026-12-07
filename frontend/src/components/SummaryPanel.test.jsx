// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import SummaryPanel from "./SummaryPanel";

afterEach(cleanup);

function renderPanel(state, onStop = () => {}) {
  return render(<SummaryPanel documentName="report.pdf" state={state} onStop={onStop} />);
}

describe("SummaryPanel", () => {
  it("shows how far the summary is, with a Stop button", () => {
    const onStop = vi.fn();
    renderPanel({ status: "running", progress: { phase: "PARTS", done: 2, of: 5 }, text: "" }, onStop);

    expect(screen.getByText("Reading the document: 2 of 5 parts done")).toBeTruthy();
    expect(screen.getByLabelText("Summary progress")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("shows the summary as formatted text", () => {
    renderPanel({ status: "done", text: "**Main idea**\n\n- first point\n- second point" });

    expect(screen.getByText("Main idea").tagName).toBe("STRONG");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("shows the text that has arrived while the rest is still coming", () => {
    renderPanel({ status: "running", progress: { phase: "WRITING", done: 0, of: 0 }, text: "The first words" });

    expect(screen.getByText("Writing the summary...")).toBeTruthy();
    expect(screen.getByText("The first words")).toBeTruthy();
  });

  it("says that a stopped summary was not saved", () => {
    renderPanel({ status: "stopped", text: "half a summary" });

    expect(screen.getByText(/Nothing was saved/)).toBeTruthy();
  });

  it("shows an error as an alert", () => {
    renderPanel({ status: "error", message: "This document is too long to summarize." });

    expect(screen.getByRole("alert").textContent).toBe("This document is too long to summarize.");
  });

  it("says that the saved summary is being loaded, and names the document", () => {
    renderPanel({ status: "loading", text: "" });

    expect(screen.getByText("Loading the saved summary...")).toBeTruthy();
    expect(screen.getByLabelText("Summary of report.pdf")).toBeTruthy();
  });
});