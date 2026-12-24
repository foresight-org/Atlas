/**
 * Where the browser may go once a member has answered an agent.
 *
 * The server holds the real list, in server/assistant/agent-addresses.js.
 * This second look keeps a bad reply from ever becoming a navigation.
 */

const HOSTED = new Set([
  "claude.ai",
  "claude.com",
  "chatgpt.com",
  "vscode.dev",
  "insiders.vscode.dev",
  "www.cursor.com",
]);
const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

function parse(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

function onThisComputer(url: URL): boolean {
  return url.protocol === "http:" && LOOPBACK.has(url.hostname);
}

export function isAgentReturn(address: string): boolean {
  const url = parse(address);
  if (!url) return false;
  if (url.protocol === "cursor:") return url.hostname === "anysphere.cursor-mcp";
  return onThisComputer(url) || (url.protocol === "https:" && HOSTED.has(url.hostname));
}

/** Who is asking, in words a person can check. */
export function agentName(address: string): string {
  const url = parse(address);
  if (!url) return "An agent";
  return onThisComputer(url) ? "An agent on this computer" : url.hostname;
}
