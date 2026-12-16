import readline from "node:readline";
import { handleMcpJsonRpc, type JsonRpcRequest } from "./mcp.js";

const SERVER_VERSION = "1.0.0";
const rapidApiKey = process.env.RAPIDAPI_KEY?.trim() || null;

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  try {
    const req = JSON.parse(trimmed) as JsonRpcRequest;
    const res = await handleMcpJsonRpc(req, rapidApiKey, SERVER_VERSION, fetch);
    if (res !== null) {
      process.stdout.write(`${JSON.stringify(res)}\n`);
    }
  } catch {
    process.stdout.write(
      `${JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      })}\n`,
    );
  }
});
