import { describe, expect, it } from "vitest";
import type { JsonRpcResponse } from "../src/mcp.js";
import { handleRequest } from "../src/worker.js";

const testEnv: Env = {
  SERVER_VERSION: "1.0.0",
};

function mcpPost(
  body: unknown,
  headers?: Record<string, string>,
): Request {
  return new Request("https://mcp.example.com/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("uk-gov-intel-mcp", () => {
  it("handles initialize, ping, tools/list, and server-card discovery", async () => {
    const cardRes = await handleRequest(
      new Request("https://mcp.example.com/.well-known/mcp/server-card.json"),
      testEnv,
    );
    expect(cardRes.status).toBe(200);
    const card = (await cardRes.json()) as {
      transport: { endpoint: string };
      tools: Array<{ name: string }>;
    };
    expect(card.transport.endpoint).toBe("https://mcp.example.com/mcp");
    expect(card.tools).toHaveLength(7);

    const initRes = await handleRequest(
      mcpPost({ jsonrpc: "2.0", id: 1, method: "initialize" }),
      testEnv,
    );
    expect(initRes.status).toBe(200);
    const initJson = (await initRes.json()) as JsonRpcResponse;
    expect((initJson.result as { protocolVersion: string }).protocolVersion).toBe("2025-03-26");

    const pingRes = await handleRequest(
      mcpPost({ jsonrpc: "2.0", id: 2, method: "ping" }),
      testEnv,
    );
    expect(pingRes.status).toBe(200);

    const listRes = await handleRequest(
      mcpPost({ jsonrpc: "2.0", id: 3, method: "tools/list" }),
      testEnv,
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as JsonRpcResponse;
    const names = ((listJson.result as { tools: Array<{ name: string }> }).tools).map((t) => t.name);
    expect(names).toEqual([
      "uk_plotcheck_constraints",
      "uk_plotcheck_area_risk",
      "uk_plotcheck_batch",
      "uk_company_financials",
      "uk_company_risk",
      "uk_tenders_search",
      "uk_tenders_stats",
    ]);
  });

  it("returns actionable RapidAPI links when X-RapidAPI-Key is missing", async () => {
    const res = await handleRequest(
      mcpPost({
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "uk_plotcheck_constraints", arguments: { postcode: "OX1 1DP" } },
      }),
      testEnv,
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as JsonRpcResponse;
    const result = json.result as { isError: boolean; content: Array<{ text: string }> };
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("https://rapidapi.com/dalnaspidal/api/uk-plotcheck-api");
  });

  it("routes all 3 API families with correct RapidAPI Host & Key headers and handles 403 subscription errors", async () => {
    const seenCalls: Array<{ url: string; host: string | null; key: string | null }> = [];
    const mockFetcher: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const headers = new Headers(init?.headers);
      seenCalls.push({
        url,
        host: headers.get("X-RapidAPI-Host"),
        key: headers.get("X-RapidAPI-Key"),
      });

      if (url.includes("uk-company-financials-risk-api")) {
        return new Response("Not subscribed", { status: 403 });
      }
      return Response.json({ ok: true, url });
    };

    // 1. PlotCheck
    const r1 = await handleRequest(
      mcpPost(
        {
          jsonrpc: "2.0",
          id: 10,
          method: "tools/call",
          params: { name: "uk_plotcheck_constraints", arguments: { postcode: "OX1 1DP" } },
        },
        { "X-RapidAPI-Key": "test-rapid-key" },
      ),
      testEnv,
      undefined,
      mockFetcher,
    );
    const j1 = (await r1.json()) as JsonRpcResponse;
    expect((j1.result as { isError?: boolean }).isError).toBeUndefined();

    // 2. Tenders
    await handleRequest(
      mcpPost(
        {
          jsonrpc: "2.0",
          id: 11,
          method: "tools/call",
          params: { name: "uk_tenders_search", arguments: { q: "cloud", open_only: true } },
        },
        { Authorization: "Bearer test-rapid-key" },
      ),
      testEnv,
      undefined,
      mockFetcher,
    );

    // 3. Company Financials (403 -> subscription guidance)
    const r3 = await handleRequest(
      mcpPost(
        {
          jsonrpc: "2.0",
          id: 12,
          method: "tools/call",
          params: { name: "uk_company_financials", arguments: { company_number: "00049631" } },
        },
        { "X-RapidAPI-Key": "test-rapid-key" },
      ),
      testEnv,
      undefined,
      mockFetcher,
    );
    const j3 = (await r3.json()) as JsonRpcResponse;
    const res3 = j3.result as { isError: boolean; content: Array<{ text: string }> };
    expect(res3.isError).toBe(true);
    expect(res3.content[0].text).toContain(
      "https://rapidapi.com/dalnaspidal/api/uk-company-financials-risk-api",
    );

    expect(seenCalls[0].host).toBe("uk-plotcheck-api.p.rapidapi.com");
    expect(seenCalls[0].key).toBe("test-rapid-key");
    expect(seenCalls[1].host).toBe("uk-public-tenders-unified-api.p.rapidapi.com");
    expect(seenCalls[1].url).toContain("q=cloud");
    expect(seenCalls[2].host).toBe("uk-company-financials-risk-api.p.rapidapi.com");
  });

  it("handles MCP optional resources/list, prompts/list, and GET /mcp 405 cleanly", async () => {
    const resList = await handleRequest(
      mcpPost({ jsonrpc: "2.0", id: 20, method: "resources/list", params: {} }),
      testEnv,
    );
    expect(resList.status).toBe(200);
    expect(((await resList.json()) as JsonRpcResponse).result).toEqual({ resources: [] });

    const prmList = await handleRequest(
      mcpPost({ jsonrpc: "2.0", id: 21, method: "prompts/list", params: {} }),
      testEnv,
    );
    expect(prmList.status).toBe(200);
    expect(((await prmList.json()) as JsonRpcResponse).result).toEqual({ prompts: [] });

    const getMcp = await handleRequest(
      new Request("https://mcp.example.com/mcp", { method: "GET" }),
      testEnv,
    );
    expect(getMcp.status).toBe(405);
    expect(getMcp.headers.get("Allow")).toContain("POST");
  });
});
