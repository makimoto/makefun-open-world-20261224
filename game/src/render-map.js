// render-map.js — the minimap (always in the HUD) and the full map screen.
// Both draw from the same world.js / routes.js data as render-world.js, so
// the map matches the world: same coastlines, same roads, same landmarks.

import { PALETTE, WORLD } from './config.js';
import { FORESTS, ISLANDS, LANDMARKS, MOUNTAIN } from './world.js';
import { ROAD_SEGMENTS, ROUTES } from './routes.js';
import { BEACONS } from './quests.js';

function traceIslands(ctx, sx, sy, ox, oy) {
  ctx.beginPath();
  for (const isle of ISLANDS) {
    isle.points.forEach(([x, y], i) => {
      const px = ox + x * sx;
      const py = oy + y * sy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
  }
}

// Minimap: the whole archipelago in a corner panel, the active route dotted,
// beacon flames, and the courier's marker.
export function drawMinimap(ctx, state, courier, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,32,48,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#69b45e';
  traceIslands(ctx, sx, sy, x, y);
  ctx.fill();
  // Active route, dotted
  const route = ROUTES.find((r) => r.id === state.activeRouteId) || ROUTES[0];
  ctx.fillStyle = route.color;
  for (let i = 0; i + 1 < route.waypoints.length; i++) {
    const [x1, y1] = route.waypoints[i];
    const [x2, y2] = route.waypoints[i + 1];
    const steps = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 90);
    for (let s = 0; s <= steps; s++) {
      const px = x + (x1 + ((x2 - x1) * s) / Math.max(1, steps)) * sx;
      const py = y + (y1 + ((y2 - y1) * s) / Math.max(1, steps)) * sy;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Beacons
  for (const b of BEACONS) {
    ctx.fillStyle = state.beaconsLit[b.id] ? '#ffb02e' : '#eeeeee';
    ctx.beginPath();
    ctx.arc(x + b.x * sx, y + b.y * sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Courier marker
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(x + courier.x * sx, y + courier.y * sy, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`MAP — ${route.name}`, x + 8, y + 18);
}

// Full map screen (M): the whole archipelago at reading size, all three
// routes in their colours with names, every landmark labelled, beacon
// states, the courier marker and the task panel.
export function drawFullMap(ctx, state, courier, viewW, viewH) {
  ctx.fillStyle = '#0d3247';
  ctx.fillRect(0, 0, viewW, viewH);
  const mapW = 900;
  const mapH = 675;
  const ox = 30;
  const oy = 24;
  const sx = mapW / WORLD.width;
  const sy = mapH / WORLD.height;
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(ox, oy, mapW, mapH);
  ctx.fillStyle = '#69b45e';
  traceIslands(ctx, sx, sy, ox, oy);
  ctx.fill();
  ctx.strokeStyle = '#e8c87a';
  ctx.lineWidth = 3;
  traceIslands(ctx, sx, sy, ox, oy);
  ctx.stroke();
  // Mountain massif and forests, as the world draws them
  ctx.fillStyle = '#8d7fb8';
  ctx.beginPath();
  ctx.ellipse(ox + MOUNTAIN.x * sx, oy + MOUNTAIN.y * sy, MOUNTAIN.rx * sx, MOUNTAIN.ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f8439';
  for (const f of FORESTS) {
    ctx.beginPath();
    ctx.arc(ox + f.x * sx, oy + f.y * sy, f.r * sx, 0, Math.PI * 2);
    ctx.fill();
  }
  // Roads
  ctx.strokeStyle = PALETTE.road;
  ctx.lineWidth = 5;
  for (const line of ROAD_SEGMENTS) {
    ctx.beginPath();
    line.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(ox + x * sx, oy + y * sy);
      else ctx.lineTo(ox + x * sx, oy + y * sy);
    });
    ctx.stroke();
  }
  // The three routes, bold, in their own colours
  for (const route of [...ROUTES].sort((a, b) => (a.id === state.activeRouteId ? 1 : 0) - (b.id === state.activeRouteId ? 1 : 0))) {
    ctx.strokeStyle = route.color;
    ctx.lineWidth = route.id === state.activeRouteId ? 7 : 4;
    ctx.setLineDash(route.id === state.activeRouteId ? [] : [12, 8]);
    ctx.beginPath();
    route.waypoints.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(ox + x * sx, oy + y * sy);
      else ctx.lineTo(ox + x * sx, oy + y * sy);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Landmarks
  ctx.textAlign = 'center';
  for (const l of LANDMARKS) {
    const px = ox + l.x * sx;
    const py = oy + l.y * sy;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = 'rgba(10,30,45,0.75)';
    const text = l.name.toUpperCase();
    const w = ctx.measureText(text).width + 12;
    ctx.fillRect(px - w / 2, py - 32 + (l.labelDy || 0), w, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, px, py - 16 + (l.labelDy || 0));
  }
  // Beacons with lit state
  for (const b of BEACONS) {
    const px = ox + b.x * sx;
    const py = oy + b.y * sy;
    ctx.fillStyle = state.beaconsLit[b.id] ? '#ffb02e' : '#90a4ae';
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Courier
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(ox + courier.x * sx, oy + courier.y * sy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Side panel: task + route legend
  const px = ox + mapW + 24;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(px, oy, viewW - px - 24, mapH);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('EMBER ISLES', px + 18, oy + 42);
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('TASK — Relight the beacons', px + 18, oy + 84);
  const lit = BEACONS.filter((b) => state.beaconsLit[b.id]).length;
  ctx.font = '18px sans-serif';
  ctx.fillText(`Beacons lit: ${lit} / 3`, px + 18, oy + 116);
  ctx.fillText('Dusk is coming.', px + 18, oy + 142);
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('THREE ROUTES', px + 18, oy + 192);
  let ly = oy + 226;
  for (const route of ROUTES) {
    ctx.fillStyle = route.color;
    ctx.fillRect(px + 18, ly - 14, 26, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(route.name, px + 54, ly);
    ctx.font = '14px sans-serif';
    const words = route.description.split(' ');
    let line = '';
    let yy = ly + 20;
    for (const word of words) {
      if ((line + ' ' + word).length > 34) {
        ctx.fillText(line, px + 54, yy);
        yy += 18;
        line = word;
      } else {
        line = line ? line + ' ' + word : word;
      }
    }
    if (line) ctx.fillText(line, px + 54, yy);
    ly = yy + 34;
  }
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Press M or Esc to return', px + 18, oy + mapH - 20);
}
