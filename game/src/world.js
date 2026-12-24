// world.js — the authored archipelago: island shapes, terrain queries,
// landmark positions and the decorative scatter (trees, houses, stalls).
// The map is hand-placed, never random noise, so the full map in render-map.js
// can draw exactly the world the player walks in.

import { WORLD } from './config.js';

// Island coastlines as polygons (world units). West Isle holds the home
// village; East Isle holds the windmill, the mountain pass and the lighthouse
// cliff; Shrine Islet sits in the northern lake and is reached by boat.
export const ISLANDS = [
  {
    name: 'West Isle',
    points: [
      [120, 1500], [260, 900], [620, 520], [1150, 380], [1620, 520],
      [1820, 1000], [1800, 1700], [1830, 2500], [1700, 3150], [1150, 3420],
      [560, 3380], [220, 2900], [110, 2100],
    ],
  },
  {
    name: 'East Isle',
    points: [
      [2620, 900], [2900, 480], [3500, 300], [4250, 330], [4620, 700],
      [4680, 1400], [4560, 2300], [4620, 3050], [4100, 3400], [3200, 3380],
      [2720, 3000], [2580, 2100], [2560, 1400],
    ],
  },
  {
    name: 'Shrine Islet',
    points: [
      [2050, 420], [2380, 380], [2520, 620], [2380, 860], [2060, 840], [1960, 620],
    ],
  },
];

// The stone bridge crosses the strait at this height; it is walkable and
// cart-drivable over deep water.
export const BRIDGE = { x1: 1790, x2: 2590, y: 1780, halfWidth: 58 };

// The river on West Isle, crossed by a small wooden ford bridge.
export const RIVER = { x: 1180, y1: 700, y2: 2050, halfWidth: 46 };
export const FORD = { y: 1420, halfWidth: 52 };

// Terraced fields west of the village: alternating crop bands.
export const FIELDS = [
  { x: 300, y: 2350, w: 420, h: 90 },
  { x: 320, y: 2460, w: 420, h: 90 },
  { x: 340, y: 2570, w: 420, h: 90 },
  { x: 360, y: 2680, w: 420, h: 90 },
];

// Pine forest patches (centres + radius).
export const FORESTS = [
  { x: 1250, y: 850, r: 330 },
  { x: 900, y: 1150, r: 240 },
  { x: 3050, y: 2350, r: 360 },
  { x: 3450, y: 2650, r: 260 },
];

// The violet mountain massif on East Isle; its pass is the short, hard route.
export const MOUNTAIN = { x: 3750, y: 780, rx: 620, ry: 430 };

export const LANDMARKS = [
  { id: 'village', name: 'Home Village', x: 760, y: 2920, labelDy: 46 },
  { id: 'bridge', name: 'Stone Bridge', x: 2190, y: 1700 },
  { id: 'pier', name: 'West Pier', x: 1740, y: 2520 },
  { id: 'eastpier', name: 'East Pier', x: 2660, y: 2520 },
  { id: 'windmill', name: 'Windmill Hill', x: 3250, y: 1350 },
  { id: 'shrine-summit', name: 'Mountain Shrine', x: 3830, y: 620 },
  { id: 'lighthouse', name: 'Lighthouse', x: 4300, y: 1720 },
  { id: 'stable', name: 'Village Stable', x: 1010, y: 2830, labelDy: -42 },
  { id: 'depot', name: 'Far Depot', x: 2900, y: 1900 },
];

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

function pointInPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

// Lighthouse Bay: a water inlet carved into East Isle, crossed by boat
// on the final approach to the lighthouse landing.
export const LIGHTHOUSE_BAY = { x: 3780, y: 1860, rx: 430, ry: 230 };

export function inBay(x, y) {
  const dx = (x - LIGHTHOUSE_BAY.x) / LIGHTHOUSE_BAY.rx;
  const dy = (y - LIGHTHOUSE_BAY.y) / LIGHTHOUSE_BAY.ry;
  return dx * dx + dy * dy <= 1;
}

export function onLand(x, y) {
  if (inBay(x, y)) return false;
  return ISLANDS.some((isle) => pointInPolygon(x, y, isle.points));
}

