"use strict";

/**
 * A member shows or hides their own profile.
 *
 * It moves one flag and records the choice. It does not go through the
 * profile form's save, so answering this question can never edit a bio.
 */

const { loadRoster, commitRoster } = require("./matchmaker-roster");
const { KINDS, recordConsent } = require("./consent-log");

async function setVisibility({ personId, shown, from }) {
  const roster = await loadRoster({ write: true });
  const record = roster.records.find((entry) => entry.person.id === personId);
  if (!record) {
    const error = new Error("We could not find your profile.");
    error.statusCode = 404;
    throw error;
  }
  const person = { ...record.person, isPrivate: !shown };
  if (shown) await recordConsent({ personId, kind: KINDS.PROFILE_SHOWN, detail: from });
  await commitRoster(roster, { updates: [{ ...record, person }], inserts: [] });
  if (!shown) await recordConsent({ personId, kind: KINDS.PROFILE_HIDDEN, detail: from });

  const { email: _email, otherEmails: _otherEmails, ...own } = person;
  return own;
}

async function handleVisibility(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { getDirectorySessionFromRequest } = require("./directory-auth");
  let session;
  try {
    session = getDirectorySessionFromRequest(req);
  } catch {
    return res.status(401).json({ error: "Sign in to change who can see your profile." });
  }
  if (typeof req.body?.shown !== "boolean") {
    return res.status(400).json({ error: "Choose to show or hide your profile." });
  }
  try {
    const person = await setVisibility({
      personId: session.personId,
      shown: req.body.shown,
      from: "Atlas welcome",
    });
    return res.status(200).json({ person });
  } catch (error) {
    if (error?.statusCode) return res.status(error.statusCode).json({ error: error.message });
    console.error("[visibility]", error?.message || error);
    return res.status(500).json({ error: "The Atlas could not save that choice. Try again." });
  }
}

module.exports = { handleVisibility };
