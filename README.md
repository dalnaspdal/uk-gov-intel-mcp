# UK Gov Intel MCP (`uk-gov-intel-mcp`)

Model Context Protocol (MCP) server exposing **7 UK public-data intelligence tools** for AI agents (Claude, Cursor, Antigravity, n8n, Glama):

1. `uk_plotcheck_constraints` — UK planning constraints, Flood Zones 1/2/3, HMO Article 4, Listed Buildings, Green Belt & England IMD.
2. `uk_plotcheck_area_risk` — Composite property planning + Police.uk street crime + live Environment Agency flood warnings.
3. `uk_plotcheck_batch` — Bulk check up to 25 UK postcodes/coordinates.
4. `uk_company_financials` — Live UK Companies House iXBRL parser (FRS 102 / FRS 105 / IFRS) → clean JSON + ratios + YoY deltas.
5. `uk_company_risk` — Financials + active directors + 12m resignations + charges + insolvency + 0–100 health score.
6. `uk_tenders_search` — Deduplicated Contracts Finder + Find a Tender search (keyword, stage, CPV, value, SME, open-only).
7. `uk_tenders_stats` — Rolling UK public procurement market summary & top buyers.

---

## 1. Subscribe Free on RapidAPI Hub

Get one RapidAPI key and subscribe (free Basic tiers included) to the APIs you want to call:
- **UK PlotCheck API:** https://rapidapi.com/dalnaspidal/api/uk-plotcheck-api
- **UK Company Financials & Risk API:** https://rapidapi.com/dalnaspidal/api/uk-company-financials-risk-api
- **UK Public Tenders Unified API:** https://rapidapi.com/dalnaspidal/api/uk-public-tenders-unified-api

---

## 2. Connect via Remote HTTP MCP (Zero Install)

Endpoint: **`https://uk-gov-intel-mcp.dalnaspidal.workers.dev/mcp`**

```json
{
  "mcpServers": {
    "uk-gov-intel": {
      "url": "https://uk-gov-intel-mcp.dalnaspidal.workers.dev/mcp",
      "headers": {
        "X-RapidAPI-Key": "YOUR_RAPIDAPI_KEY"
      }
    }
  }
}
```

## 3. Connect via Local Stdio (`npx`)

```json
{
  "mcpServers": {
    "uk-gov-intel": {
      "command": "npx",
      "args": ["-y", "uk-gov-intel-mcp"],
      "env": {
        "RAPIDAPI_KEY": "YOUR_RAPIDAPI_KEY"
      }
    }
  }
}
```

Or from source:

```bash
git clone https://github.com/dalnaspdal/uk-gov-intel-mcp.git
cd uk-gov-intel-mcp && npm ci && npm run build:cli
# run: node /path/to/uk-gov-intel-mcp/bin/uk-gov-intel-mcp.mjs
```
