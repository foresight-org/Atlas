"use strict";

/**
 * Who this member might want to talk to, and what would help others find them.
 *
 * Everything works from the people already on the member's own layer, so an
 * assistant can never learn of someone the member could not open on the map.
 * Reasons are counted from what both people wrote. Nothing is inferred.
 */

const { publicCard } = require("./directory");

/** Words that match everyone and so say nothing about anyone. */
const COMMON = new Set(
  ("about also and any are because been being both build building but can come community could does doing for from " +
    "foresight get has have help here how into its just like looking make more most new not now off one other our out " +
    "over people project projects research some someone such than that the their them then there these they this those " +
    "through towards und use using very want was way well were what when where which who will with work working would " +
    "you your").split(" "),
);

const MAX_REASON_WORDS = 5;

function wordsIn(...values) {
  const words = values.flat().join(" ").normalize("NFKD").toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [];
  return new Set(words.filter((word) => !COMMON.has(word)).map(stem));
}

/** Enough to let "sensors" meet "sensor". Deliberately no cleverer than that. */
function stem(word) {
  return word.length > 4 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
}

/** Only what the member can already read. Hidden contact details never match. */
function readableText(person) {
  return [
    person.fullName,
    person.affiliationOrInstitution,
    person.shortProjectTagline,
    person.expandedProjectDescription,
    person.currentlyLookingFor,
    person.currentCity,
    person.currentCountry,
    ...(person.focusTags || []),
  ].map((value) => String(value || ""));
}

function workText(person) {
  return [person.shortProjectTagline, person.expandedProjectDescription, ...(person.focusTags || [])]
    .map((value) => String(value || ""));
}

function overlap(left, right) {
  return [...left].filter((word) => right.has(word)).slice(0, MAX_REASON_WORDS);
}

function samePlace(left, right) {
  const key = (value) => String(value || "").trim().toLowerCase();
  return Boolean(key(left)) && key(left) === key(right);
}

/** Why these two might talk, strongest first, or null when nothing is shared. */
function compare(me, them, goal) {
  const reasons = [];
  let score = 0;
  const add = (points, reason) => {
    score += points;
    reasons.push(reason);
  };

  const asked = overlap(wordsIn(goal), wordsIn(readableText(them)));
  if (asked.length > 0) add(4 * asked.length, `Their profile mentions what was asked for: ${asked.join(", ")}`);
  if (goal && asked.length === 0) return null;

  const wanted = overlap(wordsIn(me.currentlyLookingFor || ""), wordsIn(workText(them)));
  if (wanted.length > 0) add(3 * wanted.length, `Their work touches what the member is looking for: ${wanted.join(", ")}`);
  const offered = overlap(wordsIn(them.currentlyLookingFor || ""), wordsIn(workText(me)));
  if (offered.length > 0) add(3 * offered.length, `They are looking for something near the member's work: ${offered.join(", ")}`);

  const focus = (me.focusTags || []).filter((tag) => (them.focusTags || []).includes(tag));
  if (focus.length > 0) add(2 * focus.length, `Shared focus: ${focus.join(", ")}`);

  if (reasons.length === 0) return null;
  if (samePlace(me.currentCity, them.currentCity)) add(2, `Both in ${me.currentCity}`);
  else if (samePlace(me.currentCountry, them.currentCountry)) add(1, `Both in ${me.currentCountry}`);
  return { score, reasons };
}

function byName(left, right) {
  return String(left.fullName).localeCompare(String(right.fullName));
}

function suggestPeople(me, people, { goal = "", limit }) {
  return people
    .filter((person) => person.id !== me.id)
    .map((person) => ({ person, match: compare(me, person, String(goal).slice(0, 300)) }))
    .filter(({ match }) => match)
    .map((entry) => {
      const card = publicCard(entry.person);
      if (!card.bookingUrl) return { ...entry, card };
      entry.match.reasons.push("They published a booking link");
      return { ...entry, card, match: { ...entry.match, score: entry.match.score + 1 } };
    })
    .sort((a, b) => b.match.score - a.match.score || byName(a.person, b.person))
    .slice(0, limit)
    .map(({ card, match }) => ({ why: match.reasons, ...card }));
}

/** Every word asked for has to appear, so a longer query narrows the answer. */
function searchPeople(people, { query, limit }) {
  const wanted = [...wordsIn(String(query).slice(0, 120))];
  if (wanted.length === 0) return null;
  const found = people.filter((person) => {
    const words = [...wordsIn(readableText(person))];
    return wanted.every((want) => words.some((word) => word.startsWith(want)));
  });
  return { total: found.length, people: found.sort(byName).slice(0, limit).map(publicCard) };
}

const HELPFUL_FIELDS = [
  ["focus", (person) => (person.focusTags || []).length > 0, "Shared focus is how most people are found."],
  ["lookingFor", (person) => person.currentlyLookingFor, "One sentence others can answer."],
  ["tagline", (person) => person.shortProjectTagline, "One line on what they work on."],
  ["about", (person) => person.expandedProjectDescription, "A few sentences that search can match."],
  ["city", (person) => person.currentCity, "Puts them on the map near other people."],
  ["bookingUrl", (person) => person.availabilityUrl, "Lets people book a time without asking for an email."],
];

/** Empty fields on the member's own card, named as update_my_profile names them. */
function profileGaps(person) {
  return HELPFUL_FIELDS.filter(([, filled]) => !filled(person)).map(([field, , why]) => ({ field, why }));
}

module.exports = { suggestPeople, searchPeople, profileGaps };
