// Pointer and keyboard controls for building, bolting, dragging and launching.
import { ACTION_BUTTONS, TOOL_BUTTONS, VIEW } from './config.js';
import { bodyAtPoint } from './physics.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.width / rect.width,
    y: (event.clientY - rect.top) * VIEW.height / rect.height,
  };
}

function inside(point, button) {
  return point.x >= button.x && point.x <= button.x + button.w && point.y >= button.y && point.y <= button.y + button.h;
}

function snapped(point) {
  return { x: Math.round(point.x / 10) * 10, y: Math.round(point.y / 10) * 10 };
}

export function bindInput(canvas, state, actions) {
  canvas.addEventListener('pointerdown', (event) => {
    actions.unlockAudio();
    const point = canvasPoint(canvas, event);
    state.mouse = point;
    if (point.y < VIEW.toolbar) {
      const tool = TOOL_BUTTONS.find((button) => inside(point, button));
      if (tool) { actions.selectTool(tool.id); return; }
      const action = ACTION_BUTTONS.find((button) => inside(point, button));
      if (action) actions.runAction(action);
      return;
    }

    if (['block', 'plank', 'wheel', 'spring', 'rocket'].includes(state.tool)) {
      actions.placePart(state.tool, snapped(point), state.ghostAngle || 0);
      return;
    }
    if (state.tool === 'launch') {
      state.aim = { start: point, current: point };
      return;
    }
    const body = bodyAtPoint(state.bodies, point);
    if (state.tool === 'bolt') {
      if (!body) { state.boltStart = null; actions.setMessage('Bolt cancelled. Click a part first.'); return; }
      if (!state.boltStart) {
        state.boltStart = { body, point };
        actions.setMessage('Now click a second part to pin them together.');
      } else if (state.boltStart.body !== body) {
        actions.addPin(state.boltStart.body, body, point);
        state.boltStart = null;
      }
      return;
    }
    if (state.tool === 'drag' && body && !body.static) {
      state.drag = { body, target: point, last: point, lastTime: performance.now(), vx: 0, vy: 0 };
      return;
    }
    if (state.tool === 'erase' && body) actions.removeBody(body);
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(canvas, event);
    state.mouse = point;
    if (state.aim) state.aim.current = point;
    if (state.drag) {
      const now = performance.now();
      const dt = Math.max(1, now - state.drag.lastTime) / 1000;
      state.drag.vx = (point.x - state.drag.last.x) / dt;
      state.drag.vy = (point.y - state.drag.last.y) / dt;
      state.drag.last = point;
      state.drag.lastTime = now;
      state.drag.target = point;
      if (!state.running) {
        state.drag.body.x = point.x;
        state.drag.body.y = point.y;
        state.drag.body.vx = 0;
        state.drag.body.vy = 0;
      }
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    const point = canvasPoint(canvas, event);
    state.mouse = point;
    if (state.aim) {
      const dx = point.x - state.aim.start.x;
      const dy = point.y - state.aim.start.y;
      if (Math.hypot(dx, dy) > 14) actions.launchBall(state.aim.start, dx * 4, dy * 4);
      state.aim = null;
    }
    if (state.drag) {
      if (state.running) {
        state.drag.body.vx = Math.max(-900, Math.min(900, state.drag.vx));
        state.drag.body.vy = Math.max(-900, Math.min(900, state.drag.vy));
      }
      state.drag = null;
    }
  });

  addEventListener('keydown', (event) => {
    actions.unlockAudio();
    if (event.key === ' ') {
      event.preventDefault();
      actions.toggleRunning();
      return;
    }
    const tool = TOOL_BUTTONS.find((button) => button.key === event.key);
    if (tool) { actions.selectTool(tool.id); return; }
    if (event.key === 'r' || event.key === 'R') state.ghostAngle = (state.ghostAngle || 0) + (event.shiftKey ? -Math.PI / 12 : Math.PI / 12);
    if (event.key === 'q' || event.key === 'Q') state.ghostAngle = (state.ghostAngle || 0) - Math.PI / 12;
    if (event.key === 'e' || event.key === 'E') state.ghostAngle = (state.ghostAngle || 0) + Math.PI / 12;
    if (event.key === 'g' || event.key === 'G') actions.cycleGravity();
    if (event.key === 'Delete' || event.key === 'Backspace') {
      const body = state.mouse ? bodyAtPoint(state.bodies, state.mouse) : null;
      if (body) actions.removeBody(body);
    }
  });
}
