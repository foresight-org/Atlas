"use strict";

/**
 * A Matchmaking profile, reduced to what a community card shows.
 *
 * The email is kept on the row as the account key and is never displayed.
 *
 * Nobody is shown because they were brought in. A row starts private, and
 * `shown` is true only when the person asked to open the Atlas after reading
 * what others would see. `hidden` is Matchmaking's own setting, and it wins.
 */

const crypto = require("crypto");
const { normalizeEmail } = require("./account-emails");
const { normalizeFocusTags } = require("./focus-areas");

/** Card field to roster column, with the longest text each one keeps. */
const TEXT_FIELDS = {
  affiliation: { column: "affiliationOrInstitution", max: 160 },
  country: { column: "currentCountry", max: 80 },
  tagline: { column: "shortProjectTagline", max: 240 },
  about: { column: "expandedProjectDescription", max: 600 },
  lookingFor: { column: "currentlyLookingFor", max: 220 },
  profileUrl: { column: "profileUrl", max: 220 },
};

function text(value, max) {
  return String(value ?? "")
    .replace(/\u0000/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trimEnd();
}

/** @returns the cleaned card, or null when there is no name or usable email. */
function cleanCard(input) {
  const email = normalizeEmail(input?.email);
  const fullName = text(input?.fullName, 120);
  if (!fullName || email.length > 120 || !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(email)) return null;

  const card = {
    email,
    fullName,
    hidden: input?.hidden === true,
    shown: false,
    focusTags: normalizeFocusTags(Array.isArray(input?.focus) ? [...new Set(input.focus)] : []),
  };
  for (const [key, { column, max }] of Object.entries(TEXT_FIELDS)) card[column] = text(input?.[key], max);
  if (!/^https?:\/\/\S+$/i.test(card.profileUrl)) card.profileUrl = "";
  return card;
}

const COLUMNS = Object.values(TEXT_FIELDS).map(({ column }) => column);

/** They already use the Atlas. Their words win, and only gaps are filled. */
function fillBlanks(person, card) {
  const next = { ...person };
  let changed = false;
  for (const column of COLUMNS) {
    if (!card[column] || String(person[column] || "").trim()) continue;
    // A country beside someone else's idea of a city would be a wrong address.
    if (column === "currentCountry" && person.currentCity) continue;
    next[column] = card[column];
    changed = true;
  }
  if (card.focusTags.length > 0 && !(person.focusTags || []).length) {
    next.focusTags = card.focusTags;
    changed = true;
  }
  return changed ? next : null;
}

/** Nobody has opened this row, so the newer Matchmaking profile describes them. */
function refreshUnclaimed(person, card) {
  const isPrivate = card.hidden || (person.isPrivate === true && !card.shown);
  const next = { ...person, fullName: card.fullName, isPrivate };
  for (const column of COLUMNS) if (card[column]) next[column] = card[column];
  if (card.focusTags.length > 0) next.focusTags = card.focusTags;
  const watched = ["fullName", "isPrivate", "focusTags", ...COLUMNS];
  const same = watched.every(
    (column) => JSON.stringify(next[column] || "") === JSON.stringify(person[column] || ""),
  );
  return same ? null : next;
}

/** The same id the guest invites use, so either route lands on one row. */
function communityId(email) {
  return `realdata-community-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 16)}`;
}

function newCommunityRecord(card) {
  const now = new Date().toISOString();
  const { email, fullName, shown, focusTags } = card;
  return {
    person: {
      id: communityId(email),
      fullName,
      roleType: "Community",
      roleTypes: ["Community"],
      fellowshipCohortYear: 0,
      fellowshipEndYear: null,
      focusTags,
      currentCity: "",
      currentCoordinates: { lat: 0, lng: 0 },
      primaryNode: "Global",
      profileImageUrl: null,
      contactUrlOrHandle: null,
      calendarEmail: null,
      availabilityUrl: null,
      isAlumni: false,
      isPrivate: !shown,
      visibleToCommunity: false,
      email,
      otherEmails: "",
      ...Object.fromEntries(COLUMNS.map((column) => [column, card[column]])),
    },
    auth: {
      passwordHash: "",
      mustChangePassword: false,
      claimedAt: "",
      lastProfileUpdatedAt: now,
      lastPasswordChangedAt: "",
    },
  };
}

module.exports = { cleanCard, fillBlanks, refreshUnclaimed, newCommunityRecord };
