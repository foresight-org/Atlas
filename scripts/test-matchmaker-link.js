#!/usr/bin/env node
/**
 * The Matchmaking link adds community accounts and nothing else.
 *
 *   FORESIGHT_FORCE_MOCK=1 node scripts/test-matchmaker-link.js
 *
 * Runs against the mock files and puts them back. The last part drives the
 * real sheet writer with a stand-in for Google, so the guards on password
 * hashes are tested without a spreadsheet.
 */

process.env.FORESIGHT_FORCE_MOCK = "1";
process.env.DIRECTORY_SESSION_SECRET ||= "test-matchmaker-secret";
process.env.SPREADSHEET_ID ||= "mock-test-sheet";
process.env.ATLAS_LINK_SECRET = "test-link-secret-".repeat(3);
delete process.env.RESEND_API_KEY;
delete process.env.CLAIM_BASE_URL;

const assert = require("assert");
const fs = require("fs");
const http = require("http");
const { AUTH_FILE, DATABASE_FILE, getLocalAuth } = require("../server/local-storage");
const { PEOPLE_HEADERS } = require("./sheet-schema.js");
const { writeRealDataBatch } = require("../server/realdata-store");
const { callTool } = require("../server/assistant/mcp");
const { KINDS, MOCK_FILE: CONSENTS_FILE } = require("../server/consent-log");

const readPeople = () => JSON.parse(fs.readFileSync(DATABASE_FILE, "utf8")).people;
const readAuth = () => JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
const readConsents = () => (fs.existsSync(CONSENTS_FILE) ? JSON.parse(fs.readFileSync(CONSENTS_FILE, "utf8")) : []);
const consentsOf = (id) => readConsents().filter((row) => row.personId === id).map((row) => row.kind);
const personWith = (email) => readPeople().find((person) => person.email === email);

const MIRA = {
  email: "Mira@Example.org",
  fullName: "Mira Example",
  affiliation: "Example Lab",
  country: "Germany",
  tagline: "=HYPERLINK(\"https://evil.example\")",
  about: "Wearable sensors for sleep.",
  lookingFor: "A clinician who runs sleep studies.",
  focus: ["Neurotechnology", "Made up", "Neurotechnology"],
};

async function linkChecks(post) {
  const stranger = await post({ action: "sync", people: [MIRA] }, "wrong");
  assert.strictEqual(stranger.status, 401, "a wrong secret is refused");
  assert.strictEqual((await post({ action: "constructor" })).status, 400, "only listed actions run");

  const before = readPeople();
  const preview = await post({ action: "sync", dryRun: true, people: [MIRA] });
  assert.strictEqual(preview.body.counts.created, 1);
  assert.strictEqual(readPeople().length, before.length, "a preview writes nothing");

  const absent = await post({ action: "sync", knownOnly: true, people: [MIRA] });
  assert.strictEqual(absent.body.counts.absent, 1);
  assert.strictEqual(readPeople().length, before.length, "saving a Matchmaking profile makes no account here");

  const alice = before.find((person) => person.id === "mock-person-alice");
  const synced = await post({
    action: "sync",
    people: [
      MIRA,
      { ...MIRA, email: "mira@example.org" },
      { fullName: alice.fullName, email: alice.email, tagline: "Overwritten" },
      { fullName: alice.fullName, email: "someone.else@example.org" },
      { fullName: "", email: "nobody@example.org" },
    ],
  });
  assert.deepStrictEqual(
    synced.body.results.map((row) => row.status),
    ["created", "unchanged", "inner", "same_name", "invalid"],
  );
  assert(!JSON.stringify(synced.body.results[3]).includes(alice.email), "another person's address stays masked");
  const mira = personWith("mira@example.org");
  assert.deepStrictEqual(mira.roleTypes, ["Community"]);
  assert.deepStrictEqual(mira.focusTags, ["Neurotechnology"]);
  assert.strictEqual(mira.isPrivate, true, "being brought in shows nobody");
  assert.strictEqual(readPeople().filter((person) => person.email === "mira@example.org").length, 1);
  assert.deepStrictEqual(readPeople().find((person) => person.id === alice.id), alice, "an inner profile is untouched");

  await post({ action: "sync", people: [{ ...MIRA, hidden: true, tagline: "Sleep sensing" }] });
  assert.strictEqual(personWith("mira@example.org").isPrivate, true, "an unopened row follows Matchmaking");
  await post({ action: "sync", people: [MIRA] });
  assert.strictEqual(personWith("mira@example.org").isPrivate, true, "no longer hidden there is not a yes here");
  const latest = { ...MIRA, tagline: "Sleep sensing" };

  const unverified = await post({ action: "open", person: latest });
  assert(!JSON.stringify(unverified.body).includes("token="), "an unverified session gets no sign-in link");
  assert.strictEqual(personWith("mira@example.org").isPrivate, true, "and cannot show the profile");
  assert.deepStrictEqual(consentsOf(mira.id), []);
  const inner = await post({ action: "open", verified: true, person: { fullName: alice.fullName, email: alice.email } });
  assert(!JSON.stringify(inner.body).includes("token="), "the inner atlas is never opened from Matchmaking");
  const opened = await post({ action: "open", verified: true, person: latest });
  assert.strictEqual(opened.body.status, "open");
  assert.strictEqual(personWith("mira@example.org").isPrivate, false, "asking to open it from a verified email shows her");
  assert.deepStrictEqual(consentsOf(mira.id), [KINDS.PROFILE_SHOWN], "and the yes is on record");
  return new URL(opened.body.url).searchParams.get("token");
}

