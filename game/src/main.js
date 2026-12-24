// main.js — wires the modules together: the game loop, the day clock, quest
// progression (dialogue, beacon channels, shrine discovery, completion and
// dusk), vehicle boarding, camera, rendering and the screenshot scenes.

import { DAY_LENGTH_SECONDS, BEACON_CHANNEL_SECONDS, VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createCourier, stepOnFoot } from './character.js';
import { createVehicles, toggleVehicle, stepBoat, stepCart, nearBoat, nearCart } from './vehicles.js';
import {
  createQuestState, nearestBeacon, nearestNpc, checkShrines, litCount, shrinesCount,
} from './quests.js';
import { routeById } from './routes.js';
import { createCamera, updateCamera, snapCamera, drawWorld } from './render-world.js';
import { drawFullMap } from './render-map.js';
import { drawHud } from './render-hud.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const game = {
  time: 0,
  dayFrac: 0.04,
  secondsLeft: DAY_LENGTH_SECONDS * 0.96,
  camera: createCamera(),
  courier: createCourier(838, 2905),
  vehicles: createVehicles(),
  state: createQuestState(),
  showMap: false,
  nearBeacon: null,
  nearNpc: null,
  nearBoat: false,
  nearCart: false,
  stepSoundAt: 0,
};
game.courier.facing = -1;
snapCamera(game.camera, game.courier);

const input = createInput();
const audio = createAudio();

if (shotName) applyShotScene(shotName, game);

function resetGame() {
  game.courier = createCourier(838, 2905);
  game.courier.facing = -1;
  game.vehicles = createVehicles();
  game.state = createQuestState();
  game.dayFrac = 0.04;
  game.showMap = false;
  snapCamera(game.camera, game.courier);
}

function update(dt) {
  const { courier, state } = game;
  game.time += dt;
  const snap = input.snapshot();

  if (snap.retryPressed && (state.complete || state.failed)) {
    resetGame();
    input.clearPressed();
    return;
  }

  if (snap.mapPressed) game.showMap = !game.showMap;
  if (game.showMap) {
    input.clearPressed();
    return;
  }

  // The day runs while the task is unfinished.
  if (state.started && !state.complete && !state.failed) {
    game.dayFrac += dt / DAY_LENGTH_SECONDS;
    game.secondsLeft = Math.max(0, (1 - game.dayFrac) * DAY_LENGTH_SECONDS);
    if (game.dayFrac >= 1) {
      state.failed = true;
      audio.sting(false);
    }
  }

  // Dialogue advances with E and pauses movement.
  if (state.dialogue) {
    if (snap.interactPressed) {
      const npcLines = 3;
      state.dialogue.lineIndex += 1;
      if (state.dialogue.lineIndex >= npcLines) {
        state.dialogue = null;
        if (!state.started) state.started = true;
      }
    }
    input.clearPressed();
    return;
  }

  // Boarding / leaving vehicles with Enter.
  if (snap.boardPressed) {
    const result = toggleVehicle(courier, game.vehicles);
    if (result) audio.board();
  }

  // Movement by mode.
  if (courier.mode === 'boat') stepBoat(courier, game.vehicles, snap, dt);
  else if (courier.mode === 'cart') stepCart(courier, game.vehicles, snap, dt);
  else stepOnFoot(courier, snap, dt, game.time);

  if (courier.moving && game.time - game.stepSoundAt > 0.34) {
    game.stepSoundAt = game.time;
    audio.footstep(courier.mode === 'boat', courier.mode === 'cart');
  }
  audio.update(Math.max(0, 1 - courier.y / 3600));

  // Proximity facts for the HUD hint line.
  game.nearBeacon = courier.mode === 'foot' ? nearestBeacon(state, courier.x, courier.y, 105) : null;
  game.nearNpc = courier.mode === 'foot' ? nearestNpc(courier.x, courier.y, 95) : null;
  game.nearBoat = courier.mode === 'foot' && nearBoat(courier, game.vehicles, 85);
  game.nearCart = courier.mode === 'foot' && nearCart(courier, game.vehicles, 90);

  // Talking starts the task (the elder's briefing) or just converses.
  if (snap.interactPressed && game.nearNpc) {
    state.dialogue = { npcId: game.nearNpc.id, lineIndex: 0 };
    input.clearPressed();
    return;
  }

  // Beacon channel: hold E near an unlit beacon.
  if (game.nearBeacon && snap.interactHeld) {
    if (!state.channel || state.channel.beaconId !== game.nearBeacon.id) {
      state.channel = { beaconId: game.nearBeacon.id, progress: 0 };
    }
    state.channel.progress += dt / BEACON_CHANNEL_SECONDS;
    if (state.channel.progress >= 1) {
      const beacon = game.nearBeacon;
      state.beaconsLit[beacon.id] = true;
      state.channel = null;
      state.toast = { text: `BEACON LIT ${litCount(state)}/3 — ${beacon.name}`, until: game.time + 3.4 };
      audio.beaconChime();
      if (litCount(state) === 3) {
        state.complete = true;
        state.completion = {
          secondsLeft: game.secondsLeft,
          routeName: routeById(state.activeRouteId).name,
          shrines: shrinesCount(state),
        };
        audio.sting(true);
      }
    }
  } else if (state.channel) {
    state.channel = null;
  }

  // Route choice follows how the player actually crosses: rowing selects
  // the strait, climbing the pass selects the mountain route.
  if (courier.mode === 'boat') state.activeRouteId = 'strait';
  if (courier.mode === 'foot' && courier.x > 3300 && courier.y < 1000) {
    state.activeRouteId = 'mountain';
  }

  // Shrines reward noticing: discovery refills stamina.
  const shrine = checkShrines(state, courier.x, courier.y, game.time);
  if (shrine) {
    courier.stamina = 100;
    audio.shrineFound();
  }

  if (!game.cameraFrozen) updateCamera(game.camera, courier);
  input.clearPressed();
}

function render() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (game.showMap) {
    drawFullMap(ctx, game.state, game.courier, VIEW.width, VIEW.height);
    return;
  }
  drawWorld(ctx, game.camera, game.state, game);
  // Dusk tint: the world warms and darkens as the day runs out.
  if (game.dayFrac > 0.55) {
    const t = (game.dayFrac - 0.55) / 0.45;
    ctx.fillStyle = `rgba(38,16,64,${0.34 * t})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = `rgba(255,120,40,${0.10 * t})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHud(ctx, game.state, game.courier, game);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('keydown', () => audio.unlock(), { once: true });

// Screenshot harness: render two frames, then signal readiness.
if (shotName) {
  requestAnimationFrame(() => {
    render();
    requestAnimationFrame(() => {
      render();
      window.__shotReady = true;
    });
  });
}

window.__game = game;
