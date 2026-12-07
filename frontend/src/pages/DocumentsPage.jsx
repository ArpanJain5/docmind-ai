import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { usePageTitle } from "../hooks/usePageTitle";
import {
  deleteDocument,
  fetchDocuments,
  uploadDocument,
  validateFile,
} from "../api/documentsApi";
import { fetchSummary, streamSummary } from "../api/summaryApi";
import SummaryPanel from "../components/SummaryPanel";
import { describeStatus } from "../utils/documentStatus";
import { formatPages, formatSize } from "../utils/format";
import "./DocumentsPage.css";

// "2 KB · 3 pages · 04/11/2026" (old rows have no page count, so it is left out)
function describeMeta(doc) {
  const parts = [formatSize(doc.sizeBytes)];
  if (doc.pageCount != null) parts.push(formatPages(doc.pageCount));
  parts.push(new Date(doc.createdAt).toLocaleDateString());
  return parts.join(" · ");
}

function DocumentsPage() {
  usePageTitle("Documents");
  const { user, logout } = useAuth();

  // The list has four faces: loading, error, ready (empty or not)
  const [list, setList] = useState({ status: "loading", docs: [], message: "" });
  const [attempt, setAttempt] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const fileInput = useRef(null);

  // The summaries that are open on the page: { [documentId]: { status, progress, text, message } }
  const [summaries, setSummaries] = useState({});
  const stopRef = useRef(null); // lets the Stop button end the summary that is being written
  const summaryBusy = Object.values(summaries).some(
    (summary) => summary.status === "running" || summary.status === "loading"
  );

  useEffect(() => {
    let cancelled = false;
    fetchDocuments()
      .then((docs) => {
        if (!cancelled) setList({ status: "ready", docs, message: "" });
      })
      .catch((error) => {
        if (!cancelled) setList({ status: "error", docs: [], message: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // Leaving the page stops a summary that is still being written
  useEffect(() => {
    return () => stopRef.current?.abort();
  }, []);

  function retry() {
    setList({ status: "loading", docs: [], message: "" });
    setAttempt((n) => n + 1);
  }

  async function handleFileChosen(event) {
    const file = event.target.files[0];
    event.target.value = ""; // so choosing the same file again still works
    if (!file) return;

    const problem = validateFile(file);
    if (problem) {
      setActionError(problem);
      return;
    }

    setActionError("");
    setProgress(0);
    setUploading(true);
    try {
      const created = await uploadDocument(file, { onProgress: setProgress });
      setList((current) => ({ ...current, docs: [created, ...current.docs] }));
    } catch (error) {
      setActionError(error.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(doc) {
    if (!window.confirm(`Delete "${doc.originalFilename}"? This cannot be undone.`)) return;

    setActionError("");
    setDeletingId(doc.id);
    try {
      await deleteDocument(doc.id);
      setList((current) => ({ ...current, docs: current.docs.filter((d) => d.id !== doc.id) }));
    } catch (error) {
      setActionError(error.message);
    } finally {
      setDeletingId(null);
    }
  }

  // ---- summaries ----
  function changeSummary(id, changes) {
    setSummaries((current) => ({ ...current, [id]: { ...current[id], ...changes } }));
  }

  function hideSummary(id) {
    setSummaries((current) => {
      const rest = { ...current };
      delete rest[id];
      return rest;
    });
  }

  // Writes (or writes again) the summary, and shows how far it is
  async function writeSummary(doc) {
    const controller = new AbortController();
    stopRef.current = controller;
    changeSummary(doc.id, { status: "running", progress: null, text: "", message: "" });

    try {
      await streamSummary(
        doc.id,
        {
          onProgress: (info) => changeSummary(doc.id, { progress: info }),
          onToken: (piece) =>
            setSummaries((current) => ({
              ...current,
              [doc.id]: { ...current[doc.id], text: (current[doc.id]?.text ?? "") + piece },
            })),
        },
        controller.signal
      );
      changeSummary(doc.id, { status: "done", progress: null });
      // From now on the server has a saved summary for this document
      setList((current) => ({
        ...current,
        docs: current.docs.map((d) => (d.id === doc.id ? { ...d, hasSummary: true } : d)),
      }));
    } catch (error) {
      if (error.name === "AbortError") {
        changeSummary(doc.id, { status: "stopped", progress: null });
      } else {
        changeSummary(doc.id, { status: "error", progress: null, message: error.message });
      }
    } finally {
      stopRef.current = null;
    }
  }

  // Shows the saved summary (nobody pays for it twice), or writes one when there is none
  async function showSavedSummary(doc) {
    changeSummary(doc.id, { status: "loading", text: "", message: "" });
    try {
      const saved = await fetchSummary(doc.id);
      if (saved) {
        changeSummary(doc.id, { status: "done", text: saved.summary });
      } else {
        await writeSummary(doc); // the list was out of date
      }
    } catch (error) {
      changeSummary(doc.id, { status: "error", message: error.message });
    }
  }

  return (
    <div className="docs-page">
      <div className="docs-header">
        <h1>My documents</h1>
        <div className="docs-actions">
          <span className="docs-user">{user.displayName}</span>
          <Link className="docs-link" to="/chat">
            Back to chat
          </Link>
          <button className="docs-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </div>

      <div className="docs-upload">
        <input
          ref={fileInput}
          id="pdf-input"
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChosen}
          hidden
        />
        <button
          className="primary-btn"
          onClick={() => fileInput.current.click()}
          disabled={uploading || list.status !== "ready"}
        >
          {uploading ? "Uploading..." : "Upload a PDF"}
        </button>
        <span className="docs-hint">PDF only, up to 5 MB</span>

        {uploading && (
          <div className="docs-progress">
            <progress value={progress} max="100" aria-label="Upload progress" />
            <span>{progress}%</span>
          </div>
        )}
      </div>

      {actionError && (
        <p className="docs-error" role="alert">
          {actionError}
        </p>
      )}

      {list.status === "loading" && (
        <p className="docs-status" role="status">
          Loading your documents...
        </p>
      )}

      {list.status === "error" && (
        <div className="docs-status" role="alert">
          <p>{list.message}</p>
          <button className="docs-btn" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {list.status === "ready" && list.docs.length === 0 && (
        <p className="docs-status">No documents yet. Upload your first PDF above.</p>
      )}

      {list.status === "ready" && list.docs.length > 0 && (
        <ul className="docs-list">
          {list.docs.map((doc) => {
            const status = describeStatus(doc.status);
            const summary = summaries[doc.id];
            return (
              <li key={doc.id} className="docs-item">
                <div className="docs-info">
                  <div className="docs-top">
                    <span className="docs-name">{doc.originalFilename}</span>
                    <span className={`docs-badge docs-badge-${status.tone}`}>{status.label}</span>
                  </div>
                  <span className="docs-meta">{describeMeta(doc)}</span>
                  {doc.status === "READY" && doc.preview && (
                    <p className="docs-preview">{doc.preview}</p>
                  )}
                  {doc.status === "NO_TEXT" && (
                    <p className="docs-note">
                      No text found. This looks like a scan or an image-only PDF, which DocMind
                      cannot read yet.
                    </p>
                  )}
                </div>

                <div className="docs-buttons">
                  {doc.status === "READY" &&
                    (summary?.status === "done" ? (
                      <>
                        <button
                          className="docs-btn"
                          onClick={() => hideSummary(doc.id)}
                          aria-label={`Hide the summary of ${doc.originalFilename}`}
                        >
                          Hide summary
                        </button>
                        <button
                          className="docs-btn"
                          onClick={() => writeSummary(doc)}
                          disabled={summaryBusy}
                          aria-label={`Summarize ${doc.originalFilename} again`}
                        >
                          Summarize again
                        </button>
                      </>
                    ) : (
                      <button
                        className="docs-btn"
                        onClick={() => (doc.hasSummary ? showSavedSummary(doc) : writeSummary(doc))}
                        disabled={summaryBusy}
                        aria-label={
                          doc.hasSummary
                            ? `Show the summary of ${doc.originalFilename}`
                            : `Summarize ${doc.originalFilename}`
                        }
                      >
                        {doc.hasSummary ? "Show summary" : "Summarize"}
                      </button>
                    ))}
                  <button
                    className="docs-btn docs-delete"
                    onClick={() => handleDelete(doc)}
                    disabled={deletingId === doc.id}
                    aria-label={`Delete ${doc.originalFilename}`}
                  >
                    {deletingId === doc.id ? "Deleting..." : "Delete"}
                  </button>
                </div>

                {summary && (
                  <SummaryPanel
                    documentName={doc.originalFilename}
                    state={summary}
                    onStop={() => stopRef.current?.abort()}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default DocumentsPage;