export type OutputView = "cards" | "table" | "json" | "request";

export type ClientSort = "position" | "az" | "za" | "shortest" | "longest";

export interface AmazonDomainMeta {
  domain: string;
  country: string;
  flag: string;
  code: string;
  region: string;
}

export interface AmazonAutocompleteRequestPayload {
  query: string;
  domain: string;
}

export interface AutocompleteSuggestionItem {
  position: number;
  value: string;
  type: string;
  department: string;
  search_url: string;
  ref_tag?: string;
}

export interface NormalizedAutocompleteResponse {
  status_code: number;
  status: string;
  endpoint: string;
  crawl_id?: string;
  query: string;
  domain: string;
  department: string;
  scraping_time: string;
  source_url: string;
  suggestions: AutocompleteSuggestionItem[];
  unique_types: string[];
  raw: Record<string, unknown>;
}

export interface ToastItem {
  id: number;
  message: string;
  kind: "success" | "error" | "info";
}
