/**
 * Berlin landscape — the orgs shown on /berlin-landscape.
 *
 * The entries live in berlinLandscape.cjs so the map and the assistant
 * connector read one list.
 *
 * HOW TO UPDATE
 * 1. Add or edit an entry in berlinLandscape.cjs (copy an existing one).
 * 2. Drop a round 200×200 logo at src/assets/berlin-landscape/logos/<id>.webp
 *    (white or brand-coloured circle, transparent outside). No logo? Leave it
 *    out and the pin falls back to initials until you add one.
 * 3. tags decide which toggle shows the org:
 *      "science"  → AI for Science
 *      "safety"   → AI Safety
 *      "frontier"  → AI & Frontier Tech
 *      "residency" → places to work from, or to stay
 *    "Science & Safety" shows science or safety. "All" shows every tag.
 * 4. outskirts: true for places outside the city centre (Dahlem, Potsdam,
 *    Adlershof). They stay on the map but don't set the first view.
 *    The map frame is Berlin and Potsdam, so Leipzig is not drawn.
 * Coordinates: copy from openstreetmap.org (right-click → "Show address").
 */

import catalog from "./berlinLandscape.cjs";

export type LandscapeTag = "science" | "safety" | "frontier" | "residency";

export interface LandscapeOrg {
  id: string;
  name: string;
  blurb: string;
  tags: LandscapeTag[];
  address: string;
  lat: number;
  lng: number;
  website: string;
  outskirts?: boolean;
}

export interface LandscapeArea {
  name: string;
  lat: number;
  lng: number;
  /** A map pin. Left off where a neighbourhood has only a place or two. */
  pin?: boolean;
  /** Hidden until "outside the centre" — Dahlem, Adlershof, Potsdam. */
  outskirts?: boolean;
  /** Pastel used by the pin. See .bl-area-pin in berlinLandscape.css. */
  tone?: string;
}

/** Neighbourhood labels drawn on the map. */
export const LANDSCAPE_AREAS = catalog.LANDSCAPE_AREAS as LandscapeArea[];

export const LANDSCAPE_ORGS = catalog.LANDSCAPE_ORGS as LandscapeOrg[];
