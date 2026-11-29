// Toolbar, title bar and challenge panel, drawn on the canvas and hit-tested here.
import { WORLD, PALETTE, PART_CATALOG } from './config.js';
import { CHALLENGES } from './presets.js';

export const TOOLS = [
  { key: 'grab', name: 'Grab', hint: 'drag & throw' },
  { key: 'spawn', name: 'Build', hint: 'click to place' },
  { key: 'spring', name: 'Spring', hint: 'link 2 parts' },
  { key: 'rope', name: 'Rope', hint: 'link 2 parts' },
  { key: 'pin', name: 'Pin', hint: 'join 2 parts' },
  { key: 'freeze', name: 'Freeze', hint: 'lock in air' },
  { key: 'erase', name: 'Erase', hint: 'remove part' },
];

const TOOL_X = 14;
const TOOL_Y = 84;
const TOOL_W = 96;
const TOOL_H = 44;
const PART_Y = 412;
const PART_H = 40;

export function toolAt(x, y) {
  if (x < TOOL_X || x > TOOL_X + TOOL_W) return null;
  for (let i = 0; i < TOOLS.length; i++) {
    const top = TOOL_Y + i * (TOOL_H + 6);
    if (y >= top && y <= top + TOOL_H) return TOOLS[i].key;
  }
  return null;
}

export function partAt(x, y) {
  if (x < TOOL_X || x > TOOL_X + TOOL_W) return null;
  for (let i = 0; i < PART_CATALOG.length; i++) {
    const top = PART_Y + i * (PART_H + 4);
    if (y >= top && y <= top + PART_H) return PART_CATALOG[i].key;
  }
  return null;
}

export function modeAt(x, y) {
  const modes = ['sandbox', 'bridge', 'sky', 'wreck'];
  for (let i = 0; i < modes.length; i++) {
    const left = 330 + i * 118;
    if (x >= left && x <= left + 108 && y >= 12 && y <= 44) return modes[i];
  }
  return null;
}

