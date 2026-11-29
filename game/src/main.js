// Tumbleworks boot: game state, fixed-step loop, challenge flow and rendering.
import { WORLD, PHYSICS } from './config.js';
import { stepPhysics } from './physics.js';
import { Particles } from './particles.js';
import { drawBackground, drawGround, drawBody, drawConstraints, drawChallengeGuides, drawGhost } from './render.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { presetWorkshop, challengeScene, checkChallenge } from './presets.js';
import { setupShot } from './shots.js';
import { playThud, playWin } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / WORLD.width, window.innerHeight / WORLD.height);
  canvas.width = Math.round(WORLD.width * scale);
  canvas.height = Math.round(WORLD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

const state = {
  bodies: [],
  constraints: [],
  particles: new Particles(),
  gravity: PHYSICS.gravity,
  gravityScale: 1,
  paused: false,
  time: 0,
  tool: 'grab',
  selectedPart: 'crate',
  selectedBody: null,
  spawnAngle: 0,
  mouse: { x: 640, y: 360, inside: false },
  grab: null,
  linkFirst: null,
  mode: 'sandbox',
  challenge: null,
  shake: 0,
  shotMode: null,
  announcedWin: false,
};

function loadScene(mode) {
  state.mode = mode;
  state.grab = null;
  state.linkFirst = null;
  state.selectedBody = null;
  state.announcedWin = false;
  if (mode === 'sandbox') {
    const scene = presetWorkshop();
    state.bodies = scene.bodies;
    state.constraints = scene.constraints;
    state.challenge = null;
  } else {
    const scene = challengeScene(mode);
    state.bodies = scene.bodies;
    state.constraints = scene.constraints;
    state.challenge = {
      id: mode,
      done: false,
      stars: 0,
      usedParts: 0,
      holdSince: 0,
      remaining: null,
      goalZone: scene.extra.goalZone || null,
      ball: scene.extra.ball || null,
      targetLineY: scene.extra.targetLineY || null,
    };
  }
  announce(mode === 'sandbox' ? 'Free Build: workshop loaded.' : `${mode} challenge loaded.`);
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

const actions = {
  setMode(mode) {
    loadScene(mode);
  },
  pressButton(button) {
    if (button === 'playpause') {
      state.paused = !state.paused;
    } else if (button === 'reset') {
      loadScene(state.mode);
    } else if (button === 'gravity') {
      const steps = [0, 0.5, 1, 1.5];
      const idx = steps.indexOf(state.gravityScale);
      state.gravityScale = steps[(idx + 1) % steps.length];
      state.gravity = PHYSICS.gravity * state.gravityScale;
      announce(`Gravity ${Math.round(state.gravityScale * 100)} percent.`);
    } else if (button === 'clear') {
      actions.clearParts();
    }
  },
  clearParts() {
    state.bodies = state.bodies.filter((b) => b.isStatic);
    state.constraints = [];
    state.grab = null;
    state.linkFirst = null;
    announce('Cleared all parts.');
  },
  announce,
};

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'impact') {
      state.particles.burst(ev.x, ev.y, Math.min(14, 4 + ev.strength / 60), '#d9c9a8', 130, 0.55, 4);
      state.shake = Math.min(9, state.shake + ev.strength / 160);
      if (!state.shotMode) playThud(ev.strength);
    }
    if (ev.type === 'flame') {
      state.particles.flame(ev.x, ev.y, ev.angle);
    }
  }
}

function update(dt) {
  if (state.paused) return;
  const events = [];
  const world = { bodies: state.bodies, constraints: state.constraints, gravity: state.gravity, grab: state.grab };
  stepPhysics(world, dt, events);
  state.time += dt;
  handleEvents(events);
  state.particles.update(dt);
  checkChallenge(state);
  if (state.challenge?.done && !state.announcedWin) {
    state.announcedWin = true;
    if (!state.shotMode) playWin();
    announce(`Challenge complete! ${state.challenge.stars} stars.`);
  }
  state.shake *= Math.exp(-6 * dt);
  if (state.shake < 0.05) state.shake = 0;
}

function render() {
  const scaleX = canvas.width / WORLD.width;
  const scaleY = canvas.height / WORLD.height;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  drawChallengeGuides(ctx, state);
  drawGround(ctx, state);
  drawConstraints(ctx, state);
  for (const b of state.bodies) {
    if (b.isStatic) continue;
    drawBody(ctx, b);
  }
  state.particles.draw(ctx);
  if (state.linkFirst) {
    const first = state.linkFirst.body;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(state.mouse.x, state.mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawGhost(ctx, state);
  drawHud(ctx, state);
}

let lastTime = performance.now();
let accumulator = 0;

function loop(now) {
  const frameDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += frameDt;
  while (accumulator >= PHYSICS.fixedStep) {
    update(PHYSICS.fixedStep);
    accumulator -= PHYSICS.fixedStep;
  }
  render();
  requestAnimationFrame(loop);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
loadScene('sandbox');
attachInput(canvas, state, actions);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || 7);
  setupShot(state, shot, seed);
  render();
}

window.__tumbleworks = state;
requestAnimationFrame(loop);