async function claimedChecks(post, redeem, token, send) {
  const session = await redeem(token);
  assert.strictEqual(session.status, 200, "the link signs her in");
  assert(readAuth()[personWith("mira@example.org").id].claimedAt, "opening the Atlas claims the account");
  await visibilityChecks(send, session.body.auth.token);

  await post({ action: "sync", people: [{ ...MIRA, tagline: "Changed elsewhere", hidden: true }] });
  const mira = personWith("mira@example.org");
  assert.strictEqual(mira.shortProjectTagline, "Sleep sensing", "her own words win once she uses the Atlas");
  assert.strictEqual(mira.isPrivate, false, "and so does her choice to be listed");
  assert.strictEqual((await post({ action: "remove", email: MIRA.email })).body.status, "kept");

  await post({ action: "sync", people: [{ fullName: "Unopened Example", email: "unopened@example.org" }] });
  assert.strictEqual((await post({ action: "remove", email: "unopened@example.org" })).body.status, "removed");
  assert(!JSON.stringify(readPeople()).includes("unopened@example.org"), "a removed person leaves no address behind");
}

async function visibilityChecks(send, session) {
  const choose = (shown, token = session) =>
    send("/api/member-visibility", { shown }, token ? { Authorization: `Bearer ${token}` } : {});
  const before = personWith("mira@example.org");
  assert.strictEqual((await choose(false, "")).status, 401, "only a signed-in member can choose");
  assert.strictEqual((await choose("yes")).status, 400, "a choice is true or false");

  const hidden = await choose(false);
  assert.strictEqual(hidden.status, 200);
  assert(!JSON.stringify(hidden.body).includes("mira@example.org"), "the answer carries no address");
  assert.deepStrictEqual(personWith("mira@example.org"), { ...before, isPrivate: true }, "only the one flag moves");
  await choose(true);
  assert.deepStrictEqual(personWith("mira@example.org"), before);
  assert.deepStrictEqual(consentsOf(before.id).slice(-2), [KINDS.PROFILE_HIDDEN, KINDS.PROFILE_SHOWN]);
}

/** Just enough of the Sheets client for the batch writer. */
function fakeSheets(rows) {
  const calls = { updated: [], appended: [] };
  const values = {
    get: async () => ({ data: { values: rows } }),
    batchUpdate: async ({ requestBody }) => calls.updated.push(...requestBody.data),
    append: async ({ requestBody }) => calls.appended.push(...requestBody.values),
  };
  return { calls, sheets: { spreadsheets: { values } } };
}

