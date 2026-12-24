// character.js — the lantern courier: weighted movement with acceleration,
// terrain-aware speed, a stamina pool for sprinting and climbing, and the
// ember lantern whose glow grows as the day darkens.

import { SPEEDS, STAMINA, TERRAIN_SPEED } from './config.js';
import { terrainAt, walkableOnFoot } from './world.js';

export function createCourier(startX, startY) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    facing: 1, // 1 = right, -1 = left
    moving: false,
    walkCycle: 0,
    stamina: STAMINA.max,
    mode: 'foot', // 'foot' | 'boat' | 'cart' — vehicles.js changes this
    dust: [], // footstep dust puffs {x, y, born}
  };
}

// Attempt one movement step on foot. Returns true if the courier moved.
// Boat and cart movement live in vehicles.js; this is walking only.
export function stepOnFoot(courier, input, dt, now) {
  const terrain = terrainAt(courier.x, courier.y);
  const climbing = terrain === 'mountain';
  const wantsSprint = input.sprint && (input.mx !== 0 || input.my !== 0);
  const canSprint = wantsSprint && courier.stamina > 1;

  let speed = SPEEDS.walk * (TERRAIN_SPEED[terrain] ?? 1);
  if (canSprint) speed = SPEEDS.sprint * (TERRAIN_SPEED[terrain] ?? 1);

  // Stamina: sprinting and climbing drain, everything else regens.
  if (canSprint) courier.stamina -= STAMINA.sprintDrainPerSecond * dt;
  if (climbing && (input.mx !== 0 || input.my !== 0)) {
    courier.stamina -= STAMINA.climbDrainPerSecond * dt;
  }
  if (!canSprint && !climbing) courier.stamina += STAMINA.regenPerSecond * dt;
  courier.stamina = Math.max(0, Math.min(STAMINA.max, courier.stamina));
  if (courier.stamina <= 0 && climbing) speed *= 0.55; // exhausted on the pass

  // Acceleration gives the movement its weight: velocity leans toward the
  // target instead of snapping to it.
  const accel = 9;
  const tx = input.mx * speed;
  const ty = input.my * speed;
  courier.vx += (tx - courier.vx) * Math.min(1, accel * dt);
  courier.vy += (ty - courier.vy) * Math.min(1, accel * dt);

  const nx = courier.x + courier.vx * dt;
  const ny = courier.y + courier.vy * dt;
  let moved = false;
  if (walkableOnFoot(nx, courier.y)) {
    courier.x = nx;
    moved = true;
  } else {
    courier.vx = 0;
  }
  if (walkableOnFoot(courier.x, ny)) {
    courier.y = ny;
    moved = true;
  } else {
    courier.vy = 0;
  }

  courier.moving = Math.hypot(courier.vx, courier.vy) > 24;
  if (input.mx !== 0) courier.facing = input.mx > 0 ? 1 : -1;
  if (courier.moving) {
    courier.walkCycle += dt * (canSprint ? 13 : 9);
    if (Math.random() < dt * 6) {
      courier.dust.push({ x: courier.x, y: courier.y + 16, born: now });
    }
  }
  courier.dust = courier.dust.filter((d) => now - d.born < 0.55);
  return moved;
}
