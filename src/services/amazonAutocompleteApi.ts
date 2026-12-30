import { getDomainMeta } from "../config/amazonAutocomplete";
import { buildApiRequestHeaders } from "../config/apiKey";
import type {
  AmazonAutocompleteRequestPayload,
  AutocompleteSuggestionItem,
  NormalizedAutocompleteResponse,
} from "../types/autocomplete";
import { validateEndpointUrl } from "../utils/validation";

/**
 * Live Amazon Autocomplete Extractor API client.
 *
 * TODO(security): For production multi-user deployments, route requests through
 * a server-side Backend-for-Frontend (BFF) that attaches X-API-Key from server
 * secrets so end-users do not pass API keys directly from the browser.
 */

function formatHost(domain: string): string {
  const clean = domain.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0] || "amazon.in";
  if (/^www\./i.test(clean)) return clean;
  return clean.includes("amazon.") ? `www.${clean}` : `www.amazon.${clean}`;
}

function formatTiming(rawTiming: unknown, fallbackSec: string): string {
  if (typeof rawTiming === "number" && Number.isFinite(rawTiming)) {
    return `${rawTiming.toFixed(2)}s`;
  }
  const str = String(rawTiming ?? "").trim();
  if (!str) return fallbackSec;
  return /s$/i.test(str) ? str : `${str}s`;
}

export async function runAmazonAutocompleteExtraction(params: {
  endpoint: string;
  apiKey?: string;
  payload: AmazonAutocompleteRequestPayload;
  signal?: AbortSignal;
}): Promise<NormalizedAutocompleteResponse> {
  const endpointCheck = validateEndpointUrl(params.endpoint);
  if (!endpointCheck.valid) {
    throw new Error(endpointCheck.message || "Invalid API endpoint URL.");
  }

  const headers = buildApiRequestHeaders(params.apiKey);
  const startedAt = performance.now();

  const res = await fetch(params.endpoint.trim(), {
    method: "POST",
    headers,
    body: JSON.stringify(params.payload),
    signal: params.signal,
    cache: "no-store",
  });

  const elapsedSec = `${((performance.now() - startedAt) / 1000).toFixed(2)}s`;
  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Authentication failed (HTTP ${res.status}). Check your X-API-Key in .env and restart dev server.`);
    }
    if (res.status === 429) {
      throw new Error("Rate limit exceeded (HTTP 429). Please wait a moment and retry.");
    }
    const serverMsg =
      typeof body.detail === "string"
        ? body.detail
        : typeof body.message === "string"
          ? body.message
          : typeof body.error === "string"
            ? body.error
            : `Request failed with HTTP ${res.status}.`;
    throw new Error(serverMsg);
  }

  const dataNode =
    body.data && typeof body.data === "object" && !Array.isArray(body.data)
      ? (body.data as Record<string, unknown>)
      : {};

  // Match GcrawlAI ExtractorResultViewer normalization order
  const rawList: unknown[] =
    Array.isArray(body.results) && body.results.length > 0
      ? body.results
      : Array.isArray(body.suggestions) && body.suggestions.length > 0
        ? body.suggestions
        : Array.isArray(dataNode.suggestions) && dataNode.suggestions.length > 0
          ? dataNode.suggestions
          : Array.isArray(body.products) && body.products.length > 0
            ? body.products
            : [];

  const resolvedDomain = String(body.domain ?? dataNode.domain ?? params.payload.domain).trim().toLowerCase() || getDomainMeta(params.payload.domain).domain;
  const host = formatHost(resolvedDomain);
  const department = String(body.department ?? dataNode.department ?? "aps").trim() || "aps";

  const firstObj = rawList.find(
    (entry): entry is Record<string, unknown> =>
      Boolean(entry) && typeof entry === "object" && !Array.isArray(entry)
  );
  const isEmptyPlaceholder =
    rawList.length === 1 &&
    firstObj &&
    firstObj.suggestions_count === 0 &&
    !("suggestion" in firstObj) &&
    !("value" in firstObj);

  const suggestions: AutocompleteSuggestionItem[] = isEmptyPlaceholder
    ? []
    : rawList
        .map((entry, idx): AutocompleteSuggestionItem | null => {
          const rec: Record<string, unknown> =
            typeof entry === "string"
              ? { position: idx + 1, value: entry }
              : entry && typeof entry === "object" && !Array.isArray(entry)
                ? (entry as Record<string, unknown>)
                : { position: idx + 1, value: String(entry ?? "").trim() };

          const value = String(
            rec.suggestion ??
              rec.value ??
              rec.keyword ??
              rec.term ??
              rec.title ??
              rec.name ??
              rec.query ??
              ""
          ).trim();

          if (!value) return null;

          const rawLink = String(rec.search_url ?? rec.link ?? rec.url ?? rec.product_link ?? "").trim();
          const searchUrl =
            rawLink.startsWith("https://") || rawLink.startsWith("http://")
              ? rawLink
              : `https://${host}/s?k=${encodeURIComponent(value)}`;

          const typeLabel = String(rec.type ?? "KEYWORD").trim().toUpperCase() || "KEYWORD";
          const dept = String(rec.department ?? department).trim() || department;
          const pos = Number(rec.position ?? idx + 1);

          return {
            position: Number.isFinite(pos) && pos > 0 ? pos : idx + 1,
            value,
            type: typeLabel,
            department: dept,
            search_url: searchUrl,
            ref_tag: rec.ref_tag ? String(rec.ref_tag) : undefined,
          };
        })
        .filter((item): item is AutocompleteSuggestionItem => item !== null);

  const uniqueTypes = Array.from(new Set(suggestions.map((s) => s.type)));

  return {
    status_code: Number(body.status_code ?? res.status) || res.status,
    status: String(body.status ?? "success"),
    endpoint: params.endpoint.trim(),
    crawl_id: typeof body.crawl_id === "string" ? body.crawl_id : undefined,
    query: String(body.query ?? dataNode.query ?? params.payload.query),
    domain: host.replace(/^www\./i, ""),
    department,
    scraping_time: formatTiming(body.scraping_time ?? dataNode.scraping_time, elapsedSec),
    source_url: String(body.url ?? `https://${host}/`),
    suggestions,
    unique_types: uniqueTypes,
    raw: body,
  };
}
