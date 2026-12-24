// quests.js — the lantern courier's task: relight three beacons before dusk,
// the three hidden ember shrines, and the villagers who name the routes.
// This module owns quest state only; drawing lives in the render modules.

export const BEACONS = [
  {
    id: 'village',
    name: 'Village Hill Beacon',
    x: 560, y: 2620,
    hint: 'The tutorial flame, lit with the elder watching.',
  },
  {
    id: 'windmill',
    name: 'Windmill Beacon',
    x: 3250, y: 1180,
    hint: 'On Windmill Hill, east across the strait.',
  },
  {
    id: 'lighthouse',
    name: 'Lighthouse Beacon',
    x: 4300, y: 1660,
    hint: 'The great light on the cliff. Relight it last.',
  },
];

export const SHRINES = [
  { id: 'forest', name: 'Forest Ember Shrine', x: 1240, y: 820, lore: 'Travellers left embers here when the pines were young.' },
  { id: 'summit', name: 'Summit Ember Shrine', x: 3830, y: 590, lore: 'The pass-keepers lit this shrine before every crossing.' },
  { id: 'islet', name: 'Islet Ember Shrine', x: 2240, y: 610, lore: 'Only boaters ever find this one. The lake keeps it lit.' },
];

export const NPCS = [
  {
    id: 'elder',
    name: 'Elder Sana',
    x: 800, y: 2870,
    color: '#7a4fd0',
    lines: [
      'The three beacons went out in the night, courier.',
      'Carry the ember. The Bridge Road is safe: lanes, the stone bridge, then the lighthouse lane.',
      'Light the Village Hill beacon first — it is just west of the fields.',
    ],
  },
  {
    id: 'fisher',
    name: 'Fisher Toma',
    x: 1700, y: 2470,
    color: '#2e7fc2',
    lines: [
      'Walking around is for people with all day.',
      'My rowboat is at the pier. Row the strait — it is the fastest way east.',
      'Mind the islet shrine on the north lake, if your eyes are sharp.',
    ],
  },
  {
    id: 'miller',
    name: 'Miller Aya',
    x: 3180, y: 1300,
    color: '#c4502e',
    lines: [
      'You came for the Windmill beacon? Mind the wheel, light the flame.',
      'In a hurry? The Mountain Pass leaves from my hill — switchbacks, shrine at the top.',
      'It is the shortest way to the lighthouse, and the hardest on your legs.',
    ],
  },
];

export function createQuestState() {
  return {
    beaconsLit: { village: false, windmill: false, lighthouse: false },
    shrinesFound: { forest: false, summit: false, islet: false },
    started: false,
    complete: false,
    completion: null, // { secondsLeft, routeId, shrines }
    failed: false,
    activeRouteId: 'bridge',
    channel: null, // { beaconId, progress }
    toast: null, // { text, until }
    dialogue: null, // { npcId, lineIndex }
  };
}

export function litCount(state) {
  return BEACONS.filter((b) => state.beaconsLit[b.id]).length;
}

export function shrinesCount(state) {
  return SHRINES.filter((s) => state.shrinesFound[s.id]).length;
}

export function nearestBeacon(state, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const b of BEACONS) {
    if (state.beaconsLit[b.id]) continue;
    const d = Math.hypot(x - b.x, y - b.y);
    if (d < bestDist) {
      best = b;
      bestDist = d;
    }
  }
  return best;
}

export function nearestNpc(x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const n of NPCS) {
    const d = Math.hypot(x - n.x, y - n.y);
    if (d < bestDist) {
      best = n;
      bestDist = d;
    }
  }
  return best;
}

export function checkShrines(state, x, y, now) {
  for (const s of SHRINES) {
    if (!state.shrinesFound[s.id] && Math.hypot(x - s.x, y - s.y) < 95) {
      state.shrinesFound[s.id] = true;
      state.toast = { text: `SHRINE FOUND — ${s.name}`, until: now + 3.2 };
      return s;
    }
  }
  return null;
}
