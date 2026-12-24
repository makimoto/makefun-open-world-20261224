// config.js — single source of truth for world size, pacing and speeds.
// Every other module reads its numbers from here so the world stays tunable
// in exactly one place.

export const WORLD = {
  width: 4800,
  height: 3600,
};

export const VIEW = {
  width: 1280,
  height: 720,
};

// One full day, dawn to dusk, in seconds of real time.
export const DAY_LENGTH_SECONDS = 540;

// Terrain movement multipliers (foot). Roads are fast, forest and mountain
// are slow, sand is a little slow, the bridge is road-fast.
export const TERRAIN_SPEED = {
  road: 1.25,
  bridge: 1.25,
  grass: 1.0,
  field: 0.95,
  sand: 0.85,
  forest: 0.7,
  mountain: 0.55,
  shallow: 0.0, // water blocks walking
  water: 0.0,
};

export const SPEEDS = {
  walk: 235, // world units per second on grass
  sprint: 360,
  boat: 330,
  cart: 430,
};

export const STAMINA = {
  max: 100,
  sprintDrainPerSecond: 16,
  climbDrainPerSecond: 10,
  regenPerSecond: 13,
};

// How long the player must hold the interact channel at a beacon.
export const BEACON_CHANNEL_SECONDS = 1.4;

export const PALETTE = {
  water: '#14607e',
  waterDeep: '#0d4a66',
  shallow: '#3d97a8',
  sand: '#e8c87a',
  grass: '#58a34c',
  grassDark: '#3f8439',
  field: '#8fbf4d',
  fieldAlt: '#d9a441',
  forest: '#2e6b34',
  mountain: '#8d7fb8',
  mountainRock: '#6f619e',
  road: '#d9b06c',
  roadEdge: '#b78f4e',
  bridge: '#9a938a',
  roof: '#c4502e',
  roofDark: '#a03e22',
  wall: '#f2e3c2',
  lighthouseWhite: '#ffffff',
  lighthouseRed: '#d42a1e',
  ember: '#ffb02e',
};
