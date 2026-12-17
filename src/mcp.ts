import { executeToolCall, MCP_TOOLS } from "./tools.js";

export const MCP_PROTOCOL_VERSION = "2025-03-26";
export const MCP_SERVER_NAME = "uk-gov-intel-mcp";

export interface JsonRpcRequest {
  jsonrpc: string;
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

/**
 * Handles a single MCP JSON-RPC 2.0 request/notification.
 * Returns null for JSON-RPC notifications (no id).
 */
export async function handleMcpJsonRpc(
  msg: JsonRpcRequest,
  rapidApiKey: string | null,
  serverVersion: string,
  fetcher: typeof fetch = fetch,
): Promise<JsonRpcResponse | null> {
  const isNotification = msg.id === undefined;
  const id = msg.id ?? null;

  if (msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request." },
    };
  }

  if (msg.method === "notifications/initialized" || msg.method.startsWith("notifications/")) {
    return null;
  }

  let result: unknown;
  switch (msg.method) {
    case "initialize": {
      result = {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: MCP_SERVER_NAME,
          version: serverVersion,
        },
      };
      break;
    }
    case "ping": {
      result = {};
      break;
    }
    case "tools/list": {
      result = { tools: MCP_TOOLS };
      break;
    }
    case "resources/list": {
      result = { resources: [] };
      break;
    }
    case "prompts/list": {
      result = { prompts: [] };
      break;
    }
    case "tools/call": {
      const params = msg.params ?? {};
      const toolName = typeof params.name === "string" ? params.name : "";
      if (!toolName) {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Missing required 'params.name'." },
        };
      }
      const args =
        params.arguments && typeof params.arguments === "object"
          ? (params.arguments as Record<string, unknown>)
          : {};
      result = await executeToolCall(toolName, args, rapidApiKey, fetcher);
      break;
    }
    default: {
      if (isNotification) return null;
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${msg.method}` },
      };
    }
  }

  if (isNotification) {
    return null;
  }
  return {
    jsonrpc: "2.0",
    id,
    result,
  };
}
