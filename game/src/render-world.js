// render-world.js — draws the living world into the camera view: terrain,
// roads, the stone bridge, fields and forests, every landmark with its name,
// the villagers, the vehicles, the beacons and the courier with his lantern.
// Everything is drawn from world.js data, so what the player sees is exactly
// what the full map shows.

import { PALETTE, VIEW, WORLD } from './config.js';
import {
  BRIDGE, FIELDS, HOUSES, MARKET_STALLS, ROCKS, TREES, terrainAt,
} from './world.js';
import { BEACONS, NPCS, SHRINES } from './quests.js';

const CELL = 25;

export function createCamera() {
  return { x: 0, y: 0 };
}

// The camera frames the distance: it leads the courier toward his travel
// direction so landmarks ahead stay in view.
export function updateCamera(camera, courier) {
  const lookX = courier.vx * 0.55;
  const lookY = courier.vy * 0.55;
  const tx = courier.x + lookX - VIEW.width / 2;
  const ty = courier.y + lookY - VIEW.height / 2;
  camera.x += (tx - camera.x) * 0.08;
  camera.y += (ty - camera.y) * 0.08;
  camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, camera.x));
  camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, camera.y));
}

export function snapCamera(camera, courier) {
  camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, courier.x - VIEW.width / 2));
  camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, courier.y - VIEW.height / 2));
}

const TERRAIN_COLORS = {
  water: PALETTE.waterDeep,
  shallow: PALETTE.shallow,
  sand: PALETTE.sand,
  grass: PALETTE.grass,
  field: PALETTE.field,
  forest: PALETTE.grassDark,
  mountain: PALETTE.mountain,
  road: PALETTE.road,
  bridge: PALETTE.bridge,
};

export function drawWorld(ctx, camera, state, game) {
  const x0 = Math.floor(camera.x / CELL) * CELL;
  const y0 = Math.floor(camera.y / CELL) * CELL;
  for (let wy = y0; wy < camera.y + VIEW.height + CELL; wy += CELL) {
    for (let wx = x0; wx < camera.x + VIEW.width + CELL; wx += CELL) {
      const t = terrainAt(wx + CELL / 2, wy + CELL / 2);
      let color = TERRAIN_COLORS[t];
      if (t === 'water') {
        // Gentle two-tone water so the strait reads as moving water.
        const band = Math.floor((wx + wy) / CELL) % 2;
        color = band ? PALETTE.water : PALETTE.waterDeep;
      }
      if (t === 'field') {
        const row = FIELDS.findIndex(
          (f) => wx >= f.x - CELL && wx <= f.x + f.w && wy >= f.y - CELL && wy <= f.y + f.h,
        );
        color = row % 2 === 0 ? PALETTE.field : PALETTE.fieldAlt;
      }
      ctx.fillStyle = color;
      ctx.fillRect(wx - camera.x, wy - camera.y, CELL + 1, CELL + 1);
    }
  }

  drawBridge(ctx, camera);
  label(ctx, 'LIGHTHOUSE BAY', 3780 - camera.x, 2100 - camera.y, 16);
  drawFieldsLines(ctx, camera);
  drawTreesAndRocks(ctx, camera);
  drawHouses(ctx, camera);
  drawWindmill(ctx, camera, game.time);
  drawLighthouse(ctx, camera, state, game.time);
  drawShrines(ctx, camera, state);
  drawBeacons(ctx, camera, state, game.time);
  drawNpcs(ctx, camera, game.time);
  drawVehicles(ctx, camera, game);
  drawCourier(ctx, camera, game);
}

