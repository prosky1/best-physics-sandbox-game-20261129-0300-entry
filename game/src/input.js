// Mouse and keyboard: every tool (grab, build, spring, rope, pin, freeze, erase).
import { WORLD, PART_CATALOG } from './config.js';
import { topmostBodyAt, toLocal, wakeBody } from './physics.js';
import { spawnPart, linkSpring, linkRope, linkPin } from './parts.js';
import { toolAt, partAt, modeAt, buttonAt } from './hud.js';
import { ensureAudio, playClick, playIgnite, playPop } from './audio.js';

export function attachInput(canvas, state, actions) {
  const toWorld = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WORLD.width,
      y: ((event.clientY - rect.top) / rect.height) * WORLD.height,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toWorld(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
    if (state.grab) {
      state.grab.x = p.x;
      state.grab.y = p.y;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    state.mouse.inside = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = toWorld(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    const tool = toolAt(p.x, p.y);
    if (tool) {
      state.tool = tool;
      state.linkFirst = null;
      playClick();
      return;
    }
    const part = partAt(p.x, p.y);
    if (part) {
      state.selectedPart = part;
      state.tool = 'spawn';
      playClick();
      return;
    }
    const mode = modeAt(p.x, p.y);
    if (mode) {
      actions.setMode(mode);
      playClick();
      return;
    }
    const button = buttonAt(p.x, p.y);
    if (button) {
      actions.pressButton(button);
      playClick();
      return;
    }
    if (p.y < 58 || p.y > WORLD.height - 36 || p.x < 122) return;

    const hit = topmostBodyAt(state.bodies, p.x, p.y);

    if (state.tool === 'grab') {
      if (hit) {
        if (hit.part === 'rocket' && !hit.ignited) {
          hit.ignited = true;
          hit.fuel = 3;
          wakeBody(hit);
          playIgnite();
          actions.announce('Rocket ignited!');
        }
        const local = toLocal(hit, p.x, p.y);
        state.grab = { body: hit, localX: local.x, localY: local.y, x: p.x, y: p.y };
        wakeBody(hit);
        state.selectedBody = hit;
      }
      return;
    }

    if (state.tool === 'spawn') {
      const body = spawnPart(state.selectedPart, p.x, p.y, state.spawnAngle);
      state.bodies.push(body);
      if (state.challenge) state.challenge.usedParts++;
      state.selectedBody = body;
      playClick();
      return;
    }

    if (state.tool === 'erase') {
      if (hit) {
        state.bodies = state.bodies.filter((b) => b !== hit);
        state.constraints = state.constraints.filter((c) => c.a !== hit && c.b !== hit);
        if (hit.part === 'balloon') playPop();
        if (state.selectedBody === hit) state.selectedBody = null;
      }
      return;
    }

    if (state.tool === 'freeze') {
      if (hit) {
        hit.frozen = !hit.frozen;
        if (hit.frozen) {
          hit.vx = 0;
          hit.vy = 0;
          hit.av = 0;
        }
        wakeBody(hit);
        playClick();
      }
      return;
    }

    if (state.tool === 'spring' || state.tool === 'rope' || state.tool === 'pin') {
      if (!hit) return;
      const local = toLocal(hit, p.x, p.y);
      if (!state.linkFirst) {
        state.linkFirst = { body: hit, localX: local.x, localY: local.y };
        playClick();
        return;
      }
      const first = state.linkFirst;
      if (first.body !== hit) {
        const maker = state.tool === 'spring' ? linkSpring : state.tool === 'rope' ? linkRope : linkPin;
        state.constraints.push(maker(first.body, hit, first.localX, first.localY, local.x, local.y));
        wakeBody(first.body);
        wakeBody(hit);
        playClick();
      }
      state.linkFirst = null;
    }
  });

  canvas.addEventListener('pointerup', () => {
    state.grab = null;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      state.paused = !state.paused;
    } else if (key === 'c') {
      actions.clearParts();
    } else if (key === 'r') {
      state.spawnAngle += Math.PI / 12;
      if (state.selectedBody) state.selectedBody.angle += Math.PI / 12;
    } else if (key === 'q') {
      state.spawnAngle -= Math.PI / 12;
    } else if (key === 'e') {
      state.spawnAngle += Math.PI / 12;
    } else if (key === 'delete' || key === 'backspace') {
      if (state.selectedBody) {
        const hit = state.selectedBody;
        state.bodies = state.bodies.filter((b) => b !== hit);
        state.constraints = state.constraints.filter((c) => c.a !== hit && c.b !== hit);
        state.selectedBody = null;
      }
    } else if (key >= '1' && key <= '6') {
      const idx = Number(key) - 1;
      if (PART_CATALOG[idx]) {
        state.selectedPart = PART_CATALOG[idx].key;
        state.tool = 'spawn';
      }
    } else if (key === 'g') {
      actions.pressButton('gravity');
    }
  });
}
