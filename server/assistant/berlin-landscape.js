"use strict";

/**
 * The public Berlin landscape, for a signed-in member's assistant.
 * Same orgs as /berlin-landscape. Not the member directory.
 */

const { LANDSCAPE_ORGS } = require("../../src/data/berlinLandscape.cjs");

const VIEWS = {
  all: ["science", "safety", "frontier", "residency"],
  "science-safety": ["science", "safety"],
  science: ["science"],
  safety: ["safety"],
  frontier: ["frontier"],
  residency: ["residency"],
};

function landscapeOrgs({ view = "science-safety", query = "", origin = "" } = {}) {
  const key = VIEWS[view] ? view : "science-safety";
  const tags = VIEWS[key];
  const needle = String(query || "").trim().toLowerCase();
  const orgs = LANDSCAPE_ORGS.filter((org) => Array.isArray(org.tags) && org.tags.some((tag) => tags.includes(tag)))
    .filter((org) => {
      if (needle.length < 2) return true;
      const hay = `${org.name} ${org.blurb} ${org.address} ${(org.tags || []).join(" ")}`.toLowerCase();
      return hay.includes(needle);
    })
    .map((org) => ({
      name: org.name,
      blurb: org.blurb,
      tags: org.tags,
      address: org.address,
      website: org.website,
      lat: org.lat,
      lng: org.lng,
    }));

  const base = String(origin || "").replace(/\/$/, "");
  const path = key === "science-safety" ? "/berlin-landscape" : `/berlin-landscape?view=${key}`;
  return {
    view: key,
    count: orgs.length,
    map: `${base}${path}`,
    note: "Public organisations on the Berlin AI landscape. All includes science, safety, frontier tech, and residencies. This is not the member directory.",
    orgs,
  };
}

module.exports = { landscapeOrgs };
