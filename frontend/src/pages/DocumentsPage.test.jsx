// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthContext } from "../auth/AuthContext";
import DocumentsPage from "./DocumentsPage";
import * as api from "../api/documentsApi";
import * as summaryApi from "../api/summaryApi";

vi.mock("../api/documentsApi", async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, fetchDocuments: vi.fn(), uploadDocument: vi.fn(), deleteDocument: vi.fn() };
});

vi.mock("../api/summaryApi", () => ({ fetchSummary: vi.fn(), streamSummary: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const doc = {
  id: 1,
  originalFilename: "report.pdf",
  sizeBytes: 2048,
  status: "READY",
  pageCount: 3,
  preview: "DocMind test article, page 1 This is a small test document",
  createdAt: "2026-11-03T10:00:00Z",
};

const scan = { ...doc, id: 2, originalFilename: "scan.pdf", status: "NO_TEXT", pageCount: 1, preview: null };
const oldRow = { ...doc, id: 3, originalFilename: "old.pdf", status: "UPLOADED", pageCount: null, preview: null };
const other = { ...doc, id: 4, originalFilename: "other.pdf" };

function renderPage() {
  const auth = { user: { displayName: "Arpan" }, logout() {} };
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter>
        <DocumentsPage />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

function choose(file) {
  const input = document.getElementById("pdf-input");
  fireEvent.change(input, { target: { files: [file] } });
}

describe("DocumentsPage", () => {
  it("shows the empty state", async () => {
    api.fetchDocuments.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/No documents yet/)).toBeTruthy();
  });

  it("shows the documents", async () => {
    api.fetchDocuments.mockResolvedValue([doc]);
    renderPage();
    expect(await screen.findByText("report.pdf")).toBeTruthy();
    expect(screen.getByText(/2 KB/)).toBeTruthy();
  });

    it("shows the status, the page count and the preview of a readable document", async () => {
    api.fetchDocuments.mockResolvedValue([doc]);
    renderPage();

    expect(await screen.findByText("Text ready")).toBeTruthy();
    expect(screen.getByText(/3 pages/)).toBeTruthy();
    expect(screen.getByText(/DocMind test article, page 1/)).toBeTruthy();
  });

  it("explains a PDF without text", async () => {
    api.fetchDocuments.mockResolvedValue([scan]);
    renderPage();

    expect(await screen.findByText("No text found")).toBeTruthy();
    expect(screen.getByText(/looks like a scan/)).toBeTruthy();
    expect(screen.getByText(/1 page(?!s)/)).toBeTruthy();
  });

  it("handles an old row that was never read", async () => {
    api.fetchDocuments.mockResolvedValue([oldRow]);
    renderPage();

    expect(await screen.findByText("Not read yet")).toBeTruthy();
    expect(screen.queryByText(/pages?\b/)).toBeNull(); // no page count to show
  });
  
  it("shows an error with a retry that works", async () => {
    api.fetchDocuments.mockRejectedValueOnce(new Error("Cannot reach the server."));
    api.fetchDocuments.mockResolvedValueOnce([doc]);
    renderPage();

    expect(await screen.findByText("Cannot reach the server.")).toBeTruthy();
    fireEvent.click(screen.getByText("Try again"));
    expect(await screen.findByText("report.pdf")).toBeTruthy();
  });

  it("refuses a non-PDF in the browser without calling the server", async () => {
    api.fetchDocuments.mockResolvedValue([]);
    renderPage();
    await screen.findByText(/No documents yet/);

    choose(new File(["hi"], "photo.png", { type: "image/png" }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/PDF/);
    expect(api.uploadDocument).not.toHaveBeenCalled();
  });

  it("uploads a PDF and adds it to the top of the list", async () => {
    api.fetchDocuments.mockResolvedValue([]);
    api.uploadDocument.mockResolvedValue(doc);
    renderPage();
    await screen.findByText(/No documents yet/);

    choose(new File(["%PDF-1.4"], "report.pdf", { type: "application/pdf" }));

    expect(await screen.findByText("report.pdf")).toBeTruthy();
    expect(api.uploadDocument).toHaveBeenCalledTimes(1);
  });

  it("shows the server's message when an upload fails", async () => {
    api.fetchDocuments.mockResolvedValue([]);
    api.uploadDocument.mockRejectedValue(new Error("Only real PDF files are accepted."));
    renderPage();
    await screen.findByText(/No documents yet/);

    choose(new File(["not a pdf"], "fake.pdf", { type: "application/pdf" }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/real PDF/);
  });

  it("deletes a document after confirmation", async () => {
    api.fetchDocuments.mockResolvedValue([doc]);
    api.deleteDocument.mockResolvedValue(null);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderPage();

    fireEvent.click(await screen.findByLabelText("Delete report.pdf"));

    await waitFor(() => expect(screen.queryByText("report.pdf")).toBeNull());
    expect(api.deleteDocument).toHaveBeenCalledWith(1);
  });

  it("does nothing when the person cancels the delete", async () => {
    api.fetchDocuments.mockResolvedValue([doc]);
    vi.spyOn(window, "confirm").mockReturnValue(false);
    renderPage();

    fireEvent.click(await screen.findByLabelText("Delete report.pdf"));

    expect(api.deleteDocument).not.toHaveBeenCalled();
    expect(screen.getByText("report.pdf")).toBeTruthy();
  });
});

describe("DocumentsPage and summaries", () => {
  it("shows the progress while a summary is written, then the summary", async () => {
    api.fetchDocuments.mockResolvedValue([doc]);
    let finish;
    summaryApi.streamSummary.mockImplementation(
      (id, handlers) =>
        new Promise((resolve) => {
          handlers.onProgress({ phase: "PARTS", done: 1, of: 3 });
          handlers.onToken("**Main idea** ");
          handlers.onToken("of the report");
          finish = resolve;
        })
    );
    renderPage();

    fireEvent.click(await screen.findByLabelText("Summarize report.pdf"));

    expect(await screen.findByText("Reading the document: 1 of 3 parts done")).toBeTruthy();
    expect(screen.getByText("Main idea").tagName).toBe("STRONG");
    expect(screen.getByRole("button", { name: "Stop" })).toBeTruthy();

    finish();
    expect(await screen.findByLabelText("Hide the summary of report.pdf")).toBeTruthy();
    expect(screen.queryByText(/parts done/)).toBeNull();
    expect(summaryApi.streamSummary).toHaveBeenCalledWith(1, expect.any(Object), expect.any(AbortSignal));
  });

  it("shows a saved summary without writing a new one", async () => {
    api.fetchDocuments.mockResolvedValue([{ ...doc, hasSummary: true }]);
    summaryApi.fetchSummary.mockResolvedValue({ summary: "The saved summary", createdAt: "2026-11-27T10:00:00Z" });
    renderPage();

    fireEvent.click(await screen.findByLabelText("Show the summary of report.pdf"));

    expect(await screen.findByText("The saved summary")).toBeTruthy();
    expect(summaryApi.fetchSummary).toHaveBeenCalledWith(1);
    expect(summaryApi.streamSummary).not.toHaveBeenCalled();
  });

  it("writes a new summary when the list said there was one but the server has none", async () => {
    api.fetchDocuments.mockResolvedValue([{ ...doc, hasSummary: true }]);
    summaryApi.fetchSummary.mockResolvedValue(null);
    summaryApi.streamSummary.mockImplementation(async (id, handlers) => handlers.onToken("A new summary"));
    renderPage();

    fireEvent.click(await screen.findByLabelText("Show the summary of report.pdf"));

    expect(await screen.findByText("A new summary")).toBeTruthy();
    expect(summaryApi.streamSummary).toHaveBeenCalledTimes(1);
  });

  it("stops the summary when the person presses Stop", async () => {
    api.fetchDocuments.mockResolvedValue([doc]);
    summaryApi.streamSummary.mockImplementation(
      (id, handlers, signal) =>
        new Promise((resolve, reject) => {
          signal.addEventListener("abort", () => reject(Object.assign(new Error("stopped"), { name: "AbortError" })));
        })
    );
    renderPage();

    fireEvent.click(await screen.findByLabelText("Summarize report.pdf"));
    fireEvent.click(await screen.findByRole("button", { name: "Stop" }));

    expect(await screen.findByText(/Nothing was saved/)).toBeTruthy();
    expect(screen.getByLabelText("Summarize report.pdf")).toBeTruthy(); // can be started again
  });

  it("shows why a summary could not be written", async () => {
    api.fetchDocuments.mockResolvedValue([doc]);
    summaryApi.streamSummary.mockRejectedValue(new Error("This document is too long to summarize."));
    renderPage();

    fireEvent.click(await screen.findByLabelText("Summarize report.pdf"));

    expect((await screen.findByRole("alert")).textContent).toBe("This document is too long to summarize.");
  });

  it("writes only one summary at a time", async () => {
    api.fetchDocuments.mockResolvedValue([doc, other]);
    summaryApi.streamSummary.mockImplementation(() => new Promise(() => {})); // never finishes
    renderPage();

    fireEvent.click(await screen.findByLabelText("Summarize report.pdf"));

    await screen.findByRole("button", { name: "Stop" });
    expect(screen.getByLabelText("Summarize other.pdf").disabled).toBe(true);
  });

  it("can write the summary again, and hide it", async () => {
    api.fetchDocuments.mockResolvedValue([doc]);
    summaryApi.streamSummary.mockImplementation(async (id, handlers) => handlers.onToken("A summary"));
    renderPage();

    fireEvent.click(await screen.findByLabelText("Summarize report.pdf"));
    fireEvent.click(await screen.findByLabelText("Summarize report.pdf again"));
    await waitFor(() => expect(summaryApi.streamSummary).toHaveBeenCalledTimes(2));

    fireEvent.click(await screen.findByLabelText("Hide the summary of report.pdf"));
    expect(screen.queryByLabelText("Summary of report.pdf")).toBeNull();
    // The server has a summary now, so the button offers to show it
    expect(screen.getByLabelText("Show the summary of report.pdf")).toBeTruthy();
  });

  it("offers no summary for a document without readable text", async () => {
    api.fetchDocuments.mockResolvedValue([scan, oldRow]);
    renderPage();

    await screen.findByText("scan.pdf");
    expect(screen.queryByLabelText(/Summarize scan.pdf/)).toBeNull();
    expect(screen.queryByLabelText(/Summarize old.pdf/)).toBeNull();
  });
});