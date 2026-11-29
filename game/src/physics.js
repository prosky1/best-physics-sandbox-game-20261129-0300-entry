// Hand-written 2D rigid-body engine for Tumbleworks: circles and oriented boxes,
// impulse collisions with friction, spring / rope / pin constraints, sleeping.
import { PHYSICS } from './config.js';

let nextId = 1;

export function makeBody(opts) {
  const isBox = opts.shape === 'box';
  const w = opts.w || 40;
  const h = opts.h || 40;
  const r = opts.r || 20;
  const area = isBox ? w * h : Math.PI * r * r;
  const density = opts.density ?? 1;
  const mass = opts.isStatic ? 0 : Math.max(0.05, area * density * 0.001);
  const inertia = isBox
    ? (mass * (w * w + h * h)) / 12
    : 0.5 * mass * r * r;
  return {
    id: nextId++,
    part: opts.part || 'crate',
    shape: opts.shape || 'box',
    x: opts.x || 0,
    y: opts.y || 0,
    vx: opts.vx || 0,
    vy: opts.vy || 0,
    angle: opts.angle || 0,
    av: opts.av || 0,
    w, h, r,
    mass,
    invMass: mass > 0 ? 1 / mass : 0,
    inertia,
    invI: inertia > 0 ? 1 / inertia : 0,
    friction: opts.friction ?? 0.5,
    bounce: opts.bounce ?? 0.1,
    isStatic: !!opts.isStatic,
    frozen: !!opts.frozen,
    lift: opts.lift || 0,
    thrust: opts.thrust || 0,
    ignited: false,
    fuel: 3,
    tag: opts.tag || '',
    sleepTime: 0,
    asleep: false,
    contact: false,
  };
}

function axesOf(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return [
    { x: c, y: s },
    { x: -s, y: c },
  ];
}

function cornersOf(b) {
  const [ax, ay] = axesOf(b);
  const hw = b.w / 2;
  const hh = b.h / 2;
  return [
    { x: b.x + ax.x * hw + ay.x * hh, y: b.y + ax.y * hw + ay.y * hh },
    { x: b.x - ax.x * hw + ay.x * hh, y: b.y - ax.y * hw + ay.y * hh },
    { x: b.x - ax.x * hw - ay.x * hh, y: b.y - ax.y * hw - ay.y * hh },
    { x: b.x + ax.x * hw - ay.x * hh, y: b.y + ax.y * hw - ay.y * hh },
  ];
}

function pointVelocity(b, px, py) {
  const rx = px - b.x;
  const ry = py - b.y;
  return { x: b.vx - b.av * ry, y: b.vy + b.av * rx };
}

function applyImpulse(b, ix, iy, px, py) {
  if (b.isStatic || b.frozen) return;
  const capped = Math.hypot(ix, iy);
  const limit = b.mass * PHYSICS.maxSpeed * 1.5;
  if (capped > limit && capped > 0) {
    ix = (ix / capped) * limit;
    iy = (iy / capped) * limit;
  }
  b.vx += ix * b.invMass;
  b.vy += iy * b.invMass;
  const rx = px - b.x;
  const ry = py - b.y;
  b.av += (rx * iy - ry * ix) * b.invI;
  if (capped > b.mass * 12) {
    b.asleep = false;
    b.sleepTime = 0;
  }
}

function collideCircleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = a.r + b.r;
  if (dist >= minDist || dist === 0) return null;
  const nx = dx / dist;
  const ny = dy / dist;
  return { nx, ny, depth: minDist - dist, px: a.x + nx * a.r, py: a.y + ny * a.r };
}

