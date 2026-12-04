# Berlin landscape (`/berlin-landscape`)

An interactive map of Berlin's AI-for-science, AI-safety and AI & frontier-tech
orgs. It is unlisted: the only entry point is the **Berlin landscape** button on
the Berlin programming page (`/berlin`). The page is public (no sign-in), so the
link can be shared with partners.

## Views (toggles)

| Toggle | Shows orgs tagged |
|---|---|
| All | `science`, `safety`, `frontier`, or `residency` — every org on the map |
| Science & Safety (default) | `science` or `safety` |
| AI for Science | `science` |
| AI Safety | `safety` |
| AI & Frontier Tech | `frontier` |
| Residency | `residency` — places to work from, or to stay |

Each view has its own URL: `/berlin-landscape?view=all`, `?view=science`, `?view=safety`, `?view=frontier`, `?view=residency`. The default omits the query.

The page uses the Atlas header, footer, and bug-report button, with a link back to Berlin programming. The map cannot pan or zoom out past Berlin and Potsdam. Neighbourhoods with a real cluster get a coloured pin (Mitte, Charlottenburg, Kreuzberg, Treptow, Wedding, Dahlem, Adlershof, Potsdam). Org logos keep a thin ring in the science, safety, or frontier colour.

## Updating

Everything lives in two places:

1. **`src/data/berlinLandscape.cjs`**: one entry per org (`id`, `name`, `blurb`,
   `tags`, `address`, `lat`, `lng`, `website`, optional `outskirts`). The map
   imports it through `src/data/berlinLandscape.ts`, and the assistant connector
   reads the same file. `LANDSCAPE_AREAS` holds the neighbourhood labels.
2. **`src/assets/berlin-landscape/logos/<id>.webp`**: a round 200×200 logo
   (white or brand-coloured circle, transparent outside). Logos are bundled by
   Vite, so a renamed or missing file just falls back to a text badge.

`outskirts: true` keeps a place on the map (Dahlem, Potsdam, Adlershof)
without pulling the first view out of the city centre. The "Show N outside the
centre" button zooms out to include them, and still stops at the Berlin–Potsdam
frame. Leipzig is in the catalog for the assistant and is not drawn.

## How the pins work

- Same OpenStreetMap tiles as the main Atlas map.
- Orgs at the same address (e.g. CIC Berlin, Lohmühlenstraße 65) are fanned out
  in screen space after every zoom, with a thin leader line to the real address.
- The Foresight Berlin Node pin carries a soft halo and three beads on a slow
  turn, so it can be found in that cluster. The logo itself does not spin.
- Google AI Center Berlin (Tucholskystraße 2) and the two Tesla Berlin centers
  are pinned from their own published addresses. OpenAI and Anthropic have
  announced German offices in Munich, not a Berlin street address, so they are
  not on the map. Gigafactory Berlin-Brandenburg is in Grünheide, outside this frame.
- Desktop: hover a pin for its card (blurb + link), click to keep it open.
  Touch: tap to open, tap the map to close.

## Static images

`public/berlin-landscape/*.jpg` are the print versions (landscape banner and
portrait) linked from the "map image" download in the headline card.
