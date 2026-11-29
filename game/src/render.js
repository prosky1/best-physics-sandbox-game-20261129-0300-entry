// Canvas rendering: blueprint workshop, procedural materials, force effects.
import { WORLD, PALETTE } from './config.js';
import { bodyPoint } from './physics.js';

export function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD.height);
    ctx.stroke();
  }
  for (let y = 0; y <= WORLD.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(1010, 90, 200, 120);
  ctx.strokeStyle = 'rgba(180,220,255,0.25)';
  ctx.strokeRect(1010, 90, 200, 120);
  ctx.beginPath();
  ctx.moveTo(1110, 90);
  ctx.lineTo(1110, 210);
  ctx.moveTo(1010, 150);
  ctx.lineTo(1210, 150);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(70, 150, 180, 10);
  ctx.fillRect(70, 220, 180, 10);
  ctx.fillStyle = '#274b73';
  ctx.fillRect(86, 118, 34, 32);
  ctx.fillRect(132, 126, 26, 24);
  ctx.fillStyle = '#3a6ea8';
  ctx.beginPath();
  ctx.arc(196, 134, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(92, 192, 44, 28);
  ctx.fillStyle = '#274b73';
  ctx.fillRect(150, 186, 30, 34);
}

export function drawGround(ctx, state) {
  for (const b of state.bodies) {
    if (!b.isStatic) continue;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.fillStyle = '#1d3d63';
    ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(-b.w / 2, -b.h / 2, b.w, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = -b.w / 2 + 18; x < b.w / 2; x += 42) {
      ctx.fillRect(x, -b.h / 2 + 14, 18, 4);
    }
    ctx.restore();
  }
  if (state.challenge?.id === 'bridge') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(470, WORLD.floorY, 380, 72);
    ctx.fillStyle = '#ff5d5d';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE PIT', 660, WORLD.floorY + 30);
  }
}

function drawCrate(ctx, b) {
  const w = b.w;
  const h = b.h;
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 3, -h / 2 + 3);
  ctx.lineTo(w / 2 - 3, h / 2 - 3);
  ctx.moveTo(w / 2 - 3, -h / 2 + 3);
  ctx.lineTo(-w / 2 + 3, h / 2 - 3);
  ctx.stroke();
  ctx.fillStyle = PALETTE.woodDark;
  for (const [x, y] of [[-w / 2 + 7, -h / 2 + 7], [w / 2 - 7, -h / 2 + 7], [-w / 2 + 7, h / 2 - 7], [w / 2 - 7, h / 2 - 7]]) {
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlank(ctx, b) {
  const w = b.w;
  const h = b.h;
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
  ctx.strokeStyle = 'rgba(138,90,40,0.55)';
  ctx.lineWidth = 1;
  for (const yy of [-h / 4, 0, h / 4]) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 6, yy);
    ctx.lineTo(w / 2 - 6, yy + 1);
    ctx.stroke();
  }
}

