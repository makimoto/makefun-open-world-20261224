// shots.js — deterministic screenshot scenes. Each ?shot= scene places the
// courier, the vehicles, the quest state and the clock exactly, renders real
// in-game frames with the full HUD, and sets window.__shotReady when done.
// The scenes are the design-spec §3 shots:
//   crossing — cover: mid-strait in the rowboat, lighthouse ahead, 1/3 lit
//   map      — the full map with the three named routes
//   village  — on foot, the elder giving the task, village beacon lit
//   lighthouse — the finish: beacons 3/3 and the completion panel

export function applyShotScene(name, game) {
  const { courier, vehicles, state } = game;
  game.cameraFrozen = true;
  if (name === 'crossing') {
    state.started = true;
    state.beaconsLit.village = true;
    state.activeRouteId = 'strait';
    game.dayFrac = 0.16;
    courier.mode = 'boat';
    courier.x = 3700;
    courier.y = 1750;
    courier.facing = 1;
    vehicles.boat.x = courier.x;
    vehicles.boat.y = courier.y;
    // The cart waits visibly on the lighthouse lane below the windmill.
    vehicles.cart.x = 3380;
    vehicles.cart.y = 1870;
    game.camera.x = 3150;
    game.camera.y = 1200;
  } else if (name === 'map') {
    state.started = true;
    state.beaconsLit.village = true;
    state.activeRouteId = 'strait';
    game.dayFrac = 0.2;
    game.showMap = true;
    courier.x = 3560;
    courier.y = 1790;
  } else if (name === 'village') {
    state.started = true;
    state.beaconsLit.village = true;
    state.activeRouteId = 'bridge';
    state.dialogue = { npcId: 'elder', lineIndex: 1 };
    state.toast = { text: 'BEACON LIT 1/3', until: Infinity };
    game.dayFrac = 0.08;
    courier.mode = 'foot';
    courier.x = 838;
    courier.y = 2905;
    courier.facing = -1;
    game.camera.x = 300;
    game.camera.y = 2480;
  } else if (name === 'lighthouse') {
    state.started = true;
    state.beaconsLit.village = true;
    state.beaconsLit.windmill = true;
    state.beaconsLit.lighthouse = true;
    state.shrinesFound.forest = true;
    state.shrinesFound.summit = true;
    state.activeRouteId = 'strait';
    state.complete = true;
    state.completion = {
      secondsLeft: 96,
      routeName: 'Strait Crossing',
      shrines: 2,
    };
    game.dayFrac = 0.82;
    courier.mode = 'foot';
    courier.x = 3950;
    courier.y = 1950;
    courier.facing = 1;
    vehicles.boat.x = 3700;
    vehicles.boat.y = 1900;
    vehicles.cart.x = 3900;
    vehicles.cart.y = 1520;
    game.camera.x = 3520;
    game.camera.y = 1400;
  }
}
