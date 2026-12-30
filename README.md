# 🔎 Amazon Autocomplete Extractor — GcrawlAI Amazon Autocomplete API

<p align="center">
  <strong>Real-Time Amazon Search Suggestions, Long-Tail Keyword Discovery &amp; Department Hints across 19 Marketplaces</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite" alt="Vite 6">
  <img src="https://img.shields.io/badge/Marketplaces-19-f59e0b?style=flat-square" alt="19 Marketplaces">
  <img src="https://img.shields.io/badge/Exports-JSON%20%7C%20CSV-3b82f6?style=flat-square" alt="JSON and CSV Exports">
  <img src="https://img.shields.io/badge/License-MIT-14b8a6?style=flat-square" alt="MIT License">
</p>

<div align="center">
  <a href="https://gcrawlai.com"><img src="https://img.shields.io/badge/GcrawlAI-Official_Platform-008080?style=for-the-badge" alt="GcrawlAI Website"></a>
  <a href="https://gcrawlai.com/playground"><img src="https://img.shields.io/badge/Playground-Try_It-2563eb?style=for-the-badge" alt="Playground"></a>
  <a href="https://gcrawlai.com/docs"><img src="https://img.shields.io/badge/API_Docs-Read-15803d?style=for-the-badge" alt="API Documentation"></a>
  <a href="https://github.com/GramosoftAI/amazon-autocomplete-extractor/stargazers"><img src="https://img.shields.io/github/stars/GramosoftAI/amazon-autocomplete-extractor?style=for-the-badge&logo=github&color=gold" alt="GitHub Stars"></a>
</div>

<br/>

> **Executive Summary**:  
> **Amazon Autocomplete Extractor** is a React 19 + TypeScript + Vite application that uses the **GcrawlAI API (`POST /api/v1/amazon-autocomplete`)** to extract real-time Amazon search suggestions, long-tail keywords and department hints from **19 global marketplaces**. Results can be searched, filtered, sorted and exported as **JSON**, **CSV** or a plain keyword list.

---

## 🧭 Quick Navigation

