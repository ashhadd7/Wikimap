# Wikimap

An explorable map of connected people, organisations, events and evidence. First issue: **Volkswagen Dieselgate**.

Live: https://ashhadd7.github.io/Wikimap/

## Using it
Drag to rotate, scroll to zoom. Click a star to reveal its connections; open a claim in the panel to see its source. The Research panel holds the overview, timeline and filters. Choosing a timeline step lights up who was involved and explains it in plain language (text in `story.mjs`). "Labels" shows every relationship name.

## How the data flows
| Stage | File |
|---|---|
| Sources | `pipeline/issues/dieselgate/sources.mjs` |
| Extraction (entered by hand) | `entities.mjs`, `claims.mjs` in the same folder |
| Link and passage check | `pipeline/check-links.mjs` |
| Validation | `pipeline/validate.mjs` |
| Storage | `pipeline/build.mjs` writes `src/data/dataset.js` |
| Display | `src/` |

With Node 18 or later: `npm run build`, `npm test`, `npm run check-links`. `node pipeline/wikidata.mjs` suggests Wikidata matches for review.

To add an issue, copy the `dieselgate` folder and run `node pipeline/build.mjs <name>`.
