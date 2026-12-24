"use strict";

/**
 * The door between Foresight Matchmaking and the Atlas.
 *
 * They stay two apps with two databases. The verified email is the shared
 * key: Matchmaking sends it, and it finds one row here or makes one. The row
 * id comes back so both sides can name the same person.
 *
 * Everyone who arrives this way is a community account. Nothing here can
 * create, change, or sign in a fellow, grantee, nodee, or team member.
 *
 *   sync    bring people in, private until they say otherwise. dryRun previews
 *           it, and knownOnly refreshes people who already have an account
 *   open    one signed-in person asked to see the Atlas
 *   remove  they deleted their Matchmaking profile
 */

const crypto = require("crypto");
const { normalizeEmail, findRecordsByEmail, accountEmails, maskEmail } = require("./account-emails");
const { isCommunityPerson } = require("./role-types");
const { cleanCard, fillBlanks, refreshUnclaimed, newCommunityRecord } = require("./matchmaker-card");
const { KINDS, recordConsent } = require("./consent-log");
const { loadRoster, commitRoster } = require("./matchmaker-roster");
const { publicOrigin, requestLoginLink } = require("./login-link");
const { mailConfigured } = require("./mail");

const MAX_PEOPLE = 60;
/** Long enough for a redirect, too short to be worth keeping. */
const HANDOFF_TTL_MS = 5 * 60 * 1000;
const MIN_SECRET_LENGTH = 32;

function fail(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function digest(value) {
  return crypto.createHash("sha256").update(String(value)).digest();
}

/** Server to server. The secret never reaches a browser. */
function assertMatchmaker(req) {
  const secret = String(process.env.ATLAS_LINK_SECRET || "").trim();
  if (secret.length < MIN_SECRET_LENGTH) {
    throw fail(503, "The Matchmaking link is not configured on this deploy.");
  }
  const header = String(req.headers?.authorization || "");
  const given = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!crypto.timingSafeEqual(digest(given), digest(secret))) {
    throw fail(401, "Unknown caller.");
  }
}

function isClaimed(record) {
  return Boolean(record.auth?.passwordHash || record.auth?.claimedAt);
}

/** One address on two rows: the inner account is the one that decides. */
function findAccount(records, email) {
  const matches = findRecordsByEmail(records, email);
  return matches.find((record) => !isCommunityPerson(record.person)) || matches[0];
}

function findByName(records, fullName) {
  const { normalizeName } = require("./realdata-store");
  const wanted = normalizeName(fullName);
  return records.find((record) => normalizeName(record.person?.fullName) === wanted);
}

/**
 * Decide what one card means for the roster. Pure: the caller writes.
 *
 * created    no row had this email
 * absent     no row had this email, and the caller only wanted known people
 * updated    their row was never opened, so Matchmaking still describes them
 * filled     they use the Atlas; only fields they left empty were filled
 * unchanged  nothing to write
 * inner      already a fellow, grantee, nodee, or team member. Left alone
 * same_name  that name has a different email here. Left for a person to check
 */
function planOne(card, records, { knownOnly }) {
  const existing = findAccount(records, card.email);
  if (!existing) {
    if (knownOnly) return { status: "absent" };
    const namesake = findByName(records, card.fullName);
    if (namesake) return { status: "same_name", record: namesake };
    return { status: "created", record: newCommunityRecord(card), write: "insert" };
  }
  if (!isCommunityPerson(existing.person)) return { status: "inner", record: existing };

  const claimed = isClaimed(existing);
  const person = claimed ? fillBlanks(existing.person, card) : refreshUnclaimed(existing.person, card);
  if (!person) return { status: "unchanged", record: existing };
  return {
    status: claimed ? "filled" : "updated",
    record: { ...existing, person, unclaimedOnly: !claimed },
    write: "update",
  };
}

/** Plan a batch in order, so two cards for one person meet each other. */
function planAll(cards, roster, { knownOnly = false } = {}) {
  const records = [...roster.records];
  const updates = new Map();
  const inserts = new Map();
  const results = cards.map((card) => {
    const plan = planOne(card, records, { knownOnly });
    const id = plan.record?.person.id;
    if (plan.write === "insert") {
      records.push(plan.record);
      inserts.set(id, plan.record);
    } else if (plan.write === "update") {
      records[records.findIndex((record) => record.person?.id === id)] = plan.record;
      (inserts.has(id) ? inserts : updates).set(id, plan.record);
    }
    return { card, ...plan };
  });
  return { results, updates: [...updates.values()], inserts: [...inserts.values()] };
}

function tally(results) {
  const counts = { created: 0, updated: 0, filled: 0, unchanged: 0, inner: 0, same_name: 0, absent: 0, invalid: 0 };
  for (const row of results) counts[row.status] += 1;
  return counts;
}