async function sheetChecks() {
  const row = (fields) => PEOPLE_HEADERS.map((header) => fields[header] ?? "");
  const cell = (values, header) => values[PEOPLE_HEADERS.indexOf(header)];
  const { calls, sheets } = fakeSheets([
    PEOPLE_HEADERS,
    row({ id: "open", fullName: "Open", roleType: "Community", passwordHash: "hash-now", claimedAt: "2026-01-01" }),
    row({ id: "raced", fullName: "Raced", roleType: "Community", claimedAt: "2026-01-02" }),
  ]);
  const record = (id, extra = {}) => ({
    person: { id, fullName: id, roleTypes: ["Community"], shortProjectTagline: "=1+1" },
    auth: {},
    ...extra,
  });
  await writeRealDataBatch(sheets, "RealData", {
    updates: [record("open"), record("raced", { unclaimedOnly: true })],
    inserts: [record("new")],
  });
  assert.strictEqual(calls.updated.length, 1, "a row claimed mid-import is left alone");
  assert.strictEqual(cell(calls.updated[0].values[0], "passwordHash"), "hash-now", "the password hash survives");
  assert.strictEqual(cell(calls.updated[0].values[0], "claimedAt"), "2026-01-01");
  assert.strictEqual(calls.appended.length, 1);
  assert.strictEqual(cell(calls.appended[0], "shortProjectTagline"), "'=1+1", "text can never run as a formula");
}

async function assistantChecks() {
  const me = { id: "me", fullName: "Me", roleType: "Community", focusTags: ["Space"], currentlyLookingFor: "Someone who builds radiation sensors", currentCity: "Berlin" };
  const people = [
    me,
    { id: "a", fullName: "Sensor Person", roleType: "Community", focusTags: ["Space"], expandedProjectDescription: "A radiation sensor for small satellites.", currentCity: "Berlin", email: "secret@example.org" },
    { id: "b", fullName: "Other Person", roleType: "Community", focusTags: ["Secure AI"], currentCity: "Berlin" },
    { id: "c", fullName: "Fellow Person", roleType: "Fellow", focusTags: ["Space"], expandedProjectDescription: "Radiation sensors." },
  ];
  const community = { publicPeople: people, events: [], rsvps: [] };
  const ask = async (name, args) => {
    const result = await callTool(name, args, { person: me }, community, "https://atlas.foresight.org");
    const text = result.content[0].text;
    return { ...result, text, data: result.isError ? null : JSON.parse(text.slice(text.indexOf("\n\n{"))) };
  };

  const suggested = await ask("suggest_people", {});
  assert.deepStrictEqual(suggested.data.people.map((person) => person.name), ["Sensor Person"]);
  assert(suggested.data.people[0].why.some((reason) => reason.includes("radiation")), "a suggestion says why");
  assert(!suggested.text.includes("secret@example.org"), "no roster email in a suggestion");
  assert.strictEqual((await ask("suggest_people", { goal: "opera singer" })).data.people.length, 0, "no match is said plainly");
  assert.strictEqual((await ask("search_people", { query: "radiation" })).data.total, 1, "search stays on the member's layer");
  assert.strictEqual((await ask("search_people", { query: "secret@example.org" })).data.total, 0, "an email cannot be probed for");
  assert((await ask("search_people", { query: "a" })).isError);
  assert((await ask("my_profile", {})).data.missing.some(({ field }) => field === "about"));
}

async function main() {
  await getLocalAuth();
  const saved = [DATABASE_FILE, AUTH_FILE].map((file) => [file, fs.readFileSync(file, "utf8")]);
  const consentsBefore = fs.existsSync(CONSENTS_FILE) ? fs.readFileSync(CONSENTS_FILE, "utf8") : null;
  const server = http.createServer(require("../server/index.mock"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = async (path, body, headers = {}) => {
    const response = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
  const post = (body, secret = process.env.ATLAS_LINK_SECRET) =>
    send("/api/member-matchmaker", body, { Authorization: `Bearer ${secret}` });
  const redeem = (token) => send("/api/member-login-redeem", { token });

  try {
    const token = await linkChecks(post);
    await claimedChecks(post, redeem, token, send);
    await sheetChecks();
    await assistantChecks();
    delete process.env.ATLAS_LINK_SECRET;
    assert.strictEqual((await post({ action: "sync", people: [MIRA] }, "")).status, 503, "no secret, no link");
    console.log("matchmaker link: all checks passed");
  } finally {
    for (const [file, content] of saved) fs.writeFileSync(file, content);
    if (consentsBefore === null) fs.rmSync(CONSENTS_FILE, { force: true });
    else fs.writeFileSync(CONSENTS_FILE, consentsBefore);
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
