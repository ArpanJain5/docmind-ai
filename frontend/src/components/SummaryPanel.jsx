import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { describeProgress, progressBar } from "../utils/summaryProgress";
import "./SummaryPanel.css";

// Links from AI text open in a new tab and cannot access our page
const markdownComponents = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

// The summary of one document. state: { status, progress, text, message }, where status is
// "loading" (the saved summary is fetched), "running", "done", "stopped" or "error".
function SummaryPanel({ documentName, state, onStop }) {
  const { status, progress, text, message } = state;
  const bar = progressBar(progress);

  return (
    <section className="summary-panel" aria-label={`Summary of ${documentName}`}>
      {status === "loading" && <p role="status">Loading the saved summary...</p>}

      {status === "running" && (
        <div className="summary-progress" role="status">
          <span>{describeProgress(progress)}</span>
          {bar ? (
            <progress value={bar.value} max={bar.max} aria-label="Summary progress" />
          ) : (
            <progress aria-label="Summary progress" />
          )}
          <button className="docs-btn" onClick={onStop}>
            Stop
          </button>
        </div>
      )}

      {text && (
        <div className="summary-text markdown">
          <Markdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {text}
          </Markdown>
        </div>
      )}

      {status === "stopped" && (
        <p className="summary-note">Stopped. Nothing was saved, so you can start again.</p>
      )}

      {status === "error" && (
        <p className="docs-error" role="alert">
          {message}
        </p>
      )}
    </section>
  );
}

export default SummaryPanel;