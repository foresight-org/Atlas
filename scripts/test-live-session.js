#!/usr/bin/env node

/**
 * Local checks for the live session gate.
 *
 * A mock login must carry the current password fingerprint, and a password
 * change must stop the previous session from reading or refreshing.
 * The sheet cache must also drop a read that started before an invalidation.
 */

process.env.FORESIGHT_FORCE_MOCK = "1";

const assert = require("assert");
const crypto = require("crypto");
const {
  cachedSheetRead,
  invalidateSheetReadCache,
} = require("../server/sheet-read-cache");
const {
  requireLiveDirectorySession,
  issueDirectorySession,
  passwordVersion,
} = require("../server/directory-auth");
const {
  createLocalProfile,
  authenticateLocalMember,
  changeLocalMemberPassword,
  refreshLocalMemberSession,
  getLocalDatabase,
  saveLocalDatabase,
  getLocalAuth,
  saveLocalAuth,
} = require("../server/local-storage");

function requestWith(token) {
  return { headers: { authorization: `Bearer ${token}` } };
}

async function testCacheGeneration() {
  const key = `test-cache:${crypto.randomBytes(4).toString("hex")}`;
  let loads = 0;
  const first = await cachedSheetRead(key, async () => {
    loads += 1;
    return "old";
  });
  assert.equal(first, "old");
  const cached = await cachedSheetRead(key, async () => {
    loads += 1;
    return "should-not-load";
  });
  assert.equal(cached, "old");
  assert.equal(loads, 1);

  invalidateSheetReadCache(key);
  let release;
  const pending = cachedSheetRead(key, async () => {
    loads += 1;
    await new Promise((resolve) => {
      release = resolve;
    });
    return "stale-inflight";
  });
  await new Promise((resolve) => setImmediate(resolve));
  invalidateSheetReadCache(key);
  release();
  assert.equal(await pending, "stale-inflight");
  const fresh = await cachedSheetRead(key, async () => {
    loads += 1;
    return "fresh";
  });
  assert.equal(fresh, "fresh");
}

async function testMockSession() {
  const stamp = crypto.randomBytes(4).toString("hex");
  const fullName = `Session Check ${stamp}`;
  const email = `session-check-${stamp}@example.invalid`;
  const password = `Check-${stamp}-ok`;
  const nextPassword = `Next-${stamp}-ok`;
  let personId = "";

  try {
    const created = await createLocalProfile(
      {
        fullName,
        email,
        roleType: "Fellow",
        currentCity: "Berlin",
        currentCountry: "Germany",
      },
      password,
    );
    personId = created.person.id;

    const login = await authenticateLocalMember(fullName, password);
    const payload = JSON.parse(
      Buffer.from(login.auth.token.split(".")[0], "base64url").toString("utf8"),
    );
    const auth = await getLocalAuth();
    assert.equal(payload.pwv, passwordVersion(auth[personId].passwordHash));

    const live = await requireLiveDirectorySession(requestWith(login.auth.token));
    assert.equal(live.personId, personId);

    const emptyHashSession = issueDirectorySession({
      person: created.person,
      auth: { passwordHash: "", mustChangePassword: false },
    });
    await assert.rejects(
      () => requireLiveDirectorySession(requestWith(emptyHashSession.token)),
      (error) => error.statusCode === 401,
    );

    const changed = await changeLocalMemberPassword(
      live,
      password,
      nextPassword,
    );
    await assert.rejects(
      () => requireLiveDirectorySession(requestWith(login.auth.token)),
      (error) => error.statusCode === 401,
    );
    await assert.rejects(
      () => refreshLocalMemberSession(live),
      (error) => error.statusCode === 401,
    );

    const stillLive = await requireLiveDirectorySession(
      requestWith(changed.auth.token),
    );
    assert.equal(stillLive.personId, personId);
  } finally {
    if (personId) {
      const db = await getLocalDatabase();
      db.people = (db.people || []).filter((person) => person.id !== personId);
      await saveLocalDatabase(db);
      const auth = await getLocalAuth();
      delete auth[personId];
      await saveLocalAuth(auth);
    }
  }
}

async function main() {
  await testCacheGeneration();
  await testMockSession();
  console.log("live session checks passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
