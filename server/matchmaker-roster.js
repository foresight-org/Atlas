"use strict";

/**
 * Where the Matchmaking link reads and writes people: the RealData tab in
 * production, the local mock files in development. Same shape either way.
 */

const { isLocalMockMode } = require("./local-storage");

async function loadRoster({ write }) {
  if (isLocalMockMode()) {
    const { getLocalDatabase, getLocalAuth } = require("./local-storage");
    const [db, auth] = await Promise.all([getLocalDatabase(), getLocalAuth()]);
    return {
      mock: { db, auth },
      records: db.people
        .filter((person) => person.fullName)
        .map((person) => ({ person, auth: auth[person.id] || {} })),
    };
  }
  const { loadRealDataRecords } = require("./realdata-store");
  if (write) require("./sheet-read-cache").invalidateSheetReadCache("realdata-rows:");
  return loadRealDataRecords({ write });
}

async function commitRoster(roster, { updates, inserts }) {
  if (updates.length === 0 && inserts.length === 0) return;
  if (!roster.mock) {
    const { writeRealDataBatch } = require("./realdata-store");
    return writeRealDataBatch(roster.sheets, roster.sheetName, { updates, inserts });
  }
  const { saveLocalDatabase, saveLocalAuth } = require("./local-storage");
  const { db, auth } = roster.mock;
  for (const { person, auth: login } of [...updates, ...inserts]) {
    const index = db.people.findIndex((entry) => entry.id === person.id);
    if (index >= 0) db.people[index] = person;
    else db.people.push(person);
    auth[person.id] = { ...login, ...(auth[person.id] || {}) };
  }
  await saveLocalDatabase(db);
  await saveLocalAuth(auth);
}

module.exports = { loadRoster, commitRoster };
