// vehicles.js — the two vehicles that cross the world differently from
// walking: the rowboat (water only, boards at piers and shores) and the
// horse-cart (roads only, boards at the stable and the far depot).
// Both are real systems with their own movement rules, not decorations.

import { SPEEDS } from './config.js';
import { onLand, terrainAt } from './world.js';
import { onRoad } from './routes.js';

export function createVehicles() {
  return {
    boat: { x: 1860, y: 2540, present: true }, // floating just off the West Pier
    cart: { x: 1010, y: 2910, present: true }, // parked on the village lane by the stable
  };
}

export function nearBoat(courier, vehicles, maxDist) {
  return Math.hypot(courier.x - vehicles.boat.x, courier.y - vehicles.boat.y) < maxDist;
}

export function nearCart(courier, vehicles, maxDist) {
  return Math.hypot(courier.x - vehicles.cart.x, courier.y - vehicles.cart.y) < maxDist;
}

// Boarding and leaving. Leaving the boat requires a shore (land adjacent);
// leaving the cart just steps down onto the road.
export function toggleVehicle(courier, vehicles) {
  if (courier.mode === 'boat') {
    if (onLand(courier.x + 60, courier.y) || onLand(courier.x - 60, courier.y) ||
        onLand(courier.x, courier.y + 60) || onLand(courier.x, courier.y - 60)) {
      // Step ashore toward the nearest land side.
      for (const [dx, dy] of [[70, 0], [-70, 0], [0, 70], [0, -70]]) {
        if (onLand(courier.x + dx, courier.y + dy) && terrainAt(courier.x + dx, courier.y + dy) !== 'shallow') {
          vehicles.boat.x = courier.x;
          vehicles.boat.y = courier.y;
          courier.x += dx;
          courier.y += dy;
          courier.mode = 'foot';
          return 'left-boat';
        }
      }
    }
    return null; // mid-water: cannot leave
  }
  if (courier.mode === 'cart') {
    vehicles.cart.x = courier.x;
    vehicles.cart.y = courier.y;
    courier.y += 44;
    courier.mode = 'foot';
    return 'left-cart';
  }
  if (nearBoat(courier, vehicles, 80)) {
    courier.mode = 'boat';
    courier.x = vehicles.boat.x;
    courier.y = vehicles.boat.y;
    return 'boarded-boat';
  }
  if (nearCart(courier, vehicles, 85)) {
    courier.mode = 'cart';
    courier.x = vehicles.cart.x;
    courier.y = vehicles.cart.y;
    return 'boarded-cart';
  }
  return null;
}

export function stepBoat(courier, vehicles, input, dt) {
  const speed = SPEEDS.boat;
  courier.vx += (input.mx * speed - courier.vx) * Math.min(1, 4.5 * dt);
  courier.vy += (input.my * speed - courier.vy) * Math.min(1, 4.5 * dt);
  const nx = courier.x + courier.vx * dt;
  const ny = courier.y + courier.vy * dt;
  // The boat may float on water and over the bridge line's water, but never
  // onto land (except hugging a shore pixel while docking).
  const t = terrainAt(nx, courier.y);
  if (t === 'water' || t === 'shallow') courier.x = nx; else courier.vx = 0;
  const t2 = terrainAt(courier.x, ny);
  if (t2 === 'water' || t2 === 'shallow') courier.y = ny; else courier.vy = 0;
  if (input.mx !== 0) courier.facing = input.mx > 0 ? 1 : -1;
  courier.moving = Math.hypot(courier.vx, courier.vy) > 20;
  vehicles.boat.x = courier.x;
  vehicles.boat.y = courier.y;
}

export function stepCart(courier, vehicles, input, dt) {
  const speed = SPEEDS.cart;
  courier.vx += (input.mx * speed - courier.vx) * Math.min(1, 5 * dt);
  courier.vy += (input.my * speed - courier.vy) * Math.min(1, 5 * dt);
  const nx = courier.x + courier.vx * dt;
  const ny = courier.y + courier.vy * dt;
  // The cart cannot leave the road network (the mountain switchbacks are
  // drawn lanes but too steep: onRoad allows them, the pass gate below does
  // not — the cart stops where the climb begins, east of Windmill Hill).
  const passGate = (x, y) => x > 3320 && y < 1420 && !(Math.hypot(x - 3250, y - 1330) < 90);
  if (onRoad(nx, courier.y) && !passGate(nx, courier.y)) courier.x = nx; else courier.vx *= 0.4;
  if (onRoad(courier.x, ny) && !passGate(courier.x, ny)) courier.y = ny; else courier.vy *= 0.4;
  if (input.mx !== 0) courier.facing = input.mx > 0 ? 1 : -1;
  courier.moving = Math.hypot(courier.vx, courier.vy) > 20;
  vehicles.cart.x = courier.x;
  vehicles.cart.y = courier.y;
}
