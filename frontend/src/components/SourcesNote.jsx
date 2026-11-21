import { describePages } from "../utils/format";
import "./DocumentChat.css";

// Under an answer about a document: which parts of the document the answer is based on.
// Click it to read what that means. sources.mode is WHOLE, PAGES or EXCERPTS (see the backend).
function SourcesNote({ sources, documentName }) {
  if (!sources) return null;

  const name = documentName ?? "the document";
  let summary;
  let explanation;

  if (sources.mode === "WHOLE") {
    summary = "the whole document";
    explanation = `DocMind read all of ${name} to answer.`;
  } else if (sources.mode === "PAGES" && sources.pages?.length > 0) {
    summary = describePages(sources.pages);
    explanation =
      `DocMind read these pages of ${name} to answer. A long document is searched, ` +
      "so pages that do not match the question were not used.";
  } else {
    summary = "parts of the document";
    explanation =
      `DocMind read the parts of ${name} that match the question. ` +
      "Page numbers are not available for this document. Upload it again to get them.";
  }

  return (
    <details className="docchat-sources">
      <summary>
        <span aria-hidden="true">📎 </span>
        Sources: {summary}
      </summary>
      <p>{explanation}</p>
    </details>
  );
}

export default SourcesNote;