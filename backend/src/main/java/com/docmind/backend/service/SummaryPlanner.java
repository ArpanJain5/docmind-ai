package com.docmind.backend.service;

import java.util.ArrayList;
import java.util.List;

// Plans a summary of a long document: how to cut it into parts, and how to put the partial
// summaries into groups that fit into one AI request.
final class SummaryPlanner {

    private static final String SEPARATOR = "\n\n";

    private SummaryPlanner() {
    }

    // The document cut into parts of about partChars characters, at page or paragraph borders
    // where possible. A part does not repeat anything of the one before (no overlap).
    static List<String> parts(String text, int partChars) {
        List<String> parts = new ArrayList<>();
        for (TextChunker.Chunk chunk : TextChunker.split(text, partChars, 0)) {
            String part = text.substring(chunk.start(), chunk.end()).strip();
            if (!part.isEmpty()) {
                parts.add(part);
            }
        }
        return parts;
    }

    // Puts the items, in order, into groups. A group is as big as possible, but joined it is not longer
    // than maxChars (an item that is too long on its own gets a group of its own).
    static List<List<String>> group(List<String> items, int maxChars) {
        List<List<String>> groups = new ArrayList<>();
        List<String> current = new ArrayList<>();
        int size = 0;
        for (String item : items) {
            int extra = item.length() + (current.isEmpty() ? 0 : SEPARATOR.length());
            if (!current.isEmpty() && size + extra > maxChars) {
                groups.add(current);
                current = new ArrayList<>();
                size = 0;
                extra = item.length();
            }
            current.add(item);
            size += extra;
        }
        if (!current.isEmpty()) {
            groups.add(current);
        }
        return groups;
    }

    static String join(List<String> items) {
        return String.join(SEPARATOR, items);
    }
}