function drawBridge(ctx, camera) {
  const y = BRIDGE.y - camera.y;
  const x1 = BRIDGE.x1 - camera.x;
  const x2 = BRIDGE.x2 - camera.x;
  ctx.fillStyle = '#8a8378';
  ctx.fillRect(x1, y - BRIDGE.halfWidth, x2 - x1, BRIDGE.halfWidth * 2);
  ctx.fillStyle = '#a49c8f';
  for (let x = x1 + 20; x < x2 - 20; x += 90) {
    ctx.fillRect(x, y - BRIDGE.halfWidth, 8, BRIDGE.halfWidth * 2);
  }
  ctx.fillStyle = '#6f695f';
  ctx.fillRect(x1, y - BRIDGE.halfWidth - 8, x2 - x1, 10);
  ctx.fillRect(x1, y + BRIDGE.halfWidth - 2, x2 - x1, 10);
  label(ctx, 'STONE BRIDGE', (x1 + x2) / 2, y - BRIDGE.halfWidth - 22);
}

export function label(ctx, text, x, y, size = 19) {
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(10,30,45,0.72)';
  ctx.fillRect(x - w / 2, y - size - 6, w, size + 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x, y);
}

function drawFieldsLines(ctx, camera) {
  ctx.strokeStyle = 'rgba(90,70,20,0.35)';
  ctx.lineWidth = 3;
  for (const f of FIELDS) {
    for (let i = 1; i < 5; i++) {
      const y = f.y - camera.y + (f.h / 5) * i;
      ctx.beginPath();
      ctx.moveTo(f.x - camera.x, y);
      ctx.lineTo(f.x + f.w - camera.x, y);
      ctx.stroke();
    }
  }
}

