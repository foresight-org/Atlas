"use strict";

/**
 * Where an agent may be sent after a member presses Allow.
 *
 * Any agent running on the member's own computer is welcome, whichever model
 * it uses: the reply goes to a loopback address, so it cannot leave the
 * machine. Hosted products are listed one by one. An open list would let
 * anyone build a page that asks a member to hand over the directory.
 *
 * To add a hosted agent, add its exact callback here and in
 * src/utils/agentReturn.ts.
 */

const HOSTED_CALLBACKS = new Set([
  "https://claude.ai/api/mcp/auth_callback",
  "https://claude.com/api/mcp/auth_callback",
  "https://chatgpt.com/connector_platform_oauth_redirect",
  "https://vscode.dev/redirect",
  "https://insiders.vscode.dev/redirect",
  "https://www.cursor.com/agents/mcp/oauth/callback",
  "cursor://anysphere.cursor-mcp/oauth/callback",
]);

/** Hosts that may publish a client metadata document. */
const METADATA_HOSTS = new Set([
  "claude.ai",
  "www.claude.ai",
  "claude.com",
  "www.claude.com",
  "chatgpt.com",
  "www.chatgpt.com",
  "nousresearch.github.io",
  "vscode.dev",
]);

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function parse(uri) {
  try {
    const url = new URL(uri);
    return url.username || url.password || url.hash ? null : url;
  } catch {
    return null;
  }
}

function isLoopback(uri) {
  const url = parse(uri);
  return Boolean(url && url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname) && !url.search);
}

function isAllowedRedirectUri(uri) {
  const url = parse(uri);
  if (!url) return false;
  if (HOSTED_CALLBACKS.has(uri) || isLoopback(uri)) return true;
  return (
    url.protocol === "https:" &&
    url.hostname === "chatgpt.com" &&
    /^\/connector\/oauth\/[A-Za-z0-9_-]+$/.test(url.pathname) &&
    !url.search
  );
}

/**
 * An agent on the computer listens on whichever port is free, so the port is
 * the one part that may differ from what it registered (RFC 8252, 7.3).
 */
function matchesRegistered(uri, registered) {
  if (registered.includes(uri)) return true;
  if (!isLoopback(uri)) return false;
  const { hostname, pathname } = new URL(uri);
  return registered.some((known) => {
    if (!isLoopback(known)) return false;
    const url = new URL(known);
    return url.hostname === hostname && url.pathname === pathname;
  });
}

/** How the record of consent names the agent. */
function agentLabel(uri) {
  if (isLoopback(uri)) return "an agent on their computer";
  return new URL(uri).hostname || "an agent";
}

module.exports = { METADATA_HOSTS, isAllowedRedirectUri, matchesRegistered, agentLabel };
