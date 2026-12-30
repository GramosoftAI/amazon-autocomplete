# amazon-autocomplete-extractor

Extract real-time **Amazon search autocomplete suggestions**, long-tail keywords, and department hints across **19 global Amazon marketplaces** using the open-source **GcrawlAI** API — exportable as clean **JSON**, **CSV**, or one-click keyword lists.

Built with **React 19**, **TypeScript**, and **Vite**, styled with the **GcrawlAI** design system (`Inter`, `#064a91`, `#2874f0`, `#f9fafb`), header, and footer.

---

## Features

- **GcrawlAI Branded Header & Footer**
  - Fixed translucent header with official logo, Products mega-menu, navigation links, responsive mobile drawer, and live GitHub star count pill (`/gc/api/v1/github-stars` with `"24+"` fallback)
  - 6-column footer with AI Summary links, social channels, legal links, and hover-pausing review badges marquee
- **Responsive 3-Section Layout**
  - **Split Hero Section:** headline & description left, custom hero illustration right on desktop; image on top, content below on mobile (`≤ 900px`)
  - **Autocomplete Parameters Form:** seed keyword input + searchable **19-store Amazon Domain Dropdown** (`amazon.in` default, `amazon.com`, `amazon.co.uk`, `amazon.ca`, `amazon.de`, `amazon.fr`, `amazon.it`, `amazon.es`, `amazon.co.jp`, `amazon.com.au`, `amazon.ae`, `amazon.sa`, `amazon.sg`, `amazon.nl`, `amazon.se`, `amazon.pl`, `amazon.com.mx`, `amazon.com.br`, `amazon.eg`)
  - **Output Workspace:** shimmer skeleton loader, KPI strip, live filter bar, pagination, and exports
- **Live Result Filtering & Modern Sort Dropdown** (`Cards` & `Table` views)
  - Search filter across suggestion text, type, and department
  - Dynamic type filter pills when multiple types are returned
  - Modern `CustomDropdown` sorting: `Order: Extracted`, `Alphabetical (A → Z)`, `Alphabetical (Z → A)`, `Shortest First`, `Longest First`
- **Client-Side Pagination (10 Results / Page)**
  - Displays `10` suggestions per page by default across both `Cards` and `Table` views
  - Smart page numbers with ellipsis, `Prev` / `Next` controls, smooth scroll-to-output, and auto-reset on new extraction or filter/sort change
- **4 Output Views & Exports**
  - **Cards** / **Table** / **JSON** (safe JSX syntax highlighting) / **Request** (live payload + **Copy cURL**)
  - **Copy Keywords** (newline-separated list), **Copy JSON**, **Download JSON**, and **Export CSV** (formula-injection safe)

---

## Project Structure

```text
amazon-autocomplete-extractor/
├── index.html                           # Entry HTML with strict CSP
├── package.json                         # React 19, TypeScript 5, Vite 6
├── tsconfig.json                        # Strict TypeScript config
├── vite.config.ts                       # Dev server (127.0.0.1:5174), /gc proxy & dev CSP nonce plugin
├── .env.example                         # Environment template (safe to commit)
├── .env                                 # Local API key config (gitignored — never committed)
├── .gitignore
├── LICENSE                              # MIT License
├── README.md
├── public/badges/                       # Review badges marquee assets
└── src/
    ├── main.tsx                         # React entry point
    ├── App.tsx                          # Main 3-section UI, filtering, pagination & exports
    ├── styles.css                       # GcrawlAI design tokens, responsive layout & header/footer CSS
    ├── vite-env.d.ts
    ├── assets/
    │   ├── GcrawlAILogo.png
    │   └── amazon-autocomplete-hero.jpg
    ├── components/
    │   ├── AmazonDomainDropdown.tsx     # Searchable 19-marketplace selector
    │   ├── CustomDropdown.tsx           # Modern sort dropdown component
    │   ├── GcrawlHeader.tsx             # GcrawlAI header with live GitHub stars
    │   ├── GcrawlFooter.tsx             # 6-column GcrawlAI footer & badges marquee
    │   └── JsonViewer.tsx               # XSS-safe JSX syntax-highlighted JSON viewer
    ├── config/
    │   ├── amazonAutocomplete.ts        # 19 Amazon domains, defaults & page size
    │   └── apiKey.ts                    # Centralized API key lookup & X-API-Key header builder
    ├── services/
    │   └── amazonAutocompleteApi.ts     # POST /api/v1/amazon-autocomplete client & normalizer
    ├── types/
    │   └── autocomplete.ts              # TypeScript interfaces
    └── utils/
        ├── export.ts                    # Formula-safe CSV, JSON download & clipboard helpers
        └── validation.ts                # Query, endpoint URL & safe link validators
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Your API Key (One-Time Setup)

Open the local gitignored **`.env`** file (or copy `.env.example` to `.env`), add your GcrawlAI API key once, and save:

```env
VITE_AMAZON_AUTOCOMPLETE_API_URL=/gc/api/v1/amazon-autocomplete
GCRAWL_API_KEY=gc-your-api-key-here
```

- In local dev (`npm run dev`), `vite.config.ts` loads `GCRAWL_API_KEY` from `.env` and attaches the `X-API-Key` header server-side on every `/gc` proxy request.
- `src/config/apiKey.ts` centralizes `buildApiRequestHeaders()` for `src/services/amazonAutocompleteApi.ts`.

### 3. Run Locally

```bash
npm run dev
```

Open `http://127.0.0.1:5174`.

### 4. Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite dev server on `127.0.0.1:5174` with `/gc` proxy and dev CSP nonce |
| `npm run typecheck` | Runs `tsc --noEmit` |
| `npm run build` | Typechecks and builds production bundle into `dist/` |
| `npm run preview` | Previews production build locally on `127.0.0.1:4174` |

---

## API Reference (`POST /api/v1/amazon-autocomplete`)

Endpoint: `https://gcrawlai.com/gc/api/v1/amazon-autocomplete`

### Request Body

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | Yes | — | Seed search keyword (max 120 chars, URLs rejected) |
| `domain` | `string` | No | `amazon.in` | Any of the 19 supported Amazon marketplace domains |

### Example `cURL`

```bash
curl -X POST "https://gcrawlai.com/gc/api/v1/amazon-autocomplete" \
  -H "X-API-Key: gc-YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query":"laptop","domain":"amazon.in"}'
```

### Example Response

```json
{
  "status_code": 200,
  "status": "success",
  "query": "laptop",
  "domain": "amazon.in",
  "department": "aps",
  "suggestions": [
    {
      "position": 1,
      "value": "laptop under 35000",
      "type": "KEYWORD",
      "search_url": "https://www.amazon.in/s?k=laptop+under+35000"
    }
  ]
}
```

---

## Security Notes

- `.env` is ignored by `.gitignore` — never commit real API keys into tracked files.
- Strict CSP in production (`style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://gcrawlai.com; object-src 'none';`).
- Dev-only CSP nonce plugin (`viteDevCspNonce`) keeps HMR working without `'unsafe-inline'`.
- Pure JSX rendering (zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval`), safe external URL checks (`rel="noopener noreferrer"`), and formula-safe CSV exports.
- For public production deployments, keep `GCRAWL_API_KEY` on your server / Backend-for-Frontend (BFF) and proxy `/gc/api/v1/amazon-autocomplete`.

## License

MIT License — see [LICENSE](./LICENSE).
