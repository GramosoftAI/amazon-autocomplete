import type { AmazonDomainMeta } from "../types/autocomplete";

export const DEFAULT_API_ENDPOINT =
  (import.meta.env.VITE_AMAZON_AUTOCOMPLETE_API_URL || "").trim() ||
  (import.meta.env.DEV
    ? "/gc/api/v1/amazon-autocomplete"
    : "https://gcrawlai.com/gc/api/v1/amazon-autocomplete");

export const DEFAULT_DOMAIN = "amazon.in";
export const RESULTS_PER_PAGE = 10;

// Exact 19 Amazon domains from GcrawlAI AmazonDomainDropdown.tsx
export const AMAZON_DOMAINS: AmazonDomainMeta[] = [
  { domain: "amazon.in", country: "India", flag: "🇮🇳", code: "IN", region: "Asia Pacific" },
  { domain: "amazon.com", country: "United States", flag: "🇺🇸", code: "US", region: "Americas" },
  { domain: "amazon.co.uk", country: "United Kingdom", flag: "🇬🇧", code: "UK", region: "Europe" },
  { domain: "amazon.ca", country: "Canada", flag: "🇨🇦", code: "CA", region: "Americas" },
  { domain: "amazon.de", country: "Germany", flag: "🇩🇪", code: "DE", region: "Europe" },
  { domain: "amazon.fr", country: "France", flag: "🇫🇷", code: "FR", region: "Europe" },
  { domain: "amazon.it", country: "Italy", flag: "🇮🇹", code: "IT", region: "Europe" },
  { domain: "amazon.es", country: "Spain", flag: "🇪🇸", code: "ES", region: "Europe" },
  { domain: "amazon.co.jp", country: "Japan", flag: "🇯🇵", code: "JP", region: "Asia Pacific" },
  { domain: "amazon.com.au", country: "Australia", flag: "🇦🇺", code: "AU", region: "Asia Pacific" },
  { domain: "amazon.ae", country: "United Arab Emirates", flag: "🇦🇪", code: "AE", region: "Middle East" },
  { domain: "amazon.sa", country: "Saudi Arabia", flag: "🇸🇦", code: "SA", region: "Middle East" },
  { domain: "amazon.sg", country: "Singapore", flag: "🇸🇬", code: "SG", region: "Asia Pacific" },
  { domain: "amazon.nl", country: "Netherlands", flag: "🇳🇱", code: "NL", region: "Europe" },
  { domain: "amazon.se", country: "Sweden", flag: "🇸🇪", code: "SE", region: "Europe" },
  { domain: "amazon.pl", country: "Poland", flag: "🇵🇱", code: "PL", region: "Europe" },
  { domain: "amazon.com.mx", country: "Mexico", flag: "🇲🇽", code: "MX", region: "Americas" },
  { domain: "amazon.com.br", country: "Brazil", flag: "🇧🇷", code: "BR", region: "Americas" },
  { domain: "amazon.eg", country: "Egypt", flag: "🇪🇬", code: "EG", region: "Middle East" },
];

export function getDomainMeta(domain: string): AmazonDomainMeta {
  const normalized = domain.trim().toLowerCase();
  return (
    AMAZON_DOMAINS.find((d) => d.domain === normalized) ||
    AMAZON_DOMAINS[0]
  );
}
