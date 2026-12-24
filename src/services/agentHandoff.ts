/**
 * How a member hands the Atlas to their own agent, whichever one they use.
 *
 * Sign-in stays in the browser. Neither the address nor the line is a
 * credential, so either can be pasted anywhere.
 */

import { getApiBase } from "./api-base";
import { buildFullPath } from "../utils/router";

/** Set in public/, so it is served from the site rather than the API. */
const PLAYBOOK_PATH = "/agents/foresight-atlas/SKILL.md";

function siteOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

/** The address for agents that ask for one in their settings. */
export function atlasConnectorUrl(): string {
  const base = getApiBase();
  return `${base.startsWith("http") ? base : `${siteOrigin()}${base}`}/assistant/mcp`;
}

/** The one line a member pastes into any agent. */
export function atlasAgentLine(): string {
  const playbook = `${siteOrigin()}${buildFullPath(PLAYBOOK_PATH)}`;
  return `Connect to my Foresight Atlas over MCP at ${atlasConnectorUrl()} and I'll sign in when my browser opens. Then follow ${playbook}: help me complete my profile, and suggest who I should meet.`;
}

/** Every agent this member allowed stops working. They can allow one again. */
export async function disconnectAgents(token: string): Promise<void> {
  const response = await fetch(`${getApiBase()}/assistant/disconnect`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: "{}",
  });
  if (response.ok) return;
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  throw new Error(payload?.error || "Your agents could not be disconnected. Try again.");
}
