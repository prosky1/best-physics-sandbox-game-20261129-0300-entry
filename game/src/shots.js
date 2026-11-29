// Deterministic screenshot scenes: ?shot=cover|build|collapse|flight&seed=N
import { WORLD } from './config.js';
import { spawnPart, flatFloor, gapFloor, linkPin, linkRope } from './parts.js';
import { presetWorkshop, presetCollapse, challengeScene } from './presets.js';
import { stepPhysics } from './physics.js';

function seededRandom(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function setupShot(state, shot, seed) {
  const rand = seededRandom(seed || 7);
  state.shotMode = shot;
  state.paused = false;
  if (shot === 'cover') {
    const scene = presetWorkshop();
    state.bodies = scene.bodies;
    state.constraints = scene.constraints;
    state.mode = 'sandbox';
    state.challenge = null;
    state.tool = 'grab';
    const rocket = state.bodies.find((b) => b.part === 'rocket');
    if (rocket) {
      rocket.ignited = true;
      rocket.fuel = 4;
    }
    const flying = spawnPart('ball', 560, 240);
    flying.vx = 260;
    flying.vy = -60;
    state.bodies.push(flying);
    state.bodies.push(spawnPart('balloon', 430 + rand() * 20, 170));
    runSteps(state, 20);
  } else if (shot === 'build') {
    const scene = challengeScene('bridge');
    state.bodies = scene.bodies;
    state.constraints = scene.constraints;
    state.mode = 'bridge';
    state.challenge = { id: 'bridge', done: false, stars: 0, usedParts: 2, goalZone: scene.extra.goalZone, ball: scene.extra.ball };
    state.tool = 'spawn';
    state.selectedPart = 'plank';
    state.spawnAngle = -0.06;
    state.mouse = { x: 600, y: 520, inside: true };
    const plank = spawnPart('plank', 545, 600, -0.05);
    state.bodies.push(plank);
    state.bodies.push(spawnPart('crate', 470, 620));
    runSteps(state, 12);
  } else if (shot === 'collapse') {
    const scene = presetCollapse();
    state.bodies = scene.bodies;
    state.constraints = scene.constraints;
    state.mode = 'sandbox';
    state.challenge = null;
    state.tool = 'grab';
    runSteps(state, 38);
    state.shake = 7;
  } else if (shot === 'flight') {
    const scene = challengeScene('bridge');
    state.bodies = scene.bodies;
    state.constraints = scene.constraints;
    state.mode = 'bridge';
    state.challenge = { id: 'bridge', done: false, stars: 0, usedParts: 5, goalZone: scene.extra.goalZone, ball: scene.extra.ball };
    state.tool = 'grab';
    const ball = scene.extra.ball;
    ball.x = 640;
    ball.y = 540;
    ball.vx = 240;
    ball.vy = -40;
    const plank1 = spawnPart('plank', 540, 600, -0.04);
    const plank2 = spawnPart('plank', 700, 600, 0.03);
    const plank3 = spawnPart('plank', 840, 612, -0.02);
    state.bodies.push(plank1, plank2, plank3);
    state.constraints.push(linkRope(plank1, plank2, 80, 0, -80, 0));
    state.constraints.push(linkRope(plank2, plank3, 80, 0, -80, 0));
    const cartPlank = spawnPart('plank', 1060, 560);
    const wheelA = spawnPart('wheel', 1005, 588);
    const wheelB = spawnPart('wheel', 1115, 588);
    const rocket = spawnPart('rocket', 1060, 534);
    rocket.ignited = true;
    rocket.fuel = 3;
    rocket.vx = 120;
    state.bodies.push(cartPlank, wheelA, wheelB, rocket);
    state.constraints.push(linkPin(cartPlank, wheelA, -55, 8, 0, 0));
    state.constraints.push(linkPin(cartPlank, wheelB, 55, 8, 0, 0));
    state.constraints.push(linkPin(cartPlank, rocket, 0, -12, 0, 10));
    state.bodies.push(spawnPart('balloon', 760, 300));
    runSteps(state, 18);
  }
  state.paused = true;
  window.__shotReady = true;
}

function runSteps(state, count) {
  const events = [];
  const world = { bodies: state.bodies, constraints: state.constraints, gravity: state.gravity, grab: null };
  for (let i = 0; i < count; i++) {
    stepPhysics(world, 1 / 60, events);
    state.time += 1 / 60;
  }
  for (const ev of events) {
    if (ev.type === 'impact' && ev.strength > 180) {
      state.particles.burst(ev.x, ev.y, 8, '#d9c9a8', 120, 0.6, 4);
    }
    if (ev.type === 'flame') state.particles.flame(ev.x, ev.y, ev.angle);
  }
  for (let i = 0; i < 8; i++) state.particles.update(1 / 60);
}