- [Why Use This Extractor](#-why-use-this-extractor)
- [Architecture & Capabilities](#-architecture--capabilities)
- [API Specification](#-api-specification)
- [Python Integration](#-python-integration)
- [Project Structure](#-project-structure)
- [Quickstart](#-quickstart)
- [Production Deployment](#-production-deployment)
- [Use Cases](#-use-cases)
- [FAQ](#-faq)
- [Contributing](#-contributing)

---

## ⚡ Why Use This Extractor

| Capability | 🚀 This Extractor | ✍️ Manual Typing on Amazon | 🧩 DIY Scraper |
| :--- | :--- | :--- | :--- |
| **Marketplaces** | 19 from one dropdown | One site at a time | You build each one |
| **Output** | JSON, CSV, keyword list | Copy by hand | You build the parser |
| **Filtering & sorting** | Built in | None | You build it |
| **Maintenance** | Scraping handled by the API | None | Ongoing |

---

## 🧩 Architecture & Capabilities

```text
Browser UI (React)  ──►  /gc proxy (adds X-API-Key)  ──►  GcrawlAI API  ──►  Suggestions
```

### 1. Multi-Marketplace Extraction
Pick a store from a searchable dropdown (`amazon.in` is the default):

| Region | Domains |
| :--- | :--- |
| **Asia-Pacific** | `amazon.in`, `amazon.co.jp`, `amazon.com.au`, `amazon.sg` |
| **Americas** | `amazon.com`, `amazon.ca`, `amazon.com.mx`, `amazon.com.br` |
| **Europe** | `amazon.co.uk`, `amazon.de`, `amazon.fr`, `amazon.it`, `amazon.es`, `amazon.nl`, `amazon.se`, `amazon.pl` |
| **Middle East & Africa** | `amazon.ae`, `amazon.sa`, `amazon.eg` |

### 2. Live Filtering & Sorting
* Search across suggestion text, type and department
* Type filter pills when multiple types are returned
* Sort by extracted order, A → Z, Z → A, shortest first or longest first
* 10 results per page, with automatic reset when filters change

### 3. Four Output Views & Exports
* **Views:** Cards, Table, JSON (syntax highlighted) and Request (live payload with **Copy cURL**)
* **Exports:** Copy Keywords, Copy JSON, Download JSON and formula-safe CSV

### 4. Responsive GcrawlAI Design
* Branded header with mega-menu, mobile drawer and live GitHub star count
* 6-column footer with review badges marquee
* Split hero, parameters form and output workspace with skeleton loader and KPI strip

### 5. Security
* API key stays in a gitignored `.env` and is attached by the dev proxy
* Strict Content Security Policy in production
* No `dangerouslySetInnerHTML`, `innerHTML` or `eval`
* Safe external links and formula-injection-safe CSV

---

## 🔑 API Specification

```http
POST https://gcrawlai.com/gc/api/v1/amazon-autocomplete
Content-Type: application/json
X-API-Key: gc-YOUR_API_KEY
```

| Parameter | Type | Required | Default | Description |
| :--- | :--- | :---: | :--- | :--- |
| `query` | `string` | Yes | — | Seed keyword (max 120 characters, URLs rejected) |
| `domain` | `string` | No | `amazon.in` | Any of the 19 supported domains |

### Example cURL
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

## 🐍 Python Integration

```python
import os
import requests

def amazon_suggestions(query: str, domain: str = "amazon.in") -> list:
    response = requests.post(
        "https://gcrawlai.com/gc/api/v1/amazon-autocomplete",
        headers={"X-API-Key": os.environ["VITE_GCRAWL_API_KEY"]},
        json={"query": query, "domain": domain},
        timeout=30,
    )
    response.raise_for_status()
    return response.json()["suggestions"]
```

---

## 📂 Project Structure

```text
amazon-autocomplete-extractor/
├── index.html                 # Entry HTML with strict CSP
├── package.json               # React 19, TypeScript 5, Vite 6
├── tsconfig.json              # Strict TypeScript config
├── vite.config.ts             # Dev server, /gc proxy & CSP nonce plugin
├── .env.example               # Environment template
├── LICENSE
├── public/badges/             # Review badge assets
└── src/
    ├── main.tsx               # React entry point
    ├── App.tsx                # Main UI, filtering, pagination & exports
    ├── styles.css             # Design tokens & responsive layout
    ├── vite-env.d.ts
    ├── assets/                # Logo & hero image
    ├── components/            # Header, footer, dropdowns, JSON viewer
    ├── config/                # Domains, defaults & API key headers
    ├── services/              # Autocomplete API client & normalizer
    ├── types/                 # TypeScript interfaces
    └── utils/                 # Export & validation helpers
```

---

## 🚀 Quickstart

**Prerequisites:** Node.js, npm and a GcrawlAI API key from [gcrawlai.com](https://gcrawlai.com).

```bash
git clone https://github.com/GramosoftAI/amazon-autocomplete-extractor.git
cd amazon-autocomplete-extractor
npm install
cp .env.example .env
```

Add your key to `.env`:

```env
VITE_AMAZON_AUTOCOMPLETE_API_URL=/gc/api/v1/amazon-autocomplete
VITE_GCRAWL_API_KEY=gc-your-api-key-here
```

> **Important:** `VITE_` variables can be exposed in browser code. Use `VITE_GCRAWL_API_KEY` for local development only, never read it in `src/`, and do not set it when building for production.

Start the app and open `http://127.0.0.1:5174`:

```bash
npm run dev
```

| Command | Description |
| :--- | :--- |
| `npm run dev` | Dev server on `127.0.0.1:5174` with `/gc` proxy |
| `npm run typecheck` | Runs `tsc --noEmit` |
| `npm run build` | Typechecks and builds into `dist/` |
| `npm run preview` | Previews the build on `127.0.0.1:4174` |

---

## 🌐 Production Deployment

The dev proxy is for local development. A deployed site needs its own server-side route:

1. Create a serverless function or reverse proxy at `/gc/api/v1/amazon-autocomplete`.
2. Forward the `POST` body to `https://gcrawlai.com/gc/api/v1/amazon-autocomplete`.
3. Attach `X-API-Key` from a server environment variable.
4. On the server, store the key without a `VITE_` prefix (for example `GCRAWL_API_KEY`).

---

## 🏢 Use Cases

1. **Amazon SEO:** find long-tail keywords for product titles and bullet points.
2. **PPC Research:** build keyword lists for sponsored campaigns.
3. **Market Comparison:** compare suggestions for one seed term across countries.
4. **Product Research:** see what shoppers are being prompted to search for.

---

## ❓ FAQ

<details>
<summary><strong>Which marketplaces are supported?</strong></summary>
<br>
19 Amazon domains, listed in the table above.
</details>

<details>
<summary><strong>Can I export the keywords?</strong></summary>
<br>
Yes: as a newline-separated list, JSON or CSV.
</details>

<details>
<summary><strong>Is my API key exposed in the browser?</strong></summary>
<br>
Not in local development, where the proxy adds it server-side. In production, keep it on your own server or backend proxy.
</details>

---

## 👥 Contributing

1. Fork the repository.
2. Create a branch: `git checkout -b feat/my-feature`
3. Commit your changes and push.
4. Open a Pull Request.

**Links:** [Platform](https://gcrawlai.com) · [Docs](https://gcrawlai.com/docs) · [Core Engine](https://github.com/GramosoftAI/GcrawlAI) · [Support](https://gcrawlai.com/contact-us)

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE).

<p align="center">
  Built with ❤️ by <a href="https://gramosoft.tech"><strong>Gramosoft Private Limited</strong></a>
</p>
