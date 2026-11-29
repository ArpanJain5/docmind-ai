package com.docmind.backend.dto;

import java.time.Instant;

// A saved summary of a document
public record SummaryResponse(String summary, Instant createdAt) {
}