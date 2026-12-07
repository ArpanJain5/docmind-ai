// The words under the progress bar while a summary is written.
// progress is what the server sends: { phase: "PARTS" | "COMBINING" | "WRITING", done, of }.
export function describeProgress(progress) {
  if (!progress) return "Starting...";
  if (progress.phase === "PARTS") {
    return `Reading the document: ${progress.done} of ${progress.of} parts done`;
  }
  if (progress.phase === "COMBINING") {
    return `Combining the notes: ${progress.done} of ${progress.of} done`;
  }
  if (progress.phase === "WRITING") return "Writing the summary...";
  return "Working...";
}

// { value, max } for a bar that fills up, or null when we cannot tell how far we are
export function progressBar(progress) {
  const counting = progress && (progress.phase === "PARTS" || progress.phase === "COMBINING");
  if (!counting || !(progress.of > 0)) return null;
  return { value: progress.done, max: progress.of };
}