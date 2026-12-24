// routes.js — the three real routes across the isles, as waypoint polylines.
// Each route is genuinely different to play: the Bridge Road is safe and
// long, the Strait Crossing is fast but needs the rowboat from the pier, and
// the Mountain Pass is shortest but climbs switchbacks that drain stamina.
// The full map draws these lines; the minimap draws the active one dotted.

import { setRoadDistanceHook } from './world.js';

// Roads that exist in the world for walking and for the horse-cart: the
// bridge road is the cart's whole network, plus village and lighthouse lanes.
export const ROAD_SEGMENTS = [
  // West village lanes
  [[420, 2920], [760, 2920], [1080, 2920], [1420, 2620], [1660, 2540]],
  [[760, 2920], [900, 2500], [1050, 2050], [1130, 1480], [1180, 1420]],
  // Village up to the bridge's west end
  [[1130, 1480], [1500, 1620], [1820, 1780]],
  // The stone bridge itself
  [[1820, 1780], [2190, 1780], [2560, 1780]],
  // East side: bridge to depot, windmill and the lighthouse lane
  [[2560, 1780], [2900, 1900], [3050, 1620], [3250, 1330]],
  [[2900, 1900], [3400, 1850], [3850, 1500], [4100, 1050], [4240, 1400], [4280, 1640]],
  // East pier lane
  [[2660, 2520], [2900, 2200], [2900, 1900]],
  // Mountain pass switchbacks (foot only in spirit — drawn as road so the
  // map reads; the cart refuses it in vehicles.js)
  [[3250, 1330], [3450, 1080], [3300, 880], [3620, 760], [3830, 660], [3980, 1000], [4240, 1400]],
];

export const ROUTES = [
  {
    id: 'bridge',
    name: 'Bridge Road',
    color: '#ffd23e',
    description: 'Safe and long: village lanes, the stone bridge, the lighthouse lane.',
    waypoints: [
      [760, 2920], [1080, 2920], [1130, 1480], [1500, 1620], [1820, 1780],
      [2190, 1780], [2560, 1780], [2900, 1900], [3400, 1850], [3850, 1500],
      [4100, 1050], [4240, 1400], [4300, 1780],
    ],
  },
  {
    id: 'strait',
    name: 'Strait Crossing',
    color: '#3ec6ff',
    description: 'Fast: row from the West Pier to the East Pier, then climb to the light.',
    waypoints: [
      [760, 2920], [1420, 2620], [1740, 2520], [2200, 2460], [2660, 2520],
      [2900, 2200], [2900, 1900], [3400, 1850], [3850, 1500], [4100, 1050], [4240, 1400], [4300, 1780],
    ],
  },
  {
    id: 'mountain',
    name: 'Mountain Pass',
    color: '#ff7ad9',
    description: 'Shortest, hardest: over the bridge, up the switchbacks past the summit shrine.',
    waypoints: [
      [760, 2920], [1080, 2920], [1130, 1480], [1500, 1620], [1820, 1780],
      [2190, 1780], [2560, 1780], [2900, 1900], [3050, 1620], [3250, 1330],
      [3450, 1080], [3300, 880], [3620, 760], [3830, 660], [3980, 1000], [4240, 1400], [4300, 1780],
    ],
  },
];

export function routeById(id) {
  return ROUTES.find((r) => r.id === id) || ROUTES[0];
}

function distanceToSegment(px, py, [x1, y1], [x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function roadDistance(x, y) {
  let best = Infinity;
  for (const line of ROAD_SEGMENTS) {
    for (let i = 0; i + 1 < line.length; i++) {
      best = Math.min(best, distanceToSegment(x, y, line[i], line[i + 1]));
    }
  }
  return best;
}

// The cart may only travel where a road is (checked in vehicles.js).
export function onRoad(x, y) {
  return roadDistance(x, y) <= 46;
}

// Register the road query with world.js so terrainAt can report 'road'.
setRoadDistanceHook(roadDistance);

// Length of a waypoint polyline, used by the route-timing playtest numbers.
export function polylineLength(points) {
  let total = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    total += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  }
  return total;
}
