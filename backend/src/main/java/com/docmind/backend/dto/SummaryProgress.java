package com.docmind.backend.dto;

// What the server tells the screen while it writes a summary.
//   PARTS      the parts of the document are summarized one by one (done of of)
//   COMBINING  many partial summaries are combined into fewer (done of of)
//   WRITING    the final summary is being written (done and of are 0)
public record SummaryProgress(String phase, int done, int of) {
}