// Ready-made scenes and the three scored challenges.
import { WORLD } from './config.js';
import { spawnPart, flatFloor, gapFloor, linkSpring, linkRope, linkPin } from './parts.js';

function crateTower(bodies, baseX, baseY, rows) {
  const cols = 3;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (row === rows - 1 && col === 2 && rows > 3) continue;
      const x = baseX + (col - 1) * 49;
      const y = baseY - 24 - row * 49;
      bodies.push(spawnPart('crate', x, y));
    }
  }
}

function rocketCart(bodies, constraints, x, y) {
  const plank = spawnPart('plank', x, y - 34);
  const wheelA = spawnPart('wheel', x - 58, y - 6);
  const wheelB = spawnPart('wheel', x + 58, y - 6);
  const rocket = spawnPart('rocket', x, y - 58);
  const crate = spawnPart('crate', x - 40, y - 58);
  bodies.push(plank, wheelA, wheelB, rocket, crate);
  constraints.push(linkPin(plank, wheelA, -58, 8, 0, 0));
  constraints.push(linkPin(plank, wheelB, 58, 8, 0, 0));
  constraints.push(linkPin(plank, rocket, 0, -12, 0, 10));
  return rocket;
}

function ropeBridge(bodies, constraints, x1, x2, y) {
  const segments = 4;
  let prev = null;
  const planks = [];
  for (let i = 0; i < segments; i++) {
    const x = x1 + ((x2 - x1) * (i + 0.5)) / segments;
    const plank = spawnPart('plank', x, y);
    planks.push(plank);
    bodies.push(plank);
    if (prev) {
      constraints.push(linkRope(prev, plank, 80, 0, -80, 0));
    }
    prev = plank;
  }
  const balloon = spawnPart('balloon', (x1 + x2) / 2, y - 110);
  bodies.push(balloon);
  constraints.push(linkRope(balloon, planks[1], 0, 20, 0, -8));
  constraints.push(linkRope(balloon, planks[2], 0, 20, 0, -8));
  return planks;
}

export function presetWorkshop() {
  const bodies = flatFloor();
  const constraints = [];
  crateTower(bodies, 300, WORLD.floorY, 4);
  const rocket = rocketCart(bodies, constraints, 720, WORLD.floorY);
  ropeBridge(bodies, constraints, 940, 1220, 430);
  const ball = spawnPart('ball', 520, 180);
  bodies.push(ball);
  const springBase = spawnPart('crate', 1060, WORLD.floorY - 24);
  bodies.push(springBase);
  const springBall = spawnPart('ball', 1060, 430);
  bodies.push(springBall);
  constraints.push(linkSpring(springBase, springBall, 0, -24, 0, 0));
  return { bodies, constraints, rocket };
}

export function presetCollapse() {
  const bodies = flatFloor();
  const constraints = [];
  crateTower(bodies, 430, WORLD.floorY, 5);
  crateTower(bodies, 640, WORLD.floorY, 3);
  const wreckBall = spawnPart('ball', 240, 260);
  wreckBall.vx = 430;
  wreckBall.vy = 60;
  bodies.push(wreckBall);
  const plank = spawnPart('plank', 880, 300, -0.5);
  bodies.push(plank);
  bodies.push(spawnPart('crate', 920, 200));
  bodies.push(spawnPart('wheel', 1000, 240));
  bodies.push(spawnPart('balloon', 1120, 180));
  return { bodies, constraints, rocket: null };
}

export const CHALLENGES = {
  bridge: {
    id: 'bridge',
    name: 'Bridge the Gap',
    goal: 'Roll the steel ball into the orange goal zone.',
    hint: 'Build planks or a rope bridge across the pit.',
  },
  sky: {
    id: 'sky',
    name: 'Sky Stack',
    goal: 'Stack parts above the dashed line and hold 3 seconds.',
    hint: 'Crates stack best. Balloons cheat upward.',
  },
  wreck: {
    id: 'wreck',
    name: 'Wrecking Crew',
    goal: 'Knock every crate below the dashed line.',
    hint: 'Launch the ball, drop a plank, ignite a rocket.',
  },
};

export function challengeScene(id) {
  const constraints = [];
  let bodies;
  let extra = {};
  if (id === 'bridge') {
    bodies = gapFloor();
    const ball = spawnPart('ball', 210, WORLD.floorY - 24);
    ball.tag = 'goal-ball';
    bodies.push(ball);
    bodies.push(spawnPart('plank', 300, WORLD.floorY - 60));
    bodies.push(spawnPart('crate', 140, WORLD.floorY - 24));
    bodies.push(spawnPart('crate', 140, WORLD.floorY - 73));
    extra = { goalZone: { x: 1010, y: WORLD.floorY - 46, w: 190, h: 92 }, ball };
  } else if (id === 'sky') {
    bodies = flatFloor();
    bodies.push(spawnPart('crate', 560, WORLD.floorY - 24));
    bodies.push(spawnPart('crate', 610, WORLD.floorY - 24));
    bodies.push(spawnPart('crate', 585, WORLD.floorY - 73));
    bodies.push(spawnPart('plank', 585, WORLD.floorY - 110));
    extra = { targetLineY: 300 };
  } else if (id === 'wreck') {
    bodies = flatFloor();
    crateTower(bodies, 820, WORLD.floorY, 5);
    for (const b of bodies) if (b.part === 'crate') b.tag = 'tower-crate';
    const ball = spawnPart('ball', 220, 220);
    bodies.push(ball);
    bodies.push(spawnPart('plank', 300, 150, 0.3));
    extra = { targetLineY: 420 };
  } else {
    const scene = presetWorkshop();
    return { ...scene, extra };
  }
  return { bodies, constraints, rocket: null, extra };
}

export function checkChallenge(state) {
  const ch = state.challenge;
  if (!ch || ch.done) return;
  const now = state.time;
  if (ch.id === 'bridge' && ch.ball) {
    const z = ch.goalZone;
    if (Math.abs(ch.ball.x - z.x) < z.w / 2 && Math.abs(ch.ball.y - z.y) < z.h / 2) {
      ch.done = true;
      ch.stars = ch.usedParts <= 4 ? 3 : ch.usedParts <= 8 ? 2 : 1;
    }
  }
  if (ch.id === 'sky') {
    let topY = Infinity;
    for (const b of state.bodies) {
      if (b.isStatic) continue;
      const top = b.shape === 'circle' ? b.y - b.r : b.y - b.h / 2;
      if (top < topY) topY = top;
    }
    if (topY < ch.targetLineY) {
      if (!ch.holdSince) ch.holdSince = now;
      if (now - ch.holdSince >= 3) {
        ch.done = true;
        ch.stars = ch.usedParts <= 6 ? 3 : ch.usedParts <= 10 ? 2 : 1;
      }
    } else {
      ch.holdSince = 0;
    }
  }
  if (ch.id === 'wreck') {
    let remaining = 0;
    for (const b of state.bodies) {
      if (b.tag !== 'tower-crate') continue;
      if (b.y - b.h / 2 < ch.targetLineY) remaining++;
    }
    ch.remaining = remaining;
    if (remaining === 0) {
      ch.done = true;
      ch.stars = ch.usedParts <= 3 ? 3 : ch.usedParts <= 6 ? 2 : 1;
    }
  }
}