// Distance from a point to the coastline, approximated by sampling: land
// points close to water are sand.
function nearCoast(x, y) {
  const d = 95;
  return (
    !onLand(x - d, y) || !onLand(x + d, y) || !onLand(x, y - d) || !onLand(x, y + d)
  );
}

export function onBridge(x, y) {
  return x >= BRIDGE.x1 && x <= BRIDGE.x2 && Math.abs(y - BRIDGE.y) <= BRIDGE.halfWidth;
}

export function onFord(x, y) {
  return Math.abs(x - RIVER.x) <= 90 && Math.abs(y - FORD.y) <= FORD.halfWidth;
}

export function inRiver(x, y) {
  return (
    Math.abs(x - RIVER.x) <= RIVER.halfWidth && y >= RIVER.y1 && y <= RIVER.y2 && !onFord(x, y)
  );
}

export function inMountain(x, y) {
  const dx = (x - MOUNTAIN.x) / MOUNTAIN.rx;
  const dy = (y - MOUNTAIN.y) / MOUNTAIN.ry;
  return dx * dx + dy * dy <= 1;
}

// Road polylines live in routes.js; world.js asks routes for road distance
// through this injected hook to avoid a circular import.
let roadDistanceHook = () => Infinity;
export function setRoadDistanceHook(fn) {
  roadDistanceHook = fn;
}

// Terrain at a world point. Order matters: bridge and ford override water,
// roads override everything on land, then authored features, then coast.
export function terrainAt(x, y) {
  if (onBridge(x, y)) return 'bridge';
  if (onFord(x, y)) return 'bridge';
  if (!onLand(x, y)) {
    // Shallow water near a coast is drawn lighter but still blocks walking.
    const d = 70;
    const shallow =
      onLand(x - d, y) || onLand(x + d, y) || onLand(x, y - d) || onLand(x, y + d);
    return shallow ? 'shallow' : 'water';
  }
  if (inRiver(x, y)) return 'shallow';
  if (roadDistanceHook(x, y) <= 42) return 'road';
  if (inMountain(x, y)) return 'mountain';
  for (const f of FIELDS) {
    if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h) return 'field';
  }
  for (const f of FORESTS) {
    const dx = x - f.x;
    const dy = y - f.y;
    if (dx * dx + dy * dy <= f.r * f.r) return 'forest';
  }
  if (nearCoast(x, y)) return 'sand';
  return 'grass';
}

export function walkableOnFoot(x, y) {
  const t = terrainAt(x, y);
  return t !== 'water' && t !== 'shallow';
}

// Decorative scatter, generated once with a fixed seed so every render —
// gameplay or screenshot — shows the same world.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TREES = [];
export const ROCKS = [];
{
  const rand = mulberry32(20261224);
  for (let i = 0; i < 900 && TREES.length < 260; i++) {
    const x = rand() * WORLD.width;
    const y = rand() * WORLD.height;
    const t = terrainAt(x, y);
    if (t === 'forest' || (t === 'grass' && rand() < 0.25)) {
      TREES.push({ x, y, s: 0.8 + rand() * 0.5 });
    }
  }
  for (let i = 0; i < 300 && ROCKS.length < 60; i++) {
    const x = rand() * WORLD.width;
    const y = rand() * WORLD.height;
    if (terrainAt(x, y) === 'mountain') ROCKS.push({ x, y, s: 0.7 + rand() * 0.8 });
  }
}

// Village houses: fixed authored positions around the market square.
export const HOUSES = [
  { x: 640, y: 2820, w: 110, h: 84 },
  { x: 800, y: 2790, w: 96, h: 76 },
  { x: 920, y: 2900, w: 104, h: 80 },
  { x: 600, y: 2980, w: 92, h: 72 },
  { x: 880, y: 3030, w: 98, h: 74 },
  { x: 720, y: 3060, w: 86, h: 68 },
];

export const MARKET_STALLS = [
  { x: 700, y: 2905, color: '#d42a1e' },
  { x: 790, y: 2935, color: '#2e7fc2' },
  { x: 855, y: 2895, color: '#e39a1b' },
];