function collideCircleBox(circle, box) {
  const [ax, ay] = axesOf(box);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const localX = dx * ax.x + dy * ax.y;
  const localY = dx * ay.x + dy * ay.y;
  const hw = box.w / 2;
  const hh = box.h / 2;
  const clampedX = Math.max(-hw, Math.min(hw, localX));
  const clampedY = Math.max(-hh, Math.min(hh, localY));
  const closestX = box.x + ax.x * clampedX + ay.x * clampedY;
  const closestY = box.y + ax.y * clampedX + ay.y * clampedY;
  const ddx = circle.x - closestX;
  const ddy = circle.y - closestY;
  const dist = Math.hypot(ddx, ddy);
  if (dist > circle.r) return null;
  if (dist > 0.0001) {
    return { nx: ddx / dist, ny: ddy / dist, depth: circle.r - dist, px: closestX, py: closestY };
  }
  const pushX = hw - Math.abs(localX);
  const pushY = hh - Math.abs(localY);
  if (pushX < pushY) {
    const sign = localX >= 0 ? 1 : -1;
    return { nx: ax.x * sign, ny: ax.y * sign, depth: pushX + circle.r, px: circle.x, py: circle.y };
  }
  const sign = localY >= 0 ? 1 : -1;
  return { nx: ay.x * sign, ny: ay.y * sign, depth: pushY + circle.r, px: circle.x, py: circle.y };
}

function projectBox(b, axis) {
  const cs = cornersOf(b);
  let min = Infinity;
  let max = -Infinity;
  for (const c of cs) {
    const v = c.x * axis.x + c.y * axis.y;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return [min, max];
}

function collideBoxBox(a, b) {
  const axes = [...axesOf(a), ...axesOf(b)];
  let bestDepth = Infinity;
  let bestAxis = null;
  for (const axis of axes) {
    const [minA, maxA] = projectBox(a, axis);
    const [minB, maxB] = projectBox(b, axis);
    const overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) {
      bestDepth = overlap;
      bestAxis = axis;
    }
  }
  let nx = bestAxis.x;
  let ny = bestAxis.y;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * nx + dy * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const ca = cornersOf(a);
  const cb = cornersOf(b);
  let nearestA = ca[0];
  let nearestB = cb[0];
  let bestA = Infinity;
  let bestB = Infinity;
  for (const p of ca) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < bestA) { bestA = d; nearestA = p; }
  }
  for (const p of cb) {
    const d = Math.hypot(p.x - a.x, p.y - a.y);
    if (d < bestB) { bestB = d; nearestB = p; }
  }
  return { nx, ny, depth: bestDepth, px: (nearestA.x + nearestB.x) / 2, py: (nearestA.y + nearestB.y) / 2 };
}

function findCollision(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') return collideCircleCircle(a, b);
  if (a.shape === 'circle' && b.shape === 'box') {
    const hit = collideCircleBox(a, b);
    if (!hit) return null;
    return { nx: -hit.nx, ny: -hit.ny, depth: hit.depth, px: hit.px, py: hit.py };
  }
  if (a.shape === 'box' && b.shape === 'circle') return collideCircleBox(b, a);
  return collideBoxBox(a, b);
}

function effectiveMass(a, b, nx, ny, px, py) {
  const rax = px - a.x;
  const ray = py - a.y;
  const rbx = px - b.x;
  const rby = py - b.y;
  const crossA = rax * ny - ray * nx;
  const crossB = rbx * ny - rby * nx;
  const sum = a.invMass + b.invMass + a.invI * crossA * crossA + b.invI * crossB * crossB;
  return sum > 0 ? 1 / sum : 0;
}

