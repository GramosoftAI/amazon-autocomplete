import { useEffect, useMemo, useRef, useState } from "react";
import { AMAZON_DOMAINS, getDomainMeta } from "../config/amazonAutocomplete";

interface AmazonDomainDropdownProps {
  id: string;
  labelId: string;
  value: string;
  onChange: (domain: string) => void;
  disabled?: boolean;
}

export default function AmazonDomainDropdown({
  id,
  labelId,
  value,
  onChange,
  disabled = false,
}: AmazonDomainDropdownProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(() => getDomainMeta(value), [value]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return AMAZON_DOMAINS;
    return AMAZON_DOMAINS.filter(
      (item) =>
        item.domain.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 40);
    const onOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`dropdown${open ? " open" : ""}`}>
      <button
        type="button"
        id={id}
        disabled={disabled}
        className="dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${id}-value`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span id={`${id}-value`} className="dropdown-value">
          <span className="opt-flag">{selected.flag}</span>
          <span className="mono">{selected.domain}</span>
          <span className="code-tag">{selected.code}</span>
          <span className="dropdown-country">• {selected.country}</span>
        </span>
        <svg
          className="chevron"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && !disabled && (
        <div className="dropdown-menu domain-menu" role="listbox" aria-labelledby={labelId}>
          <div className="domain-search-wrap">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search domain or country..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="domain-search-clear"
                aria-label="Clear domain search"
                onClick={() => setSearchQuery("")}
              >
                ×
              </button>
            )}
          </div>

          <div className="domain-meta-row">
            <span>Amazon Regional Stores</span>
            <span>{filtered.length} available</span>
          </div>

          <div className="domain-scroll">
            {filtered.length === 0 ? (
              <div className="domain-empty">
                No domains match &quot;{searchQuery}&quot;
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = item.domain === selected.domain;
                return (
                  <button
                    key={item.domain}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`dropdown-option${isSelected ? " selected" : ""}`}
                    onClick={() => {
                      onChange(item.domain);
                      setOpen(false);
                      setSearchQuery("");
                    }}
                  >
                    <div className="opt-main">
                      <span className="opt-flag">{item.flag}</span>
                      <div>
                        <span className="opt-title mono">{item.domain}</span>
                        <span className="opt-sub">{item.country}</span>
                      </div>
                    </div>
                    <div className="opt-right">
                      <span className="code-tag-muted">{item.code}</span>
                      {isSelected && <span className="opt-check">✓</span>}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
