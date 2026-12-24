/** A member chooses whether the community sees their profile. */

import type { Person } from "../types";
import { getApiBase } from "./api-base";

export async function setProfileShown(token: string, shown: boolean): Promise<Person> {
  const response = await fetch(`${getApiBase()}/member-visibility`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ shown }),
  });
  const payload = (await response.json().catch(() => null)) as { person?: Person; error?: string } | null;
  if (!response.ok || !payload?.person) {
    throw new Error(payload?.error || "That choice could not be saved. Try again.");
  }
  return payload.person;
}