function drawTreesAndRocks(ctx, camera) {
  for (const t of TREES) {
    const x = t.x - camera.x;
    const y = t.y - camera.y;
    if (x < -40 || y < -40 || x > VIEW.width + 40 || y > VIEW.height + 40) continue;
    ctx.fillStyle = '#274d24';
    ctx.beginPath();
    ctx.arc(x, y - 12 * t.s, 17 * t.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#35703a';
    ctx.beginPath();
    ctx.arc(x - 5 * t.s, y - 18 * t.s, 12 * t.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d4028';
    ctx.fillRect(x - 3, y - 4, 6, 10);
  }
  ctx.fillStyle = '#5d5480';
  for (const r of ROCKS) {
    const x = r.x - camera.x;
    const y = r.y - camera.y;
    if (x < -30 || y < -30 || x > VIEW.width + 30 || y > VIEW.height + 30) continue;
    ctx.beginPath();
    ctx.arc(x, y, 13 * r.s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHouses(ctx, camera) {
  for (const h of HOUSES) {
    const x = h.x - camera.x;
    const y = h.y - camera.y;
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(x, y, h.w, h.h);
    ctx.fillStyle = PALETTE.roof;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 6);
    ctx.lineTo(x + h.w / 2, y - 30);
    ctx.lineTo(x + h.w + 10, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4028';
    ctx.fillRect(x + h.w / 2 - 9, y + h.h - 30, 18, 30);
  }
  for (const s of MARKET_STALLS) {
    const x = s.x - camera.x;
    const y = s.y - camera.y;
    ctx.fillStyle = '#8a6b42';
    ctx.fillRect(x, y, 56, 30);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x + 28, y - 22);
    ctx.lineTo(x + 62, y);
    ctx.closePath();
    ctx.fill();
  }
  label(ctx, 'HOME VILLAGE', 800 - camera.x, 2760 - camera.y);
}

function drawWindmill(ctx, camera, time) {
  const x = 3250 - camera.x;
  const y = 1330 - camera.y;
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 70);
  ctx.lineTo(x - 16, y - 60);
  ctx.lineTo(x + 16, y - 60);
  ctx.lineTo(x + 34, y + 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.roofDark;
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 58);
  ctx.lineTo(x, y - 84);
  ctx.lineTo(x + 22, y - 58);
  ctx.closePath();
  ctx.fill();
  const angle = time * 0.7;
  ctx.strokeStyle = '#f5efdd';
  ctx.lineWidth = 9;
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 62);
    ctx.lineTo(x + Math.cos(a) * 62, y - 62 + Math.sin(a) * 62);
    ctx.stroke();
  }
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(x, y - 62, 8, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, 'WINDMILL HILL', x, y + 118);
}

function drawLighthouse(ctx, camera, state, time) {
  const x = 4300 - camera.x;
  const y = 1720 - camera.y;
  // Cliff
  ctx.fillStyle = '#7a6a55';
  ctx.beginPath();
  ctx.ellipse(x, y + 95, 130, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tower: white with the red band, tall enough to read at thumbnail size.
  ctx.fillStyle = PALETTE.lighthouseWhite;
  ctx.fillRect(x - 26, y - 150, 52, 190);
  ctx.fillStyle = PALETTE.lighthouseRed;
  ctx.fillRect(x - 26, y - 96, 52, 42);
  ctx.fillStyle = '#263238';
  ctx.fillRect(x - 32, y - 176, 64, 28);
  ctx.fillStyle = state.beaconsLit.lighthouse ? '#ffd23e' : '#90a4ae';
  ctx.fillRect(x - 20, y - 170, 40, 18);
  if (state.beaconsLit.lighthouse) {
    const sweep = (Math.sin(time * 0.9) + 1) / 2;
    const grad = ctx.createLinearGradient(x, y - 160, x - 700, y - 160);
    grad.addColorStop(0, 'rgba(255,210,62,0.5)');
    grad.addColorStop(1, 'rgba(255,210,62,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 168);
    ctx.lineTo(x - 700, y - 260 + sweep * 60);
    ctx.lineTo(x - 700, y - 60 + sweep * 60);
    ctx.closePath();
    ctx.fill();
    const glow = ctx.createRadialGradient(x, y - 160, 4, x, y - 160, 90);
    glow.addColorStop(0, 'rgba(255,210,62,0.85)');
    glow.addColorStop(1, 'rgba(255,210,62,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 160, 90, 0, Math.PI * 2);
    ctx.fill();
  }
  label(ctx, 'LIGHTHOUSE', x, y + 168);
}

function drawShrines(ctx, camera, state) {
  for (const s of SHRINES) {
    const x = s.x - camera.x;
    const y = s.y - camera.y;
    const found = state.shrinesFound[s.id];
    ctx.fillStyle = found ? '#ffb02e' : '#9e9e9e';
    ctx.fillRect(x - 16, y - 6, 32, 26);
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 6);
    ctx.lineTo(x, y - 30);
    ctx.lineTo(x + 22, y - 6);
    ctx.closePath();
    ctx.fillStyle = found ? '#d42a1e' : '#616161';
    ctx.fill();
    if (found) label(ctx, s.name.toUpperCase(), x, y + 52, 15);
  }
}

function drawBeacons(ctx, camera, state, time) {
  for (const b of BEACONS) {
    if (b.id === 'lighthouse') continue; // the lighthouse tower is its beacon
    const x = b.x - camera.x;
    const y = b.y - camera.y;
    ctx.fillStyle = '#6d5a43';
    ctx.fillRect(x - 8, y - 44, 16, 62);
    ctx.fillStyle = '#4e3d2c';
    ctx.fillRect(x - 20, y - 58, 40, 16);
    if (state.beaconsLit[b.id]) {
      const flicker = 1 + Math.sin(time * 11 + b.x) * 0.12;
      const glow = ctx.createRadialGradient(x, y - 66, 2, x, y - 66, 58 * flicker);
      glow.addColorStop(0, 'rgba(255,176,46,0.95)');
      glow.addColorStop(1, 'rgba(255,176,46,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 66, 58 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb02e';
      ctx.beginPath();
      ctx.arc(x, y - 66, 13 * flicker, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.arc(x, y - 66, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    label(ctx, b.name.toUpperCase(), x, y + 46, 15);
  }
}

function drawNpcs(ctx, camera, time) {
  for (const n of NPCS) {
    const x = n.x - camera.x;
    const y = n.y - camera.y + Math.sin(time * 2 + n.x) * 2;
    drawPerson(ctx, x, y, n.color, '#f2c894');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(n.name, x, y - 52);
  }
}

export function drawPerson(ctx, x, y, coat, skin) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 20, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = coat;
  ctx.fillRect(x - 11, y - 12, 22, 30);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x, y - 24, 11, 0, Math.PI * 2);
  ctx.fill();
}

function drawVehicles(ctx, camera, game) {
  const { courier, vehicles } = game;
  if (courier.mode !== 'boat') {
    drawBoat(ctx, vehicles.boat.x - camera.x, vehicles.boat.y - camera.y, 0);
  }
  if (courier.mode !== 'cart') {
    drawCart(ctx, vehicles.cart.x - camera.x, vehicles.cart.y - camera.y, 1);
  }
}

export function drawBoat(ctx, x, y, facing) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(x - 58, y - 6);
  ctx.lineTo(x + 58, y - 6);
  ctx.lineTo(x + 40, y + 16);
  ctx.lineTo(x - 40, y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9713a';
  ctx.fillRect(x - 44, y - 12, 88, 8);
}

export function drawCart(ctx, x, y, facing) {
  // Horse
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(x + 30 * facing - 14, y - 16, 34, 20);
  ctx.beginPath();
  ctx.arc(x + 52 * facing, y - 22, 10, 0, Math.PI * 2);
  ctx.fill();
  // Bed and wheels
  ctx.fillStyle = '#9a6a35';
  ctx.fillRect(x - 52, y - 14, 66, 24);
  ctx.fillStyle = '#c4502e';
  ctx.fillRect(x - 52, y - 22, 66, 10);
  ctx.fillStyle = '#3a2c1c';
  for (const wx of [-38, 0]) {
    ctx.beginPath();
    ctx.arc(x + wx, y + 14, 11, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCourier(ctx, camera, game) {
  const { courier } = game;
  const x = courier.x - camera.x;
  const y = courier.y - camera.y;
  if (courier.mode === 'boat') {
    drawBoat(ctx, x, y, courier.facing);
    drawPerson(ctx, x, y - 16, '#e07b24', '#f2c894');
    drawLantern(ctx, x + 20 * courier.facing, y - 30, game.dayFrac);
    return;
  }
  if (courier.mode === 'cart') {
    drawCart(ctx, x, y, courier.facing);
    drawPerson(ctx, x - 10, y - 26, '#e07b24', '#f2c894');
    drawLantern(ctx, x + 16, y - 44, game.dayFrac);
    return;
  }
  // Footstep dust
  for (const d of courier.dust) {
    const age = (game.time - d.born) / 0.55;
    ctx.fillStyle = `rgba(230,215,170,${0.5 * (1 - age)})`;
    ctx.beginPath();
    ctx.arc(d.x - camera.x, d.y - camera.y, 5 + age * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const bob = courier.moving ? Math.sin(courier.walkCycle) * 3 : 0;
  drawPerson(ctx, x, y + bob, '#e07b24', '#f2c894');
  // A warm cap so the courier reads as one character at thumbnail size.
  ctx.fillStyle = '#d42a1e';
  ctx.beginPath();
  ctx.arc(x, y - 33 + bob, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  drawLantern(ctx, x + 18 * courier.facing, y - 8 + bob, game.dayFrac);
}

function drawLantern(ctx, x, y, dayFrac) {
  const glowStrength = 0.35 + dayFrac * 0.65;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 46);
  glow.addColorStop(0, `rgba(255,176,46,${0.75 * glowStrength})`);
  glow.addColorStop(1, 'rgba(255,176,46,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb02e';
  ctx.fillRect(x - 5, y - 7, 10, 13);
  ctx.fillStyle = '#263238';
  ctx.fillRect(x - 6, y - 10, 12, 4);
}