function resolveCollision(a, b, hit, events) {
  const invSum = a.invMass + b.invMass;
  if (invSum === 0) return;
  const correction = Math.max(hit.depth - 0.5, 0) * 0.55 / invSum;
  if (!a.isStatic && !a.frozen) {
    a.x -= hit.nx * correction * a.invMass;
    a.y -= hit.ny * correction * a.invMass;
  }
  if (!b.isStatic && !b.frozen) {
    b.x += hit.nx * correction * b.invMass;
    b.y += hit.ny * correction * b.invMass;
  }
  const va = pointVelocity(a, hit.px, hit.py);
  const vb = pointVelocity(b, hit.px, hit.py);
  const rvx = vb.x - va.x;
  const rvy = vb.y - va.y;
  const velAlongNormal = rvx * hit.nx + rvy * hit.ny;
  if (velAlongNormal < 0) {
    const e = Math.min(a.bounce, b.bounce);
    const kn = effectiveMass(a, b, hit.nx, hit.ny, hit.px, hit.py);
    const j = -(1 + e) * velAlongNormal * kn;
    applyImpulse(a, -j * hit.nx, -j * hit.ny, hit.px, hit.py);
    applyImpulse(b, j * hit.nx, j * hit.ny, hit.px, hit.py);
    const va2 = pointVelocity(a, hit.px, hit.py);
    const vb2 = pointVelocity(b, hit.px, hit.py);
    const tx = -hit.ny;
    const ty = hit.nx;
    const velAlongTangent = (vb2.x - va2.x) * tx + (vb2.y - va2.y) * ty;
    const mu = Math.sqrt(a.friction * b.friction);
    const kt = effectiveMass(a, b, tx, ty, hit.px, hit.py);
    let jt = -velAlongTangent * kt;
    const maxFriction = j * mu;
    jt = Math.max(-maxFriction, Math.min(maxFriction, jt));
    applyImpulse(a, -jt * tx, -jt * ty, hit.px, hit.py);
    applyImpulse(b, jt * tx, jt * ty, hit.px, hit.py);
    if (events && Math.abs(velAlongNormal) > 130) {
      events.push({ type: 'impact', x: hit.px, y: hit.py, strength: Math.abs(velAlongNormal) });
    }
  }
  a.contact = true;
  b.contact = true;
}

export function bodyPoint(b, localX, localY) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return { x: b.x + localX * c - localY * s, y: b.y + localX * s + localY * c };
}

export function toLocal(b, px, py) {
  const dx = px - b.x;
  const dy = py - b.y;
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

function solveConstraint(c, dt) {
  const a = c.a;
  const b = c.b;
  if (!a || !b) return;
  const pa = bodyPoint(a, c.ax, c.ay);
  const pb = bodyPoint(b, c.bx, c.by);
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) return;
  const nx = dx / dist;
  const ny = dy / dist;
  if (c.kind === 'spring') {
    const stretch = dist - c.rest;
    const va = pointVelocity(a, pa.x, pa.y);
    const vb = pointVelocity(b, pb.x, pb.y);
    const relVel = (vb.x - va.x) * nx + (vb.y - va.y) * ny;
    const force = c.stiffness * stretch + c.damping * relVel;
    applyImpulse(a, nx * force * dt, ny * force * dt, pa.x, pa.y);
    applyImpulse(b, -nx * force * dt, -ny * force * dt, pb.x, pb.y);
    return;
  }
  const invSum = a.invMass + b.invMass;
  if (invSum === 0) return;
  const target = c.kind === 'pin' ? 0 : c.rest;
  if (c.kind === 'rope' && dist <= target) return;
  const error = dist - target;
  const lambda = error / invSum;
  if (!a.isStatic && !a.frozen) {
    a.x += nx * lambda * a.invMass;
    a.y += ny * lambda * a.invMass;
  }
  if (!b.isStatic && !b.frozen) {
    b.x -= nx * lambda * b.invMass;
    b.y -= ny * lambda * b.invMass;
  }
}