export function buttonAt(x, y) {
  const buttons = [
    { key: 'playpause', x: 152, y: 12, w: 76, h: 32 },
    { key: 'reset', x: 236, y: 12, w: 76, h: 32 },
    { key: 'gravity', x: 810, y: 12, w: 150, h: 32 },
    { key: 'clear', x: 1160, y: 12, w: 104, h: 32 },
  ];
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.key;
  }
  return null;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,42,71,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawPartIcon(ctx, key, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (key === 'crate') {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(-11, -11, 22, 22);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.strokeRect(-11, -11, 22, 22);
  } else if (key === 'plank') {
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(-16, -4, 32, 8);
  } else if (key === 'ball') {
    ctx.fillStyle = PALETTE.steel;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'wheel') {
    ctx.strokeStyle = PALETTE.steel;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.stroke();
  } else if (key === 'balloon') {
    ctx.fillStyle = PALETTE.balloon;
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'rocket') {
    ctx.fillStyle = PALETTE.rocket;
    ctx.fillRect(-14, -6, 24, 12);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(-14, -6, 6, 12);
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-14, 4);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHud(ctx, state) {
  panel(ctx, 0, 0, WORLD.width, 56);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TUMBLEWORKS', 14, 32);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('physics sandbox', 15, 47);

  const drawButton = (x, label, active) => {
    ctx.fillStyle = active ? PALETTE.accent : '#1d4470';
    ctx.fillRect(x, 12, 76, 32);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x, 12, 76, 32);
    ctx.fillStyle = active ? '#1a1206' : PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 38, 33);
  };
  drawButton(152, state.paused ? 'PLAY' : 'PAUSE', state.paused);
  drawButton(236, 'RESET', false);

  const modes = [
    { key: 'sandbox', label: 'Free Build' },
    { key: 'bridge', label: 'Bridge' },
    { key: 'sky', label: 'Sky Stack' },
    { key: 'wreck', label: 'Wrecking' },
  ];
  modes.forEach((m, i) => {
    const left = 330 + i * 118;
    const active = state.mode === m.key;
    ctx.fillStyle = active ? PALETTE.accent : '#1d4470';
    ctx.fillRect(left, 12, 108, 32);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(left, 12, 108, 32);
    ctx.fillStyle = active ? '#1a1206' : PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.label, left + 54, 33);
  });

  ctx.fillStyle = '#1d4470';
  ctx.fillRect(810, 12, 150, 32);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(810, 12, 150, 32);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`GRAVITY ${Math.round(state.gravityScale * 100)}%`, 885, 33);
  ctx.fillStyle = '#1d4470';
  ctx.fillRect(1160, 12, 104, 32);
  ctx.strokeRect(1160, 12, 104, 32);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('CLEAR', 1212, 33);

  panel(ctx, TOOL_X - 4, TOOL_Y - 24, TOOL_W + 8, TOOLS.length * (TOOL_H + 6) + 26);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOOLS', TOOL_X + 4, TOOL_Y - 8);
  TOOLS.forEach((tool, i) => {
    const top = TOOL_Y + i * (TOOL_H + 6);
    const active = state.tool === tool.key;
    ctx.fillStyle = active ? PALETTE.accent : '#1d4470';
    ctx.fillRect(TOOL_X, top, TOOL_W, TOOL_H);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(TOOL_X, top, TOOL_W, TOOL_H);
    ctx.fillStyle = active ? '#1a1206' : PALETTE.ink;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(tool.name, TOOL_X + 8, top + 20);
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = active ? '#4a2c00' : PALETTE.dim;
    ctx.fillText(tool.hint, TOOL_X + 8, top + 35);
  });

  panel(ctx, TOOL_X - 4, PART_Y - 24, TOOL_W + 8, PART_CATALOG.length * (PART_H + 4) + 26);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('PARTS  1-6', TOOL_X + 4, PART_Y - 8);
  PART_CATALOG.forEach((part, i) => {
    const top = PART_Y + i * (PART_H + 4);
    const active = state.selectedPart === part.key;
    ctx.fillStyle = active ? '#3a6ea8' : '#1d4470';
    ctx.fillRect(TOOL_X, top, TOOL_W, PART_H);
    ctx.strokeStyle = active ? PALETTE.accent : PALETTE.panelEdge;
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.strokeRect(TOOL_X, top, TOOL_W, PART_H);
    drawPartIcon(ctx, part.key, TOOL_X + 20, top + PART_H / 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(part.name, TOOL_X + 38, top + 24);
  });
  ctx.lineWidth = 1;

  const ch = state.challenge;
  if (ch) {
    const def = CHALLENGES[ch.id];
    panel(ctx, 936, 66, 330, 118);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(def.name.toUpperCase(), 952, 92);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '13px system-ui, sans-serif';
    wrapText(ctx, def.goal, 952, 112, 300, 17);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(def.hint, 952, 150);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    const status = ch.done
      ? `DONE  ${'★'.repeat(ch.stars)}${'☆'.repeat(3 - ch.stars)}`
      : ch.id === 'wreck'
        ? `crates above line: ${ch.remaining ?? '?'}`
        : ch.id === 'sky' && ch.holdSince
          ? 'holding... keep it up!'
          : 'in progress';
    ctx.fillStyle = ch.done ? PALETTE.good : PALETTE.ink;
    ctx.fillText(status, 952, 172);
  } else {
    panel(ctx, 936, 66, 330, 92);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FREE BUILD', 952, 92);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '13px system-ui, sans-serif';
    wrapText(ctx, 'Build a tower, a car, a catapult — then knock it down.', 952, 112, 300, 17);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('Click a rocket to ignite it. Space = pause.', 952, 146);
  }

  panel(ctx, 0, WORLD.height - 34, WORLD.width, 34);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const hint = state.linkFirst
    ? 'Now click the second part to link it.'
    : state.tool === 'spawn'
      ? 'Click to place · R / Q / E rotate · 1-6 pick part'
      : state.tool === 'grab'
        ? 'Drag a part and throw it · click a rocket to ignite'
        : 'Space pause · C clear · Del erase selected · drag empty space with Grab to fling';
  ctx.fillText(hint, 16, WORLD.height - 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`parts: ${state.bodies.filter((b) => !b.isStatic).length}   ${state.paused ? 'PAUSED' : 'RUNNING'}`, WORLD.width - 16, WORLD.height - 12);
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      yy += lineHeight;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}
