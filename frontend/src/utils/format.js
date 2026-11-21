// 1536 -> "2 KB". Used to show file sizes to people.
export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// [{from: 14, to: 14}] -> "page 14", [{from: 1, to: 1}, {from: 13, to: 14}] -> "pages 1, 13-14"
export function describePages(ranges) {
  const parts = ranges.map(({ from, to }) => (from === to ? String(from) : `${from}-${to}`));
  const onePage = ranges.length === 1 && ranges[0].from === ranges[0].to;
  return `${onePage ? "page" : "pages"} ${parts.join(", ")}`;
}

// 1 -> "1 page", 3 -> "3 pages"
export function formatPages(count) {
  return count === 1 ? "1 page" : `${count} pages`;
}