export function stepPhysics(world, dt, events) {
  const bodies = world.bodies;
  const subDt = dt / PHYSICS.subSteps;
  for (let sub = 0; sub < PHYSICS.subSteps; sub++) {
    for (const b of bodies) {
      b.contact = false;
      if (b.isStatic || b.frozen || b.asleep) continue;
      b.vy += world.gravity * subDt;
      if (b.lift) b.vy -= b.lift * subDt;
      if (b.ignited && b.thrust > 0 && b.fuel > 0) {
        const c = Math.cos(b.angle);
        const s = Math.sin(b.angle);
        b.vx += c * b.thrust * subDt * 0.01 * 10;
        b.vy += s * b.thrust * subDt * 0.01 * 10;
        b.fuel -= subDt;
        if (events) {
          const tail = bodyPoint(b, -b.w / 2, 0);
          events.push({ type: 'flame', x: tail.x, y: tail.y, angle: b.angle + Math.PI });
        }
      }
      const damp = Math.exp(-PHYSICS.linearDamping * subDt);
      b.vx *= damp;
      b.vy *= damp;
      b.av *= Math.exp(-PHYSICS.angularDamping * subDt);
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > PHYSICS.maxSpeed) {
        b.vx = (b.vx / speed) * PHYSICS.maxSpeed;
        b.vy = (b.vy / speed) * PHYSICS.maxSpeed;
      }
      b.av = Math.max(-14, Math.min(14, b.av));
      b.x += b.vx * subDt;
      b.y += b.vy * subDt;
      b.angle += b.av * subDt;
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) {
        b.x = 640;
        b.y = 200;
        b.vx = 0;
        b.vy = 0;
      }
    }
    if (world.grab) {
      const g = world.grab;
      const body = g.body;
      if (body && !body.isStatic && !body.frozen) {
        const p = bodyPoint(body, g.localX, g.localY);
        const v = pointVelocity(body, p.x, p.y);
        const fx = (g.x - p.x) * PHYSICS.grabStiffness - v.x * PHYSICS.grabDamping;
        const fy = (g.y - p.y) * PHYSICS.grabStiffness - v.y * PHYSICS.grabDamping;
        applyImpulse(body, fx * body.mass * subDt, fy * body.mass * subDt, p.x, p.y);
      }
    }
    for (const c of world.constraints) solveConstraint(c, subDt);
    for (let iter = 0; iter < PHYSICS.solverIterations; iter++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          if (a.isStatic && b.isStatic) continue;
          const rough = Math.max(a.r || 0, b.r || 0, a.w || 0, a.h || 0, b.w || 0, b.h || 0);
          if (Math.abs(a.x - b.x) > rough * 1.4 || Math.abs(a.y - b.y) > rough * 1.4) continue;
          const hit = findCollision(a, b);
          if (hit) resolveCollision(a, b, hit, iter === 0 ? events : null);
        }
      }
    }
    for (const b of bodies) {
      if (b.isStatic || b.frozen) continue;
      const sp = Math.hypot(b.vx, b.vy);
      if (!Number.isFinite(sp) || sp > PHYSICS.maxSpeed) {
        if (Number.isFinite(sp) && sp > 0) {
          b.vx = (b.vx / sp) * PHYSICS.maxSpeed;
          b.vy = (b.vy / sp) * PHYSICS.maxSpeed;
        } else {
          b.vx = 0;
          b.vy = 0;
        }
      }
      b.av = Math.max(-14, Math.min(14, Number.isFinite(b.av) ? b.av : 0));
    }
    for (const b of bodies) {
      if (b.isStatic || b.frozen) continue;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed < PHYSICS.sleepSpeed && Math.abs(b.av) < 0.15 && b.contact) {
        b.sleepTime += subDt;
        if (b.sleepTime > PHYSICS.sleepDelay) {
          b.asleep = true;
          b.vx = 0;
          b.vy = 0;
          b.av = 0;
        }
      } else {
        b.sleepTime = 0;
        b.asleep = false;
      }
    }
  }
}

export function wakeBody(b) {
  b.asleep = false;
  b.sleepTime = 0;
}

export function pointInsideBody(b, px, py) {
  if (b.shape === 'circle') return Math.hypot(px - b.x, py - b.y) <= b.r + 4;
  const local = toLocal(b, px, py);
  return Math.abs(local.x) <= b.w / 2 + 4 && Math.abs(local.y) <= b.h / 2 + 4;
}

export function topmostBodyAt(bodies, px, py) {
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    if (b.isStatic) continue;
    if (pointInsideBody(b, px, py)) return b;
  }
  return null;
}
