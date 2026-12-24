"use strict";

/**
 * What a member agreed to, and when they took it back.
 *
 * One append-only tab, written in the order things happened and never edited.
 * It answers two questions: "when did this person say yes?" and "is this
 * agent connection older than the last time they said stop?"
 *
 * The tab is made on the first write. RealData is never touched from here.
 */

const fs = require("fs/promises");
const path = require("path");
const { SHEET_NAMES, CONSENTS_HEADERS, getSpreadsheetId } = require("../scripts/sheet-schema.js");
const { isLocalMockMode } = require("./local-storage");
const { literalRow } = require("./sheet-cells");
const { cachedSheetRead, invalidateSheetReadCache } = require("./sheet-read-cache");

const MOCK_FILE = path.resolve(__dirname, "../mock/consents.local.json");
const CACHE_KEY = "consents:rows";

const KINDS = Object.freeze({
  PROFILE_SHOWN: "profile_shown",
  PROFILE_HIDDEN: "profile_hidden",
  AGENT_ALLOWED: "agent_allowed",
  AGENTS_DISCONNECTED: "agents_disconnected",
});

function range(cells) {
  return `'${SHEET_NAMES.CONSENTS}'!${cells}`;
}

function isMissingTab(error) {
  return Number(error?.code) === 400 && String(error?.message || "").includes("Unable to parse range");
}

async function sheetsClient(write) {
  const { getSheetsClient } = require("./realdata-store");
  const sheets = await getSheetsClient({ write });
  if (!sheets) throw new Error("Google Sheets credentials are not configured.");
  return sheets;
}

async function readMock() {
  try {
    return JSON.parse(await fs.readFile(MOCK_FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function readRows() {
  if (isLocalMockMode()) return readMock();
  return cachedSheetRead(CACHE_KEY, async () => {
    const sheets = await sheetsClient(false);
    try {
      const { data } = await sheets.spreadsheets.values.get({
        spreadsheetId: getSpreadsheetId(),
        range: range("A2:D"),
      });
      return (data.values || []).map(([personId, kind, detail, at]) => ({ personId, kind, detail, at }));
    } catch (error) {
      if (isMissingTab(error)) return [];
      throw error;
    }
  });
}

async function appendRow(values) {
  const sheets = await sheetsClient(true);
  const spreadsheetId = getSpreadsheetId();
  const append = (row) =>
    sheets.spreadsheets.values.append({
      spreadsheetId,
      range: range("A:D"),
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [literalRow(row)] },
    });
  try {
    await append(values);
  } catch (error) {
    if (!isMissingTab(error)) throw error;
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: [{ addSheet: { properties: { title: SHEET_NAMES.CONSENTS } } }] },
    });
    await append(CONSENTS_HEADERS);
    await append(values);
  }
}

/** Throws when it cannot be written: a yes nobody recorded is not a yes. */
async function recordConsent({ personId, kind, detail = "" }) {
  const row = { personId, kind, detail: String(detail).slice(0, 120), at: new Date().toISOString() };
  if (isLocalMockMode()) {
    await fs.writeFile(MOCK_FILE, `${JSON.stringify([...(await readMock()), row], null, 2)}\n`);
    return row;
  }
  await appendRow([row.personId, row.kind, row.detail, row.at]);
  invalidateSheetReadCache("consents:");
  return row;
}

/** Epoch ms of the last "disconnect all agents", or 0 when there never was one. */
async function agentsDisconnectedAt(personId) {
  const rows = await readRows();
  return rows
    .filter((row) => row.personId === personId && row.kind === KINDS.AGENTS_DISCONNECTED)
    .reduce((latest, row) => Math.max(latest, new Date(row.at).getTime() || 0), 0);
}

module.exports = { KINDS, MOCK_FILE, recordConsent, agentsDisconnectedAt };
