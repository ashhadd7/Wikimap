/**
 * Static Constellation Layout for the Raptors 2018–19 Knowledge Graph
 *
 * Uses carefully balanced static coordinates rather than a continuously
 * running physics simulation. The Raptors organization forms a cohesive
 * inner constellation, while external entities (NBA, San Antonio Spurs,
 * Golden State Warriors) sit noticeably farther out so the distinction
 * between the franchise ecosystem and the wider league is immediately clear.
 */

export const NODE_POSITIONS = {
  // Inner Raptors cluster — Central hubs
  'toronto-raptors': { x: 0, y: 0 },
  'raptors-2019-championship': { x: 320, y: 5 },

  // Inner Raptors cluster — Corporate, ownership & venue (North)
  mlse: { x: -235, y: -230 },
  'rogers-communications': { x: -535, y: -280 },
  'bell-canada': { x: -515, y: -55 },
  'scotiabank-arena': { x: 75, y: -240 },
  scotiabank: { x: 75, y: -420 },

  // Inner Raptors cluster — Front office (West)
  'masai-ujiri': { x: -320, y: 130 },

  // Inner Raptors cluster — Coaching, Finals MVP & championship core (South)
  'nick-nurse': { x: -85, y: 215 },
  'kawhi-leonard': { x: -250, y: 365 },
  'nba-finals-mvp-2019': { x: -20, y: 475 },
  'kyle-lowry': { x: 160, y: 220 },
  'pascal-siakam': { x: 385, y: 215 },
  'fred-vanvleet': { x: 605, y: 235 },
  'marc-gasol': { x: 240, y: 390 },
  'serge-ibaka': { x: 475, y: 380 },

  // Wider NBA ecosystem — Placed far outside the central Raptors cluster
  // (NBA sits in the upper-right sky, well away from the geometric center of teams)
  nba: { x: 890, y: -495 },
  'golden-state-warriors': { x: 1095, y: 25 },
  'san-antonio-spurs': { x: -1045, y: 325 },
};

/**
 * Curvature overrides (perpendicular offset in world px) so long external
 * connections and nearby edges sweep cleanly around intermediate tiles.
 */
export const EDGE_CURVES = {
  'spurs-nba': -760, // High orbital league arc soaring clear of the inner cluster
  'raptors-nba': -24,
  'championship-nba': 34,
  'gsw-nba': 55,
  'rogers-raptors-media': 42,
  'bell-raptors-media': 24,
  'kawhi-spurs': -28,
  'kawhi-raptors': -90,
  'kawhi-championship': -86,
  'raptors-mlse': -20,
  'arena-mlse': -28,
  'championship-arena': 22,
  'masai-spurs': -24,
  'nurse-championship': -34,
  'mvp-championship': 58,
  'championship-gsw': -12,
};

/**
 * Computes the world-space bounding box enclosing all nodes plus generous
 * padding for tile dimensions so `fitBounds` frames the whole map cleanly.
 */
export function getGraphBounds() {
  const coords = Object.values(NODE_POSITIONS);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const { x, y } of coords) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  return {
    minX: minX - 135,
    maxX: maxX + 135,
    minY: minY - 90,
    maxY: maxY + 80,
  };
}