function drawBall(ctx, b) {
  const grad = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.35, 2, 0, 0, b.r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, PALETTE.steel);
  grad.addColorStop(1, PALETTE.steelDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#33465e';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawWheel(ctx, b) {
  ctx.fillStyle = '#232a33';
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.steel;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (b.r - 5), Math.sin(a) * (b.r - 5));
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.steelDark;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawBalloon(ctx, b) {
  const grad = ctx.createRadialGradient(-8, -10, 3, 0, 0, b.r + 6);
  grad.addColorStop(0, '#ffd3e2');
  grad.addColorStop(0.5, PALETTE.balloon);
  grad.addColorStop(1, '#c92a5e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, -4, b.r * 0.92, b.r * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c92a5e';
  ctx.beginPath();
  ctx.moveTo(-5, b.r - 2);
  ctx.lineTo(5, b.r - 2);
  ctx.lineTo(0, b.r + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, b.r + 6);
  ctx.lineTo(0, b.r + 18);
  ctx.stroke();
}

function drawRocket(ctx, b) {
  const w = b.w;
  const h = b.h;
  ctx.fillStyle = PALETTE.rocket;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2 - 10, -h / 2);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(w / 2 - 10, h / 2);
  ctx.lineTo(-w / 2, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.steelDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(-w / 2, -h / 2, 12, h);
  ctx.fillStyle = '#2f6fb4';
  ctx.beginPath();
  ctx.arc(8, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.bad;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(-w / 2 - 8, -h / 2 - 8);
  ctx.lineTo(-w / 2 + 6, -h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w / 2, h / 2);
  ctx.lineTo(-w / 2 - 8, h / 2 + 8);
  ctx.lineTo(-w / 2 + 6, h / 2);
  ctx.closePath();
  ctx.fill();
  if (b.ignited && b.fuel > 0) {
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 2, -7);
    ctx.lineTo(-w / 2 - 34 - Math.random() * 14, 0);
    ctx.lineTo(-w / 2 - 2, 7);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  if (b.part === 'crate') drawCrate(ctx, b);
  else if (b.part === 'plank') drawPlank(ctx, b);
  else if (b.part === 'ball') drawBall(ctx, b);
  else if (b.part === 'wheel') drawWheel(ctx, b);
  else if (b.part === 'balloon') drawBalloon(ctx, b);
  else if (b.part === 'rocket') drawRocket(ctx, b);
  else if (b.shape === 'circle') drawBall(ctx, b);
  else drawCrate(ctx, b);
  ctx.restore();
  if (b.frozen) {
    ctx.strokeStyle = 'rgba(140,220,255,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    const size = b.shape === 'circle' ? b.r + 5 : Math.max(b.w, b.h) / 2 + 5;
    ctx.strokeRect(b.x - size, b.y - size, size * 2, size * 2);
    ctx.setLineDash([]);
  }
}

export function drawConstraints(ctx, state) {
  for (const c of state.constraints) {
    const pa = bodyPoint(c.a, c.ax, c.ay);
    const pb = bodyPoint(c.b, c.bx, c.by);
    if (c.kind === 'spring') {
      ctx.strokeStyle = '#ffd23a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const coils = 8;
      ctx.moveTo(pa.x, pa.y);
      for (let i = 1; i < coils; i++) {
        const t = i / coils;
        const mx = pa.x + (pb.x - pa.x) * t;
        const my = pa.y + (pb.y - pa.y) * t;
        const dx = pb.x - pa.x;
        const dy = pb.y - pa.y;
        const len = Math.hypot(dx, dy) || 1;
        const off = (i % 2 === 0 ? 7 : -7);
        ctx.lineTo(mx + (-dy / len) * off, my + (dx / len) * off);
      }
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    } else if (c.kind === 'rope') {
      ctx.strokeStyle = '#e8dcc3';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      const midX = (pa.x + pb.x) / 2;
      const midY = (pa.y + pb.y) / 2 + 10;
      ctx.quadraticCurveTo(midX, midY, pb.x, pb.y);
      ctx.stroke();
    } else if (c.kind === 'pin') {
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath();
      ctx.arc(pa.x, pa.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.steelDark;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.steelDark;
      ctx.beginPath();
      ctx.arc(pa.x, pa.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawChallengeGuides(ctx, state) {
  const ch = state.challenge;
  if (!ch) return;
  if (ch.id === 'bridge' && ch.goalZone) {
    const z = ch.goalZone;
    ctx.fillStyle = ch.done ? 'rgba(61,220,132,0.35)' : 'rgba(255,140,26,0.30)';
    ctx.fillRect(z.x - z.w / 2, z.y - z.h / 2, z.w, z.h);
    ctx.strokeStyle = ch.done ? PALETTE.good : PALETTE.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    ctx.strokeRect(z.x - z.w / 2, z.y - z.h / 2, z.w, z.h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOAL', z.x, z.y - z.h / 2 - 8);
  }
  if ((ch.id === 'sky' || ch.id === 'wreck') && ch.targetLineY) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 8]);
    ctx.beginPath();
    ctx.moveTo(120, ch.targetLineY);
    ctx.lineTo(WORLD.width - 40, ch.targetLineY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ch.id === 'sky' ? 'STACK ABOVE THIS LINE' : 'KNOCK ALL CRATES BELOW', WORLD.width - 48, ch.targetLineY - 10);
  }
}

export function drawGhost(ctx, state) {
  if (state.tool !== 'spawn' || !state.mouse.inside) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  const ghost = {
    part: state.selectedPart,
    shape: state.selectedPart === 'ball' || state.selectedPart === 'wheel' || state.selectedPart === 'balloon' ? 'circle' : 'box',
    x: state.mouse.x,
    y: state.mouse.y,
    angle: state.spawnAngle,
    w: state.selectedPart === 'plank' ? 168 : state.selectedPart === 'rocket' ? 62 : 48,
    h: state.selectedPart === 'plank' ? 18 : state.selectedPart === 'rocket' ? 24 : 48,
    r: state.selectedPart === 'wheel' ? 27 : state.selectedPart === 'balloon' ? 24 : 22,
    ignited: false,
    fuel: 0,
    frozen: false,
  };
  drawBody(ctx, ghost);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(state.mouse.x, state.mouse.y, 10, 0, Math.PI * 2);
  ctx.stroke();
}
