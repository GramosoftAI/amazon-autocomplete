import type { AutocompleteSuggestionItem } from "../types/autocomplete";

export function csvSafeCell(value: unknown): string {
  let str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function sanitizeFilenameSegment(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "keywords"
  );
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function buildCsv(items: AutocompleteSuggestionItem[], query: string, domain: string): string {
  const headers = ["Position", "Suggestion", "Type", "Department", "Query", "Domain", "Search URL"];
  const rows = items.map((r) =>
    [r.position, r.value, r.type, r.department, query, domain, r.search_url]
      .map(csvSafeCell)
      .join(",")
  );
  return [headers.map(csvSafeCell).join(","), ...rows].join("\r\n");
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
