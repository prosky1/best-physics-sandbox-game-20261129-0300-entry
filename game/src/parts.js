// Factory for every spawnable part, plus the static terrain each scene stands on.
import { makeBody } from './physics.js';
import { WORLD, partDef } from './config.js';

export function spawnPart(key, x, y, angle = 0) {
  const def = partDef(key);
  return makeBody({
    part: key,
    shape: def.shape,
    x, y, angle,
    w: def.w, h: def.h, r: def.r,
    density: def.density,
    friction: def.friction,
    bounce: def.bounce,
    lift: def.lift || 0,
    thrust: def.thrust || 0,
  });
}

export function groundSlab(x, y, w, h, tag = 'ground') {
  return makeBody({
    part: 'ground', shape: 'box', x, y, w, h,
    isStatic: true, friction: 0.8, bounce: 0.05, tag,
  });
}

export function flatFloor() {
  return [
    groundSlab(WORLD.width / 2, WORLD.floorY + 30, WORLD.width + 200, 60),
    groundSlab(-30, WORLD.height / 2, 60, WORLD.height * 2),
    groundSlab(WORLD.width + 30, WORLD.height / 2, 60, WORLD.height * 2),
  ];
}

export function gapFloor() {
  const gapLeft = 470;
  const gapRight = 850;
  return [
    groundSlab(gapLeft / 2, WORLD.floorY + 30, gapLeft + 120, 60),
    groundSlab((gapRight + WORLD.width) / 2, WORLD.floorY + 30, WORLD.width - gapRight + 120, 60),
    groundSlab(gapLeft - 6, WORLD.floorY - 14, 14, 28),
    groundSlab(gapRight + 6, WORLD.floorY - 14, 14, 28),
    groundSlab(-30, WORLD.height / 2, 60, WORLD.height * 2),
    groundSlab(WORLD.width + 30, WORLD.height / 2, 60, WORLD.height * 2),
  ];
}

export function linkSpring(a, b, ax, ay, bx, by) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { kind: 'spring', a, b, ax, ay, bx, by, rest: Math.max(24, Math.hypot(dx, dy)), stiffness: 150, damping: 16 };
}

export function linkRope(a, b, ax, ay, bx, by) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { kind: 'rope', a, b, ax, ay, bx, by, rest: Math.max(20, Math.hypot(dx, dy)) };
}

export function linkPin(a, b, ax, ay, bx, by) {
  return { kind: 'pin', a, b, ax, ay, bx, by, rest: 0 };
}
