import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import heroIllustration from "./assets/amazon-autocomplete-hero.gif";
import AmazonDomainDropdown from "./components/AmazonDomainDropdown";
import CustomDropdown, { type DropdownOption } from "./components/CustomDropdown";
import GcrawlFooter from "./components/GcrawlFooter";
import GcrawlHeader from "./components/GcrawlHeader";
import JsonViewer from "./components/JsonViewer";
import {
  DEFAULT_API_ENDPOINT,
  DEFAULT_DOMAIN,
  RESULTS_PER_PAGE,
  getDomainMeta,
} from "./config/amazonAutocomplete";
import { runAmazonAutocompleteExtraction } from "./services/amazonAutocompleteApi";
import type {
  AmazonAutocompleteRequestPayload,
  ClientSort,
  NormalizedAutocompleteResponse,
  OutputView,
  ToastItem,
} from "./types/autocomplete";
import { buildCsv, copyToClipboard, downloadFile, sanitizeFilenameSegment } from "./utils/export";
import { isSafeHttpUrl, validateEndpointUrl, validateQuery } from "./utils/validation";

const CLIENT_SORT_OPTIONS: DropdownOption[] = [
  { value: "position", title: "Order: Extracted", subtitle: "Original Amazon ranking order" },
  { value: "az", title: "Alphabetical (A → Z)", subtitle: "Sort keywords ascending" },
  { value: "za", title: "Alphabetical (Z → A)", subtitle: "Sort keywords descending" },
  { value: "shortest", title: "Shortest First", subtitle: "Fewest characters first" },
  { value: "longest", title: "Longest First", subtitle: "Most specific long-tail first" },
];

function buildPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export default function App() {
  // Autocomplete input parameters
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState(DEFAULT_DOMAIN);
  const [showErrors, setShowErrors] = useState(false);

  // Extraction state
  const [isRunning, setIsRunning] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [response, setResponse] = useState<NormalizedAutocompleteResponse | null>(null);
  const [activeView, setActiveView] = useState<OutputView>("cards");
  const [currentPage, setCurrentPage] = useState(1);
  const [statusLabel, setStatusLabel] = useState("Idle");
  const [statusTone, setStatusTone] = useState<"idle" | "running" | "success" | "error">("idle");

  // Results filter & modern sort dropdown state
  const [clientFilterText, setClientFilterText] = useState("");
  const [clientType, setClientType] = useState("all");
  const [clientSort, setClientSort] = useState<ClientSort>("position");

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);
  const outputRef = useRef<HTMLElement>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const notify = useCallback((message: string, kind: "success" | "error" | "info" = "info") => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const domainMeta = useMemo(() => getDomainMeta(domain), [domain]);
  const queryCheck = useMemo(() => validateQuery(query), [query]);

  const payload = useMemo<AmazonAutocompleteRequestPayload>(
    () => ({
      query: query.trim(),
      domain,
    }),
    [query, domain]
  );

  const curlSnippet = useMemo(() => {
    const compact = JSON.stringify(payload);
    return [
      `curl -X POST "https://gcrawlai.com/gc/api/v1/amazon-autocomplete" \\`,
      `  -H "X-API-Key: gc-YOUR_API_KEY" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '${compact.replace(/'/g, "'\\''")}'`,
    ].join("\n");
  }, [payload]);

  const executeExtraction = useCallback(async () => {
    const eRes = validateEndpointUrl(DEFAULT_API_ENDPOINT);
    const qRes = validateQuery(payload.query);

    if (!eRes.valid || !qRes.valid) {
      setShowErrors(true);
      notify("Please enter a valid search query.", "error");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRunning(true);
    setApiError(null);
    setStatusLabel("Extracting...");
    setStatusTone("running");

    try {
      const liveRes = await runAmazonAutocompleteExtraction({
        endpoint: DEFAULT_API_ENDPOINT,
        payload,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setResponse(liveRes);
      setCurrentPage(1);
      setClientFilterText("");
      setClientType("all");
      setClientSort("position");
      setStatusLabel(`${liveRes.status_code} OK • ${liveRes.scraping_time}`);
      setStatusTone("success");
      notify(`Extracted ${liveRes.suggestions.length} suggestions from ${liveRes.domain}.`, "success");
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof Error
          ? err.name === "TypeError"
            ? "Unable to reach the Amazon Autocomplete endpoint. Check your network connection, CORS settings, or dev proxy."
            : err.message
          : "Extraction failed.";
      setApiError(message);
      setStatusLabel("Error");
      setStatusTone("error");
      notify("Extraction failed.", "error");
    } finally {
      if (!controller.signal.aborted) {
        setIsRunning(false);
      }
    }
  }, [payload, notify]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void executeExtraction();
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setQuery("");
    setDomain(DEFAULT_DOMAIN);
    setShowErrors(false);
    setApiError(null);
    setResponse(null);
    setCurrentPage(1);
    setClientFilterText("");
    setClientType("all");
    setClientSort("position");
    setStatusLabel("Idle");
    setStatusTone("idle");
  };

  // Client-side filtering & sorting
  const filteredItems = useMemo(() => {
    if (!response) return [];
    let items = [...response.suggestions];

    const q = clientFilterText.trim().toLowerCase();
    if (q) {
      items = items.filter(
        (r) =>
          r.value.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q)
      );
    }

    if (clientType !== "all") {
      items = items.filter((r) => r.type === clientType);
    }

    if (clientSort === "az") items.sort((a, b) => a.value.localeCompare(b.value));
    else if (clientSort === "za") items.sort((a, b) => b.value.localeCompare(a.value));
    else if (clientSort === "shortest") items.sort((a, b) => a.value.length - b.value.length || a.position - b.position);
    else if (clientSort === "longest") items.sort((a, b) => b.value.length - a.value.length || a.position - b.position);

    return items;
  }, [response, clientFilterText, clientType, clientSort]);

  // Pagination: 10 results per page by default
  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / RESULTS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * RESULTS_PER_PAGE;
  const endIndex = Math.min(startIndex + RESULTS_PER_PAGE, totalItems);
  const paginatedItems = useMemo(
    () => filteredItems.slice(startIndex, startIndex + RESULTS_PER_PAGE),
    [filteredItems, startIndex]
  );
  const pageNumbers = useMemo(
    () => buildPageNumbers(safeCurrentPage, totalPages),
    [safeCurrentPage, totalPages]
  );

  const typePills = useMemo(() => {
    const types = response?.unique_types ?? [];
    return ["all", ...types];
  }, [response]);

  const jsonBytesLabel = useMemo(() => {
    if (!response) return "";
    const bytes = new Blob([JSON.stringify(response.raw)]).size;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }, [response]);

  const avgWordCount = useMemo(() => {
    if (!response || response.suggestions.length === 0) return "—";
    const totalWords = response.suggestions.reduce(
      (acc, item) => acc + item.value.split(/\s+/).filter(Boolean).length,
      0
    );
    return (totalWords / response.suggestions.length).toFixed(1);
  }, [response]);

  const handleChangePage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === safeCurrentPage) return;
    setCurrentPage(clamped);
    outputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCopyKeywords = async () => {
    if (filteredItems.length === 0) return;
    const text = filteredItems.map((item) => item.value).join("\n");
    const ok = await copyToClipboard(text);
    notify(
      ok ? `Copied ${filteredItems.length} keywords.` : "Copy failed.",
      ok ? "success" : "error"
    );
  };

  const handleCopyJson = async () => {
    if (!response) return;
    const ok = await copyToClipboard(JSON.stringify(response.raw, null, 2));
    notify(ok ? "Copied JSON response." : "Copy failed.", ok ? "success" : "error");
  };

  const handleDownloadJson = () => {
    if (!response) return;
    downloadFile(
      `amazon_autocomplete_${sanitizeFilenameSegment(query)}.json`,
      JSON.stringify(response.raw, null, 2),
      "application/json"
    );
    notify("Downloaded JSON file.", "success");
  };

  const handleDownloadCsv = () => {
    if (!response) return;
    downloadFile(
      `amazon_autocomplete_${sanitizeFilenameSegment(query)}.csv`,
      buildCsv(filteredItems, response.query, response.domain),
      "text/csv;charset=utf-8"
    );
    notify(`Exported ${filteredItems.length} rows to CSV.`, "success");
  };

  const showFilterBar =
    !isRunning &&
    Boolean(response) &&
    (response?.suggestions.length ?? 0) > 0 &&
    (activeView === "cards" || activeView === "table");

  const showNoFilterMatch = showFilterBar && filteredItems.length === 0;

  const showPaginationBar =
    !isRunning &&
    Boolean(response) &&
    totalItems > 0 &&
    (activeView === "cards" || activeView === "table");

  return (
    <div className="page-shell">
      <GcrawlHeader />

      <main className="workspace">
        {/* Section 1: Top Split Hero (Mobile: Image Top, Content Bottom | Desktop: Left Content, Right Image) */}
        <section className="hero-split" aria-labelledby="heroTitle">
          <div className="hero-left">
            <div className="hero-badge-row">
              <span className="gcrawl-pill">
                <span className="pill-dot" aria-hidden="true" />
                Amazon Autocomplete Extractor
              </span>
              <span className="endpoint-pill mono">POST /api/v1/amazon-autocomplete</span>
            </div>

            <h1 id="heroTitle" className="hero-title">
              Extract Amazon Autocomplete
            </h1>

            <p className="hero-description">
              Discover real-time Amazon search autocomplete suggestions, long-tail keywords, and category hints across 19 global marketplaces in clean JSON or CSV.
            </p>
          </div>

          <div className="hero-right">
            <img
              src={heroIllustration}
              alt="Amazon search bar expanding into structured autocomplete keyword suggestions and JSON output"
              className="hero-image"
            />
          </div>
        </section>

        {/* Section 2: Input Fields Card */}
        <section className="card controls-card" aria-label="Amazon Autocomplete input fields">
          <div className="card-head">
            <div>
              <h2 className="section-title">Autocomplete Parameters</h2>
              <p className="section-subtitle">
                Enter a seed keyword and select any of the 19 supported Amazon regional marketplaces.
              </p>
            </div>
          </div>

          <form className="extractor-form" onSubmit={handleSubmit} noValidate>
            <div className="form-grid-two">
              <div className="field-group">
                <label htmlFor="queryInput" className="field-label">
                  Search Query <span className="req">*</span>
                </label>
                <div className="input-wrap">
                  <input
                    id="queryInput"
                    name="query"
                    type="text"
                    autoComplete="off"
                    maxLength={120}
                    disabled={isRunning}
                    placeholder="e.g. laptop, wireless headphones, running shoes..."
                    value={query}
                    className={showErrors && !queryCheck.valid ? "invalid" : undefined}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query && (
                    <button
                      type="button"
                      className="clear-btn"
                      aria-label="Clear search query"
                      onClick={() => setQuery("")}
                    >
                      ×
                    </button>
                  )}
                </div>
                {showErrors && !queryCheck.valid ? (
                  <p className="field-error" role="alert">
                    {queryCheck.message}
                  </p>
                ) : (
                  <p className="field-hint">
                    Keyword prefix sent to Amazon search autocomplete.
                  </p>
                )}
              </div>

              <div className="field-group">
                <label id="domainLabel" className="field-label">
                  Domain Name <span className="req">*</span>
                </label>
                <AmazonDomainDropdown
                  id="domainTrigger"
                  labelId="domainLabel"
                  value={domain}
                  disabled={isRunning}
                  onChange={setDomain}
                />
                <p className="field-hint">
                  {domainMeta.country} • {domainMeta.region}
                </p>
              </div>
            </div>

            <div className="form-footer">
              <div className="payload-preview">
                <span className="payload-tag">BODY</span>
                <code className="mono payload-text">{JSON.stringify(payload)}</code>
              </div>

              <div className="form-buttons">
                <button type="button" className="btn btn-secondary" onClick={handleReset} disabled={isRunning}>
                  Reset
                </button>
                <button type="submit" className="btn btn-primary" disabled={isRunning}>
                  {isRunning ? (
                    <span className="spinner" aria-hidden="true" />
                  ) : (
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="6 3 20 12 6 21 6 3" />
                    </svg>
                  )}
                  <span>{isRunning ? "Extracting..." : "Run Extractor"}</span>
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Section 3: Output Card */}
        <section ref={outputRef} className="card results-card" aria-label="Extraction output">
          <div className="results-toolbar">
            <div className="results-heading-wrap">
              <h2 className="section-title">Output</h2>
              <span className={`status-pill status-${statusTone}`}>{statusLabel}</span>
            </div>

            <div className="view-tabs" role="tablist" aria-label="Output views">
              {(["cards", "table", "json", "request"] as OutputView[]).map((view) => (
                <button
                  key={view}
                  type="button"
                  role="tab"
                  className={`tab-btn${activeView === view ? " active" : ""}`}
                  aria-selected={activeView === view}
                  onClick={() => setActiveView(view)}
                >
                  {view === "json" ? "JSON" : view.charAt(0).toUpperCase() + view.slice(1)}
                </button>
              ))}
            </div>

            <div className="export-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleCopyKeywords}
                disabled={filteredItems.length === 0}
              >
                Copy Keywords
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyJson} disabled={!response}>
                Copy JSON
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadJson} disabled={!response}>
                JSON
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadCsv} disabled={filteredItems.length === 0}>
                CSV
              </button>
            </div>
          </div>

          {apiError && (
            <div className="error-banner" role="alert">
              <span>
                <strong>Request Error:</strong> {apiError}
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setApiError(null)}>
                Dismiss
              </button>
            </div>
          )}

          {response && !isRunning && (
            <div className="kpi-strip">
              <div className="kpi-item">
                <span className="kpi-label">Suggestions</span>
                <span className="kpi-value">{response.suggestions.length}</span>
              </div>
              <div className="kpi-item">
                <span className="kpi-label">Unique Types</span>
                <span className="kpi-value">{response.unique_types.length}</span>
              </div>
              <div className="kpi-item">
                <span className="kpi-label">Avg. Words</span>
                <span className="kpi-value">{avgWordCount}</span>
              </div>
              <div className="kpi-item">
                <span className="kpi-label">Department</span>
                <span className="kpi-value mono">{response.department}</span>
              </div>
              <div className="kpi-item">
                <span className="kpi-label">Domain</span>
                <span className="kpi-value mono">{response.domain}</span>
              </div>
              <div className="kpi-item">
                <span className="kpi-label">Response Time</span>
                <span className="kpi-value">{response.scraping_time}</span>
              </div>
            </div>
          )}

          {showFilterBar && (
            <div className="results-filter-bar">
              <div className="filter-search-wrap">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  type="text"
                  placeholder="Filter suggestions by keyword or type..."
                  autoComplete="off"
                  value={clientFilterText}
                  onChange={(e) => {
                    setClientFilterText(e.target.value);
                    setCurrentPage(1);
                  }}
                />
                {clientFilterText && (
                  <button
                    type="button"
                    className="filter-clear-btn"
                    aria-label="Clear filter text"
                    onClick={() => {
                      setClientFilterText("");
                      setCurrentPage(1);
                    }}
                  >
                    ×
                  </button>
                )}
              </div>

              {typePills.length > 2 && (
                <div className="filter-pills">
                  {typePills.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`mini-filter${clientType === t ? " active" : ""}`}
                      onClick={() => {
                        setClientType(t);
                        setCurrentPage(1);
                      }}
                    >
                      {t === "all" ? "All" : t}
                    </button>
                  ))}
                </div>
              )}

              <div className="filter-sort-dropdown">
                <span id="clientSortLabel" className="sr-only">
                  Sort autocomplete suggestions
                </span>
                <CustomDropdown
                  id="clientSortTrigger"
                  labelId="clientSortLabel"
                  value={clientSort}
                  options={CLIENT_SORT_OPTIONS}
                  onChange={(val) => {
                    setClientSort(val as ClientSort);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>
          )}

          <div className="results-body">
            {isRunning && (
              <div className="skeleton-grid" aria-label="Loading autocomplete suggestions">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="skeleton-card">
                    <div className="gcrawl-skeleton sk-line-sm" />
                    <div className="gcrawl-skeleton sk-line-lg" />
                    <div className="gcrawl-skeleton sk-line-md" />
                  </div>
                ))}
              </div>
            )}

            {!isRunning && activeView === "request" && (
              <div className="code-frame">
                <div className="code-frame-head">
                  <span className="mono">POST {DEFAULT_API_ENDPOINT}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      const ok = await copyToClipboard(curlSnippet);
                      notify(ok ? "Copied cURL command." : "Copy failed.", ok ? "success" : "error");
                    }}
                  >
                    Copy cURL
                  </button>
                </div>
                <JsonViewer data={payload} />
              </div>
            )}

            {!isRunning && !response && activeView !== "request" && (
              <div className="empty-state">
                <div className="empty-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </div>
                <h3>Ready to extract Amazon keyword suggestions</h3>
                <p>
                  Enter a seed search query and choose an Amazon marketplace above, then click <strong>Run Extractor</strong>.
                </p>
              </div>
            )}

            {!isRunning && showNoFilterMatch && (
              <div className="empty-state">
                <h3>No suggestions match your active filter</h3>
                <p>Clear your filter text or type selection to view all extracted keywords.</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setClientFilterText("");
                    setClientType("all");
                    setClientSort("position");
                    setCurrentPage(1);
                  }}
                >
                  Clear Filters
                </button>
              </div>
            )}

            {!isRunning && response && activeView === "cards" && !showNoFilterMatch && (
              response.suggestions.length === 0 ? (
                <div className="empty-state">
                  <h3>No autocomplete suggestions returned</h3>
                  <p>Switch to the <strong>JSON</strong> tab to inspect the full server response payload.</p>
                </div>
              ) : (
                <div className="suggestion-grid">
                  {paginatedItems.map((item, idx) => {
                    const globalIdx = startIndex + idx + 1;
                    const wordCount = item.value.split(/\s+/).filter(Boolean).length;
                    return (
                      <article key={`${item.value}-${globalIdx}`} className="suggestion-card">
                        <div className="suggestion-top">
                          <span className="rank-chip mono">#{globalIdx}</span>
                          <span className="type-badge">{item.type}</span>
                        </div>

                        <h3 className="suggestion-text">{item.value}</h3>

                        <div className="suggestion-meta">
                          <span>{item.value.length} chars • {wordCount} {wordCount === 1 ? "word" : "words"}</span>
                          <span className="mono">{item.department}</span>
                        </div>

                        <div className="card-meta-foot">
                          <button
                            type="button"
                            className="copy-kw-btn"
                            onClick={async () => {
                              const ok = await copyToClipboard(item.value);
                              if (ok) notify(`Copied "${item.value}"`, "info");
                            }}
                          >
                            Copy Keyword
                          </button>
                          {isSafeHttpUrl(item.search_url) && (
                            <a
                              href={item.search_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="open-link"
                            >
                              Search Amazon →
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )
            )}

            {!isRunning && response && activeView === "table" && !showNoFilterMatch && (
              response.suggestions.length === 0 ? (
                <div className="empty-state">
                  <h3>No autocomplete suggestions returned</h3>
                  <p>Switch to the <strong>JSON</strong> tab to inspect the full server response payload.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Suggestion</th>
                        <th>Type</th>
                        <th>Department</th>
                        <th>Words</th>
                        <th>Chars</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedItems.map((item, idx) => {
                        const globalIdx = startIndex + idx + 1;
                        const words = item.value.split(/\s+/).filter(Boolean).length;
                        return (
                          <tr key={`${item.value}-${globalIdx}`}>
                            <td className="mono">{globalIdx}</td>
                            <td className="table-title-cell">{item.value}</td>
                            <td>
                              <span className="type-badge">{item.type}</span>
                            </td>
                            <td className="mono">{item.department}</td>
                            <td className="mono">{words}</td>
                            <td className="mono">{item.value.length}</td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="copy-kw-btn"
                                  onClick={async () => {
                                    const ok = await copyToClipboard(item.value);
                                    if (ok) notify(`Copied "${item.value}"`, "info");
                                  }}
                                >
                                  Copy
                                </button>
                                {isSafeHttpUrl(item.search_url) && (
                                  <a
                                    href={item.search_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="open-link"
                                  >
                                    Open
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {!isRunning && response && activeView === "json" && (
              <div className="code-frame">
                <div className="code-frame-head">
                  <span className="mono">response.json</span>
                  <span className="code-meta">{jsonBytesLabel}</span>
                </div>
                <JsonViewer data={response.raw} />
              </div>
            )}
          </div>

          {showPaginationBar && (
            <div className="pagination-bar">
              <span>
                Showing <strong>{startIndex + 1}–{endIndex}</strong> of <strong>{totalItems}</strong> suggestions • Page{" "}
                <strong>{safeCurrentPage}</strong> of <strong>{totalPages}</strong> ({RESULTS_PER_PAGE}/page)
              </span>

              {totalPages > 1 && (
                <div className="page-buttons" role="navigation" aria-label="Suggestions pagination">
                  <button
                    type="button"
                    className="page-btn"
                    disabled={safeCurrentPage <= 1}
                    onClick={() => handleChangePage(safeCurrentPage - 1)}
                  >
                    Prev
                  </button>
                  {pageNumbers.map((entry, idx) =>
                    entry === "ellipsis" ? (
                      <span key={`e-${idx}`} className="page-ellipsis" aria-hidden="true">
                        …
                      </span>
                    ) : (
                      <button
                        key={entry}
                        type="button"
                        className={`page-btn${entry === safeCurrentPage ? " active" : ""}`}
                        aria-current={entry === safeCurrentPage ? "page" : undefined}
                        onClick={() => handleChangePage(entry)}
                      >
                        {entry}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    className="page-btn"
                    disabled={safeCurrentPage >= totalPages}
                    onClick={() => handleChangePage(safeCurrentPage + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="toast-container" aria-live="polite" aria-atomic="true">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.kind}`}>
              {t.message}
            </div>
          ))}
        </div>
      </main>

      <GcrawlFooter />
    </div>
  );
}
