package com.docmind.backend.dto;

import com.docmind.backend.model.Document;
import com.docmind.backend.model.DocumentStatus;

import java.time.Instant;

// Note what is NOT here: the stored file name, the user, the full text and the summary itself.
public record DocumentResponse(Long id, String originalFilename, long sizeBytes,
                               DocumentStatus status, Integer pageCount, Integer charCount,
                               String preview, Instant createdAt, boolean hasSummary) {

    public static DocumentResponse from(Document document) {
        return new DocumentResponse(document.getId(), document.getOriginalFilename(),
                document.getSizeBytes(), document.getStatus(), document.getPageCount(),
                document.getCharCount(), document.getPreview(), document.getCreatedAt(),
                document.getSummary() != null);
    }
}