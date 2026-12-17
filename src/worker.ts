import { handleMcpJsonRpc, type JsonRpcRequest, type JsonRpcResponse } from "./mcp.js";
import { MCP_TOOLS, RAPIDAPI_CATALOG } from "./tools.js";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, X-RapidAPI-Key, Mcp-Session-Id",
};

function extractRapidApiKey(request: Request, url: URL): string | null {
  const direct = request.headers.get("X-RapidAPI-Key")?.trim();
  if (direct) return direct;

  const auth = request.headers.get("Authorization")?.trim();
  if (auth && /^Bearer\s+(.+)$/i.test(auth)) {
    return auth.replace(/^Bearer\s+/i, "").trim();
  }

  const queryKey = url.searchParams.get("rapidapi_key")?.trim();
  if (queryKey) return queryKey;

  return null;
}

function buildLandingHtml(origin: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>UK Gov Intel MCP Server</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 820px; margin: 2.5rem auto; padding: 0 1.25rem; line-height: 1.55; color: #111827; }
  code, pre { background: #f3f4f6; border-radius: 6px; font-family: ui-monospace, monospace; }
  pre { padding: 1rem; overflow-x: auto; }
  code { padding: 0.15rem 0.35rem; }
  .card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 1rem 1.25rem; margin: 1rem 0; }
</style>
</head>
<body>
<h1>UK Gov Intel MCP Server</h1>
<p>Remote Streamable HTTP &amp; stdio Model Context Protocol (MCP) server exposing 7 UK property planning, Companies House iXBRL financials/risk, and public procurement tender tools.</p>

<div class="card">
  <strong>Remote MCP Endpoint:</strong> <code>${origin}/mcp</code><br />
  <strong>Auth Header:</strong> <code>X-RapidAPI-Key: &lt;YOUR_RAPIDAPI_KEY&gt;</code> (or <code>Authorization: Bearer &lt;YOUR_RAPIDAPI_KEY&gt;</code>)
</div>

<h2>1. Get a Free API Key on RapidAPI Hub</h2>
<ul>
  <li><a href="${RAPIDAPI_CATALOG.plotcheck.hubUrl}">UK PlotCheck API</a> — Planning constraints, Flood Zone 2/3, HMO Article 4, IMD &amp; crime</li>
  <li><a href="${RAPIDAPI_CATALOG.companyFinancials.hubUrl}">UK Company Financials &amp; Risk API</a> — Live Companies House iXBRL parser + 0-100 risk score</li>
  <li><a href="${RAPIDAPI_CATALOG.publicTenders.hubUrl}">UK Public Tenders Unified API</a> — Contracts Finder + Find a Tender deduplicated search</li>
</ul>

<h2>2. Connect from Claude / Cursor / Antigravity / n8n</h2>
<pre>{
  "mcpServers": {
    "uk-gov-intel": {
      "url": "${origin}/mcp",
      "headers": {
        "X-RapidAPI-Key": "YOUR_RAPIDAPI_KEY"
      }
    }
  }
}</pre>

<h2>3. Or Run Locally via npx (stdio)</h2>
<pre>{
  "mcpServers": {
    "uk-gov-intel": {
      "command": "npx",
      "args": ["-y", "uk-gov-intel-mcp"],
      "env": {
        "RAPIDAPI_KEY": "YOUR_RAPIDAPI_KEY"
      }
    }
  }
}</pre>
</body>
</html>`;
}

export async function handleRequest(
  request: Request,
  env: Env,
  _ctx?: ExecutionContext,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const version = env.SERVER_VERSION || "1.0.0";

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    if (request.method === "GET" && path === "/health") {
      return Response.json(
        {
          status: "ok",
          service: "uk-gov-intel-mcp",
          version,
          tools: MCP_TOOLS.length,
          timestamp: new Date().toISOString(),
        },
        { headers: CORS_HEADERS },
      );
    }

    if (request.method === "GET" && path === "/.well-known/mcp/server-card.json") {
      return Response.json(
        {
          serverInfo: {
            name: "uk-gov-intel-mcp",
            title: "UK Gov Intel MCP",
            version,
          },
          transport: {
            type: "streamable-http",
            endpoint: `${url.origin}/mcp`,
          },
          authentication: {
            type: "apiKey",
            in: "header",
            name: "X-RapidAPI-Key",
            requiredForToolsCall: true,
          },
          tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
        },
        { headers: CORS_HEADERS },
      );
    }

    if (request.method === "GET" && path === "/") {
      const accept = request.headers.get("Accept") ?? "";
      if (accept.includes("application/json") && !accept.includes("text/html")) {
        return Response.json(
          {
            service: "uk-gov-intel-mcp",
            version,
            mcp_endpoint: `${url.origin}/mcp`,
            tools: MCP_TOOLS.map((t) => t.name),
            rapidapi_hub_apis: RAPIDAPI_CATALOG,
          },
          { headers: CORS_HEADERS },
        );
      }
      return new Response(buildLandingHtml(url.origin), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", ...CORS_HEADERS },
      });
    }

    if (request.method === "POST" && (path === "/mcp" || path === "/")) {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return Response.json(
          {
            jsonrpc: "2.0",
            id: null,
            error: { code: -32700, message: "Parse error: invalid JSON." },
          } satisfies JsonRpcResponse,
          { status: 400, headers: CORS_HEADERS },
        );
      }

      const rapidApiKey = extractRapidApiKey(request, url);

      if (Array.isArray(body)) {
        const responses = (
          await Promise.all(
            body.map((item) =>
              handleMcpJsonRpc(item as JsonRpcRequest, rapidApiKey, version, fetcher),
            ),
          )
        ).filter((r): r is JsonRpcResponse => r !== null);

        if (responses.length === 0) {
          return new Response(null, { status: 202, headers: CORS_HEADERS });
        }
        return Response.json(responses, { status: 200, headers: CORS_HEADERS });
      }

      const response = await handleMcpJsonRpc(
        body as JsonRpcRequest,
        rapidApiKey,
        version,
        fetcher,
      );
      if (response === null) {
        return new Response(null, { status: 202, headers: CORS_HEADERS });
      }
      return Response.json(response, { status: 200, headers: CORS_HEADERS });
    }

    if (request.method === "GET" && path === "/mcp") {
      return Response.json(
        { error: "Method not allowed. Use POST /mcp for JSON-RPC 2.0." },
        { status: 405, headers: { Allow: "POST, OPTIONS", ...CORS_HEADERS } },
      );
    }

    return Response.json({ error: "Not found" }, { status: 404, headers: CORS_HEADERS });
  } catch (err) {
    console.error(
      JSON.stringify({
        message: "mcp worker error",
        path,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    return Response.json({ error: "Internal server error" }, { status: 500, headers: CORS_HEADERS });
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handleRequest(request, env, ctx, fetch);
  },
} satisfies ExportedHandler<Env>;
