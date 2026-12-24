#!/usr/bin/env node
/**
 * The logged-out atlas may publish only aggregate counts.
 * City, country, rounded coordinates, role totals, and focus totals are allowed.
 * Names, emails, profile ids, and a roster dump are not.
 */

"use strict";

const fs = require("fs");
const path = require("path");

const PREVIEW_PATH = path.resolve(__dirname, "../public/data/atlas-preview.json");
const FORBIDDEN_PUBLIC = [
  path.resolve(__dirname, "../public/data/database.json"),
  path.resolve(__dirname, "../dist/data/database.json"),
];

const PROGRAM_PIN_KEYS = new Set(["city", "country", "lat", "lng", "total", "alumni", "byRole"]);
const COMMUNITY_PIN_KEYS = new Set(["city", "country", "lat", "lng", "total", "byFocus"]);
const FORBIDDEN_TEXT = /fullName|passwordHash|"email"|contactUrl|profileUrl/i;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function assertPin(pin, allowed, label) {
  if (!pin || typeof pin !== "object" || Array.isArray(pin)) {
    fail(`${label} is not an aggregate pin.`);
  }
  for (const key of Object.keys(pin)) {
    if (!allowed.has(key)) fail(`${label} includes "${key}", which is not an aggregate field.`);
  }
  if (typeof pin.city !== "string" || typeof pin.total !== "number") {
    fail(`${label} is missing a city or a count.`);
  }
}

function main() {
  for (const file of FORBIDDEN_PUBLIC) {
    if (fs.existsSync(file)) fail(`${path.relative(process.cwd(), file)} must not be published.`);
  }
  if (!fs.existsSync(PREVIEW_PATH)) fail("public/data/atlas-preview.json is missing.");

  const raw = fs.readFileSync(PREVIEW_PATH, "utf8");
  if (FORBIDDEN_TEXT.test(raw)) fail("atlas-preview.json contains a personal field.");

  const preview = JSON.parse(raw);
  const top = new Set(["generatedAt", "personCount", "pinCount", "pins", "community"]);
  for (const key of Object.keys(preview)) {
    if (!top.has(key)) fail(`atlas-preview.json includes "${key}".`);
  }
  if (!Array.isArray(preview.pins)) fail("atlas-preview.json is missing program pins.");
  preview.pins.forEach((pin, index) => assertPin(pin, PROGRAM_PIN_KEYS, `program pin ${index}`));

  const communityPins = preview.community?.pins;
  if (communityPins != null) {
    if (!Array.isArray(communityPins)) fail("community pins must be a list.");
    communityPins.forEach((pin, index) => assertPin(pin, COMMUNITY_PIN_KEYS, `community pin ${index}`));
  }

  console.log(
    `Preview check passed: ${preview.pins.length} program pins, ${(communityPins || []).length} community pins.`,
  );
}

main();
