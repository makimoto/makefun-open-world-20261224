// render-hud.js — everything that is not the world: the permanent task
// banner with the beacon counter, the day clock and stamina bar, the
// minimap, dialogue panels, toasts, the beacon channel ring, the title,
// and the completion / dusk panels. The task is visible in every frame —
// that is deliberate, the screenshots must show it too.

import { VIEW } from './config.js';
import { BEACONS, NPCS, litCount, shrinesCount } from './quests.js';
import { drawMinimap } from './render-map.js';

export function drawHud(ctx, state, courier, game) {
  drawTaskBanner(ctx, state, game);
  drawMinimap(ctx, state, courier, VIEW.width - 268, 64, 252, 190);
  drawStamina(ctx, courier);
  if (state.toast && game.time < state.toast.until) drawToast(ctx, state.toast.text);
  if (state.dialogue) drawDialogue(ctx, state);
  if (state.channel) drawChannel(ctx, state, courier, game);
  drawHint(ctx, state, courier, game);
  if (!state.started) drawTitle(ctx);
  if (state.complete) drawCompletion(ctx, state);
  if (state.failed) drawFailed(ctx);
}

function drawTaskBanner(ctx, state, game) {
  ctx.fillStyle = 'rgba(8,28,42,0.88)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 23px sans-serif';
  ctx.textAlign = 'left';
  const lit = litCount(state);
  ctx.fillText(`TASK — Relight the beacons  ·  ${lit}/3`, 18, 35);
  // Day clock: a sun that crosses the banner's right side.
  const dayLeft = Math.max(0, 1 - game.dayFrac);
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = dayLeft < 0.18 ? '#ff6b5e' : '#ffffff';
  const mins = Math.floor(game.secondsLeft / 60);
  const secs = Math.floor(game.secondsLeft % 60);
  ctx.textAlign = 'right';
  ctx.fillText(`DUSK IN ${mins}:${String(secs).padStart(2, '0')}`, VIEW.width - 18, 35);
  // Progress of the day
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(430, 22, 260, 10);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(430, 22, 260 * game.dayFrac, 10);
}

function drawStamina(ctx, courier) {
  if (courier.mode !== 'foot') return;
  ctx.fillStyle = 'rgba(8,28,42,0.8)';
  ctx.fillRect(16, 64, 184, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAMINA', 24, 84);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(104, 72, 88, 13);
  ctx.fillStyle = courier.stamina < 25 ? '#ff6b5e' : '#7ed957';
  ctx.fillRect(104, 72, 88 * (courier.stamina / 100), 13);
}

function drawToast(ctx, text) {
  ctx.font = 'bold 26px sans-serif';
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(8,28,42,0.9)';
  ctx.fillRect((VIEW.width - w) / 2, 66, w, 46);
  ctx.fillStyle = '#ffd23e';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 98);
}

function drawDialogue(ctx, state) {
  const npc = NPCS.find((n) => n.id === state.dialogue.npcId);
  if (!npc) return;
  const line = npc.lines[Math.min(state.dialogue.lineIndex, npc.lines.length - 1)];
  ctx.fillStyle = 'rgba(8,28,42,0.94)';
  ctx.fillRect(90, VIEW.height - 168, VIEW.width - 180, 132);
  ctx.strokeStyle = '#ffb02e';
  ctx.lineWidth = 3;
  ctx.strokeRect(90, VIEW.height - 168, VIEW.width - 180, 132);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(npc.name, 118, VIEW.height - 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  wrapText(ctx, line, 118, VIEW.height - 94, VIEW.width - 240, 27);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.textAlign = 'right';
  ctx.fillText('E — next', VIEW.width - 118, VIEW.height - 52);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      yy += lineHeight;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawChannel(ctx, state, courier, game) {
  const beacon = BEACONS.find((b) => b.id === state.channel.beaconId);
  if (!beacon) return;
  const x = courier.x - game.camera.x;
  const y = courier.y - game.camera.y - 84;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffb02e';
  ctx.beginPath();
  ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + state.channel.progress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIGHTING…', x, y - 38);
}

function drawHint(ctx, state, courier, game) {
  if (state.complete || state.failed || !state.started) return;
  let text = '';
  if (courier.mode === 'boat') text = 'Row with WASD — reach a shore and press Enter to land';
  else if (courier.mode === 'cart') text = 'The cart follows roads — press Enter to step down';
  else if (game.nearBeacon) text = `Hold E — relight the ${game.nearBeacon.name}`;
  else if (game.nearNpc) text = `E — talk to ${game.nearNpc.name}`;
  else if (game.nearBoat) text = 'Enter — board the rowboat';
  else if (game.nearCart) text = 'Enter — board the horse-cart';
  else text = 'WASD move · Shift sprint · E interact · Enter board · M map';
  ctx.fillStyle = 'rgba(8,28,42,0.75)';
  ctx.font = 'bold 16px sans-serif';
  const w = ctx.measureText(text).width + 28;
  ctx.fillRect((VIEW.width - w) / 2, VIEW.height - 36, w, 28);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, VIEW.height - 16);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8,24,38,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('EMBER ISLES', VIEW.width / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('The Lantern Courier', VIEW.width / 2, 292);
  ctx.font = '21px sans-serif';
  ctx.fillText('At dawn the three beacons went out. Carry the ember across the isles', 410, 356);
  ctx.fillText('on foot, by rowboat and by horse-cart — and relight them before dusk.', VIEW.width / 2, 386);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffb02e';
  ctx.fillText('Talk to Elder Sana in the village to begin', VIEW.width / 2, 448);
}

function drawCompletion(ctx, state) {
  const c = state.completion;
  ctx.fillStyle = 'rgba(8,24,38,0.82)';
  ctx.fillRect(60, 96, 700, 288);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 96, 700, 288);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 37px sans-serif';
  ctx.fillText('BEACONS 3/3 — THE ISLES ARE LIT', 410, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = '23px sans-serif';
  if (c) {
    const mins = Math.floor(c.secondsLeft / 60);
    const secs = Math.floor(c.secondsLeft % 60);
    ctx.fillText(`Time to spare before dusk: ${mins}:${String(secs).padStart(2, '0')}`, 410, 236);
    ctx.fillText(`Route taken: ${c.routeName}`, 410, 274);
    ctx.fillText(`Ember shrines found: ${c.shrines} / 3`, 410, 312);
  }
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffb02e';
  ctx.fillText('Press R to play again', 410, 356);
}

function drawFailed(ctx) {
  ctx.fillStyle = 'rgba(20,10,30,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('DUSK FELL — THE ISLES ARE DARK', VIEW.width / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText('The ember fades, but dawn will come again.', VIEW.width / 2, 352);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffb02e';
  ctx.fillText('Press R to try again', VIEW.width / 2, 420);
}

export { litCount, shrinesCount };
