export const RAPIDAPI_CATALOG = {
  plotcheck: {
    host: "uk-plotcheck-api.p.rapidapi.com",
    hubUrl: "https://rapidapi.com/dalnaspidal/api/uk-plotcheck-api",
    name: "UK PlotCheck API",
  },
  companyFinancials: {
    host: "uk-company-financials-risk-api.p.rapidapi.com",
    hubUrl: "https://rapidapi.com/dalnaspidal/api/uk-company-financials-risk-api",
    name: "UK Company Financials & Risk API",
  },
  publicTenders: {
    host: "uk-public-tenders-unified-api.p.rapidapi.com",
    hubUrl: "https://rapidapi.com/dalnaspidal/api/uk-public-tenders-unified-api",
    name: "UK Public Tenders Unified API",
  },
} as const;

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: {
    readOnlyHint: boolean;
    openWorldHint: boolean;
  };
}

export interface McpToolCallResult {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "uk_plotcheck_constraints",
    description:
      "Check UK statutory planning constraints (Conservation Areas, Listed Buildings, Green Belt, Flood Risk Zones 2 & 3, HMO Article 4 Directions, Brownfield, Tree Preservation, AONB, National Parks) and England IMD deprivation by postcode or lat/lng.",
    inputSchema: {
      type: "object",
      properties: {
        postcode: {
          type: "string",
          description: "UK postcode (e.g. 'OX1 1DP' or 'OX2 0ES'). Provide postcode OR lat+lng.",
        },
        lat: {
          type: "number",
          description: "UK latitude (49.5 to 61.0).",
        },
        lng: {
          type: "number",
          description: "UK longitude (-8.7 to 2.1).",
        },
        include_geometry: {
          type: "boolean",
          description: "Include raw GeoJSON/WKT geometry polygons when true.",
          default: false,
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "uk_plotcheck_area_risk",
    description:
      "Composite UK property due-diligence profile combining planning constraints, England IMD deprivation decile, Police.uk street-level crime summary, and live Environment Agency flood warnings within 5 km.",
    inputSchema: {
      type: "object",
      properties: {
        postcode: {
          type: "string",
          description: "UK postcode (e.g. 'OX1 1DP'). Provide postcode OR lat+lng.",
        },
        lat: { type: "number", description: "UK latitude." },
        lng: { type: "number", description: "UK longitude." },
        include_geometry: { type: "boolean", default: false },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "uk_plotcheck_batch",
    description:
      "Bulk check UK planning constraints and flood zones for up to 25 UK postcodes or coordinate pairs in a single call.",
    inputSchema: {
      type: "object",
      required: ["items"],
      properties: {
        items: {
          type: "array",
          minItems: 1,
          maxItems: 25,
          description: "Array of { postcode } or { lat, lng } objects (max 25).",
          items: {
            type: "object",
            properties: {
              postcode: { type: "string" },
              lat: { type: "number" },
              lng: { type: "number" },
            },
          },
        },
        include_geometry: { type: "boolean", default: false },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "uk_company_financials",
    description:
      "Fetch and parse a UK company's latest Companies House iXBRL accounts (FRS 102 / FRS 105 / IFRS) into structured JSON balance sheet, P&L, financial ratios, and YoY deltas.",
    inputSchema: {
      type: "object",
      required: ["company_number"],
      properties: {
        company_number: {
          type: "string",
          description: "UK Companies House registration number (e.g. '00049631', '42616', or 'SC123456').",
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "uk_company_risk",
    description:
      "Composite UK company credit & compliance risk report: parsed iXBRL financials, active directors, 12-month director resignations, outstanding charges, insolvency records, and a 0-100 health score.",
    inputSchema: {
      type: "object",
      required: ["company_number"],
      properties: {
        company_number: {
          type: "string",
          description: "UK Companies House registration number (e.g. '00049631').",
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "uk_tenders_search",
    description:
      "Search deduplicated UK government procurement notices across Contracts Finder and Find a Tender (OCDS) with keyword, stage, CPV prefix, GBP value bounds, region, SME suitability, and open-only filters.",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string", description: "Keyword search across title, description, buyer, CPV." },
        stage: {
          type: "string",
          enum: ["all", "planning", "tender", "award"],
          default: "all",
        },
        source: {
          type: "string",
          enum: ["all", "contracts_finder", "find_a_tender"],
          default: "all",
        },
        cpv: { type: "string", description: "CPV code prefix (e.g. '45', '72', '85')." },
        min_value: { type: "number", description: "Minimum contract value in GBP." },
        max_value: { type: "number", description: "Maximum contract value in GBP." },
        region: { type: "string", description: "Region or buyer filter." },
        sme_only: { type: "boolean", default: false },
        open_only: { type: "boolean", default: false },
        days: { type: "integer", minimum: 1, maximum: 30, default: 14 },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 25 },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "uk_tenders_stats",
    description:
      "Get rolling UK public procurement market stats (total deduplicated notices, open-now count, combined GBP value, top CPV sectors, and top public-sector buyers).",
    inputSchema: {
      type: "object",
      properties: {
        days: { type: "integer", minimum: 1, maximum: 30, default: 14 },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
];

function missingKeyResult(): McpToolCallResult {
  const lines = [
    "Missing RapidAPI key.",
    "",
    "Pass your RapidAPI key via:",
    "- Remote MCP header: X-RapidAPI-Key: <YOUR_RAPIDAPI_KEY>",
    "- Or stdio env var: RAPIDAPI_KEY=<YOUR_RAPIDAPI_KEY>",
    "",
    "Subscribe (free Basic tiers available) on RapidAPI Hub:",
    `- ${RAPIDAPI_CATALOG.plotcheck.name}: ${RAPIDAPI_CATALOG.plotcheck.hubUrl}`,
    `- ${RAPIDAPI_CATALOG.companyFinancials.name}: ${RAPIDAPI_CATALOG.companyFinancials.hubUrl}`,
    `- ${RAPIDAPI_CATALOG.publicTenders.name}: ${RAPIDAPI_CATALOG.publicTenders.hubUrl}`,
  ];
  return {
    isError: true,
    content: [{ type: "text", text: lines.join("\n") }],
  };
}

function appendLocationParams(params: URLSearchParams, args: Record<string, unknown>): string | null {
  if (typeof args.postcode === "string" && args.postcode.trim()) {
    params.set("postcode", args.postcode.trim());
  } else if (args.lat !== undefined && args.lng !== undefined) {
    params.set("lat", String(args.lat));
    params.set("lng", String(args.lng));
  } else {
    return "Provide either 'postcode' or both 'lat' and 'lng'.";
  }
  if (args.include_geometry === true) {
    params.set("include_geometry", "true");
  }
  return null;
}

/**
 * Routes an MCP tool call to the corresponding RapidAPI Hub endpoint.
 */
export async function executeToolCall(
  name: string,
  args: Record<string, unknown>,
  rapidApiKey: string | null,
  fetcher: typeof fetch = fetch,
): Promise<McpToolCallResult> {
  if (!rapidApiKey || !rapidApiKey.trim()) {
    return missingKeyResult();
  }

  let catalogEntry: (typeof RAPIDAPI_CATALOG)[keyof typeof RAPIDAPI_CATALOG];
  let pathWithQuery: string;
  let method: "GET" | "POST" = "GET";
  let body: string | undefined;

  switch (name) {
    case "uk_plotcheck_constraints": {
      catalogEntry = RAPIDAPI_CATALOG.plotcheck;
      const params = new URLSearchParams();
      const err = appendLocationParams(params, args);
      if (err) {
        return { isError: true, content: [{ type: "text", text: err }] };
      }
      pathWithQuery = `/v1/constraints?${params.toString()}`;
      break;
    }
    case "uk_plotcheck_area_risk": {
      catalogEntry = RAPIDAPI_CATALOG.plotcheck;
      const params = new URLSearchParams();
      const err = appendLocationParams(params, args);
      if (err) {
        return { isError: true, content: [{ type: "text", text: err }] };
      }
      pathWithQuery = `/v1/area-risk?${params.toString()}`;
      break;
    }
    case "uk_plotcheck_batch": {
      catalogEntry = RAPIDAPI_CATALOG.plotcheck;
      if (!Array.isArray(args.items) || args.items.length < 1 || args.items.length > 25) {
        return {
          isError: true,
          content: [{ type: "text", text: "'items' must be an array of 1 to 25 objects." }],
        };
      }
      method = "POST";
      pathWithQuery = "/v1/batch/constraints";
      body = JSON.stringify({
        items: args.items,
        include_geometry: args.include_geometry === true,
      });
      break;
    }
    case "uk_company_financials": {
      catalogEntry = RAPIDAPI_CATALOG.companyFinancials;
      const num = typeof args.company_number === "string" ? args.company_number.trim() : "";
      if (!num) {
        return { isError: true, content: [{ type: "text", text: "'company_number' is required." }] };
      }
      pathWithQuery = `/v1/company/${encodeURIComponent(num)}/financials`;
      break;
    }
    case "uk_company_risk": {
      catalogEntry = RAPIDAPI_CATALOG.companyFinancials;
      const num = typeof args.company_number === "string" ? args.company_number.trim() : "";
      if (!num) {
        return { isError: true, content: [{ type: "text", text: "'company_number' is required." }] };
      }
      pathWithQuery = `/v1/company/${encodeURIComponent(num)}/risk`;
      break;
    }
    case "uk_tenders_search": {
      catalogEntry = RAPIDAPI_CATALOG.publicTenders;
      const params = new URLSearchParams();
      for (const key of [
        "q",
        "stage",
        "source",
        "cpv",
        "min_value",
        "max_value",
        "region",
        "sme_only",
        "open_only",
        "days",
        "limit",
      ]) {
        const val = args[key];
        if (val !== undefined && val !== null && val !== "") {
          params.set(key, String(val));
        }
      }
      const qs = params.toString();
      pathWithQuery = qs ? `/v1/tenders/search?${qs}` : "/v1/tenders/search";
      break;
    }
    case "uk_tenders_stats": {
      catalogEntry = RAPIDAPI_CATALOG.publicTenders;
      const params = new URLSearchParams();
      if (args.days !== undefined && args.days !== null) {
        params.set("days", String(args.days));
      }
      const qs = params.toString();
      pathWithQuery = qs ? `/v1/tenders/stats?${qs}` : "/v1/tenders/stats";
      break;
    }
    default:
      return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  }

  const targetUrl = `https://${catalogEntry.host}${pathWithQuery}`;
  const headers: Record<string, string> = {
    "X-RapidAPI-Key": rapidApiKey.trim(),
    "X-RapidAPI-Host": catalogEntry.host,
    Accept: "application/json",
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  try {
    const res = await fetcher(targetUrl, {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(15000),
    });

    const text = await res.text();

    if (res.status === 401 || res.status === 403) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `RapidAPI returned HTTP ${res.status} for ${catalogEntry.name}. Ensure your X-RapidAPI-Key is valid and subscribed (free Basic tier available) at: ${catalogEntry.hubUrl}`,
          },
        ],
      };
    }

    if (!res.ok) {
      return {
        isError: true,
        content: [{ type: "text", text: `Upstream HTTP ${res.status}: ${text.slice(0, 1000)}` }],
      };
    }

    try {
      const parsed = JSON.parse(text);
      return {
        content: [{ type: "text", text: JSON.stringify(parsed, null, 2) }],
      };
    } catch {
      return {
        content: [{ type: "text", text }],
      };
    }
  } catch (err) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Request to ${catalogEntry.name} failed: ${err instanceof Error ? err.message : String(err)}`,
        },
      ],
    };
  }
}
