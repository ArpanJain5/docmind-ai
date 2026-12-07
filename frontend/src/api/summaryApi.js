import { ApiError, request, requestStream } from "./http";
import { readEventStream } from "./eventStream";

// The general messages in http.js do not fit here (for example 422 means "too long", not "unreadable")
function summaryMessage(status, fallback) {
  if (status === 400) return "This document has no readable text, so it cannot be summarized.";
  if (status === 404) return "That document was not found.";
  if (status === 409) return "A summary of this document is already being written.";
  if (status === 422) return "This document is too long to summarize.";
  return fallback;
}

// The saved summary of a document: { summary, createdAt }, or null when there is none yet
export async function fetchSummary(documentId) {
  try {
    return await request(`/documents/${documentId}/summary`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

// Writes (or writes again) the summary of a document.
// Calls onProgress({ phase, done, of }) while the document is read, and onToken(text) for each piece
// of the final summary. Resolves when the server says "done". Throws when it fails or is stopped.
export async function streamSummary(documentId, { onProgress, onToken }, signal) {
  let response;
  try {
    response = await requestStream(`/documents/${documentId}/summary/stream`, { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status !== 0) {
      throw new ApiError(error.status, summaryMessage(error.status, error.message));
    }
    throw error; // a stop (AbortError), or the server cannot be reached
  }

  let finished = false;
  await readEventStream(response, (event) => {
    if (event.name === "progress") {
      onProgress?.(event.data);
    } else if (event.name === "token") {
      onToken?.(event.data.text);
    } else if (event.name === "done") {
      finished = true;
    } else if (event.name === "error") {
      throw new ApiError(502, event.data.message || "The summary could not be written.");
    }
  });

  if (!finished) {
    throw new ApiError(0, "The connection closed before the summary was finished.");
  }
}