/** What Matchmaking may know. Another person's address only ever appears masked. */
function publicResult({ card, status, record }) {
  return {
    email: card.email,
    status,
    ...(status === "same_name" ? { onAtlas: maskEmail(accountEmails(record.person)[0] || "") } : {}),
    ...(status !== "same_name" && record ? { atlasId: record.person.id } : {}),
  };
}

async function syncPeople(body) {
  const people = Array.isArray(body?.people) ? body.people : [];
  if (people.length === 0) throw fail(400, "Send at least one person.");
  if (people.length > MAX_PEOPLE) throw fail(400, `Send up to ${MAX_PEOPLE} people at a time.`);

  const dryRun = body?.dryRun === true;
  const cards = [];
  const invalid = [];
  for (const input of people) {
    const card = cleanCard(input);
    if (card) cards.push(card);
    else invalid.push({ email: normalizeEmail(input?.email), status: "invalid" });
  }

  const roster = await loadRoster({ write: !dryRun });
  const plan = planAll(cards, roster, { knownOnly: body?.knownOnly === true });
  if (!dryRun) await commitRoster(roster, plan);
  const results = [...plan.results.map(publicResult), ...invalid];
  return { dryRun, counts: tally(results), results };
}

/**
 * Open the Atlas for one person.
 *
 * A community account goes straight in when Matchmaking says the person
 * opened a link in their own inbox. Everyone else gets the Atlas's ordinary
 * sign-in email, so a Matchmaking session is never a key to the inner atlas.
 *
 * The button they pressed says what others will see. From a verified person
 * that is the yes that shows a new profile. Otherwise it stays private, and
 * the Atlas asks once they have signed in.
 */
async function openAtlas(body, req) {
  const card = cleanCard(body?.person);
  if (!card) throw fail(400, "A name and an email are needed.");

  const verified = body?.verified === true;
  card.shown = verified && !card.hidden;
  const roster = await loadRoster({ write: true });
  const plan = planAll([card], roster);
  const [{ status, record }] = plan.results;
  if (status === "same_name") return { status: "review" };
  if (card.shown && (status === "created" || status === "updated")) {
    await recordConsent({ personId: record.person.id, kind: KINDS.PROFILE_SHOWN, detail: "Foresight Matchmaking" });
  }
  await commitRoster(roster, plan);

  const origin = publicOrigin(req);
  if (verified && isCommunityPerson(record.person)) {
    const { issueSignInToken } = require("./directory-auth");
    const token = issueSignInToken(record.person.id, HANDOFF_TTL_MS, record.auth?.passwordHash);
    return { status: "open", url: `${origin}/claim?token=${encodeURIComponent(token)}` };
  }

  // The sign-in email goes out only when one account answers to the address.
  const mailable = mailConfigured() && findRecordsByEmail(roster.records, card.email).length <= 1;
  if (!mailable) return { status: "sign_in", url: `${origin}/profile` };
  await requestLoginLink(req, { email: card.email });
  return { status: "emailed" };
}

/**
 * They deleted their Matchmaking profile. A row nobody ever opened is emptied.
 * Its id stays so no other row moves. An account they use here is theirs, and
 * is deleted from the Atlas side.
 */
async function removePerson(body) {
  const email = normalizeEmail(body?.email);
  if (!email) throw fail(400, "An email is needed.");
  const roster = await loadRoster({ write: true });
  const record = findAccount(roster.records, email);
  if (!record) return { status: "absent" };
  if (!isCommunityPerson(record.person) || isClaimed(record)) return { status: "kept" };
  const emptied = {
    ...record,
    unclaimedOnly: true,
    person: { id: record.person.id, roleType: "Community", roleTypes: ["Community"], isPrivate: true },
  };
  await commitRoster(roster, { updates: [emptied], inserts: [] });
  return { status: "removed" };
}

const ACTIONS = { sync: syncPeople, open: openAtlas, remove: removePerson };

/** One write at a time per process, so a double tap cannot add a person twice. */
let queue = Promise.resolve();
function inOrder(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

async function handleMatchmakerLink(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    assertMatchmaker(req);
    const action = Object.hasOwn(ACTIONS, String(req.body?.action)) ? ACTIONS[req.body.action] : null;
    if (!action) throw fail(400, "Unknown action.");
    return res.status(200).json(await inOrder(() => action(req.body, req)));
  } catch (error) {
    if (error?.statusCode) return res.status(error.statusCode).json({ error: error.message });
    console.error("[matchmaker-link]", error?.message || error);
    return res.status(500).json({ error: "The Atlas could not complete that request." });
  }
}

module.exports = { handleMatchmakerLink, planAll };
