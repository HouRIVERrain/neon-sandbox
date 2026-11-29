// Canvas rendering for the neon workshop, parts, effects and toolbar.
import { ACTION_BUTTONS, GRAVITY_MODES, PART_SIZES, TOOL_BUTTONS, VIEW } from './config.js';
import { localToWorld } from './physics.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#071426');
  sky.addColorStop(0.52, '#12233d');
  sky.addColorStop(1, '#1d1230');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.fillStyle = 'rgba(125,211,252,0.08)';
  for (let x = 40; x < VIEW.width; x += 80) {
    for (let y = 140; y < VIEW.floor; y += 80) ctx.fillRect(x, y, 3, 3);
  }

  ctx.fillStyle = '#0b1830';
  const skyline = [[0, 430, 110], [95, 360, 90], [175, 470, 130], [295, 390, 80], [365, 450, 120], [475, 340, 95], [560, 430, 140], [690, 380, 85], [765, 460, 120], [875, 350, 100], [965, 440, 130], [1085, 375, 90], [1165, 450, 115]];
  for (const [x, y, w] of skyline) ctx.fillRect(x, y, w, VIEW.floor - y);
  ctx.fillStyle = 'rgba(253,224,71,0.72)';
  for (let i = 0; i < 110; i++) {
    const building = skyline[i % skyline.length];
    ctx.fillRect(building[0] + 8 + (i * 37) % Math.max(12, building[2] - 18), building[1] + 16 + (i * 53) % 150, 5, 7);
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('NEON SANDBOX', 640, 150);
  ctx.restore();

  const floor = ctx.createLinearGradient(0, VIEW.floor, 0, VIEW.height);
  floor.addColorStop(0, '#26344d');
  floor.addColorStop(1, '#0a1020');
  ctx.fillStyle = floor;
  ctx.fillRect(0, VIEW.floor, VIEW.width, VIEW.height - VIEW.floor);
  ctx.fillStyle = '#67e8f9';
  ctx.fillRect(0, VIEW.floor, VIEW.width, 3);
  ctx.fillStyle = 'rgba(250,204,21,0.75)';
  for (let x = -20; x < VIEW.width; x += 64) {
    ctx.save();
    ctx.translate(x, VIEW.floor + 18);
    ctx.rotate(-0.5);
    ctx.fillRect(0, 0, 34, 7);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(0, VIEW.floor + 34, VIEW.width, 2);
}

function starPath(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawBody(ctx, body, state) {
  if (body.collected) return;
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 5;

  if (body.type === 'block') {
    const grad = ctx.createLinearGradient(-body.w / 2, -body.h / 2, body.w / 2, body.h / 2);
    grad.addColorStop(0, body.static ? '#64748b' : '#38bdf8');
    grad.addColorStop(1, body.static ? '#334155' : '#2563eb');
    ctx.fillStyle = grad;
    roundedRect(ctx, -body.w / 2, -body.h / 2, body.w, body.h, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,242,254,0.9)';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (body.static) {
      ctx.strokeStyle = 'rgba(15,23,42,0.35)';
      ctx.lineWidth = 3;
      for (let y = -body.h / 2 + 28; y < body.h / 2 - 8; y += 30) {
        ctx.beginPath();
        ctx.moveTo(-body.w / 2 + 12, y);
        ctx.lineTo(body.w / 2 - 12, y - 10);
        ctx.stroke();
      }
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-body.w / 2 + 4, -body.h / 2 + 3, body.w - 8, 8);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.fillRect(-body.w / 2 + 8, -body.h / 2 + 8, body.w - 16, 7);
    ctx.fillStyle = '#e0f2fe';
    for (const [x, y] of [[-body.w / 2 + 10, -body.h / 2 + 10], [body.w / 2 - 10, -body.h / 2 + 10], [-body.w / 2 + 10, body.h / 2 - 10], [body.w / 2 - 10, body.h / 2 - 10]]) {
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
    }
  } else if (body.type === 'plank') {
    const grad = ctx.createLinearGradient(0, -body.h / 2, 0, body.h / 2);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;
    roundedRect(ctx, -body.w / 2, -body.h / 2, body.w, body.h, 5);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(69,26,3,0.45)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-body.w / 2 + 8, i * 3);
      ctx.bezierCurveTo(-body.w / 4, i * 3 - 2, body.w / 4, i * 3 + 2, body.w / 2 - 8, i * 3);
      ctx.stroke();
    }
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.arc(-body.w / 2 + 12, 0, 3.5, 0, 7); ctx.arc(body.w / 2 - 12, 0, 3.5, 0, 7); ctx.fill();
  } else if (body.type === 'wheel') {
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(0, 0, body.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * -18, Math.sin(a) * -18); ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); ctx.stroke();
    }
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
  } else if (body.type === 'spring') {
    ctx.fillStyle = '#475569';
    roundedRect(ctx, -body.w / 2, -body.h / 2, body.w, body.h, 5); ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const x = -body.w / 2 + 8 + i * (body.w - 16) / 8;
      const y = i % 2 === 0 ? -body.h / 2 - 8 : body.h / 2 + 2;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (body.type === 'rocket') {
    if (state.running) {
      const flame = 22 + Math.sin(state.time * 36 + body.id) * 7;
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.moveTo(-body.w / 2, -8); ctx.lineTo(-body.w / 2 - flame, 0); ctx.lineTo(-body.w / 2, 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.moveTo(-body.w / 2, -4); ctx.lineTo(-body.w / 2 - flame * 0.55, 0); ctx.lineTo(-body.w / 2, 4); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e2e8f0';
    roundedRect(ctx, -body.w / 2, -body.h / 2, body.w, body.h, 14); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.moveTo(body.w / 2 - 4, -body.h / 2); ctx.lineTo(body.w / 2 + 16, 0); ctx.lineTo(body.w / 2 - 4, body.h / 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-body.w / 2 + 8, -body.h / 2); ctx.lineTo(-body.w / 2 - 8, -body.h / 2 - 13); ctx.lineTo(-body.w / 2 + 24, -body.h / 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-body.w / 2 + 8, body.h / 2); ctx.lineTo(-body.w / 2 - 8, body.h / 2 + 13); ctx.lineTo(-body.w / 2 + 24, body.h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(12, 0, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
  } else if (body.type === 'ball') {
    const grad = ctx.createRadialGradient(-6, -7, 2, 0, 0, body.r);
    grad.addColorStop(0, '#f8fafc'); grad.addColorStop(0.35, '#64748b'); grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, body.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.stroke();
  } else if (body.type === 'star') {
    ctx.rotate(Math.sin(state.time * 3 + body.id) * 0.18);
    ctx.shadowColor = '#facc15'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#facc15'; starPath(ctx, body.r + 4); ctx.fill();
    ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 2; ctx.stroke();
  }

  if (body.flash > 0) {
    ctx.globalAlpha = Math.min(0.55, body.flash * 3);
    ctx.fillStyle = '#ffffff';
    if (body.r) { ctx.beginPath(); ctx.arc(0, 0, body.r, 0, 7); ctx.fill(); }
    else ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
  }
  ctx.restore();
}

function drawPins(ctx, state) {
  ctx.strokeStyle = 'rgba(226,232,240,0.8)';
  ctx.lineWidth = 3;
  for (const pin of state.pins) {
    const a = localToWorld(pin.a, pin.localA);
    const b = localToWorld(pin.b, pin.localB);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(a.x, a.y, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(a.x, a.y, 2, 0, 7); ctx.fill();
  }
  if (state.boltStart) {
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(state.boltStart.point.x, state.boltStart.point.y, 12, 0, 7); ctx.stroke();
  }
}

function drawGhost(ctx, state) {
  const mouse = state.mouse;
  if (!mouse || mouse.y <= VIEW.toolbar || state.shotMode) {
    if (!state.shotMode || state.shot !== 'start') return;
  }
  if (state.tool === 'launch' && state.aim) {
    const { start, current } = state.aim;
    ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(current.x, current.y); ctx.stroke();
    ctx.fillStyle = '#fda4af';
    for (let i = 1; i <= 8; i++) {
      const t = i * 0.09;
      const vx = (current.x - start.x) * 4, vy = (current.y - start.y) * 4;
      ctx.beginPath(); ctx.arc(start.x + vx * t, start.y + vy * t + 0.5 * state.gravity * t * t, 3, 0, 7); ctx.fill();
    }
    return;
  }
  if (!PART_SIZES[state.tool]) return;
  const size = PART_SIZES[state.tool];
  const ghost = {
    type: state.tool,
    x: Math.round(mouse.x / 10) * 10,
    y: Math.round(mouse.y / 10) * 10,
    angle: state.ghostAngle || 0,
    w: size.w || size.r * 2,
    h: size.h || size.r * 2,
    r: size.r || 0,
    static: false,
    flash: 0,
    id: 9999,
  };
  ctx.save(); ctx.globalAlpha = 0.62; drawBody(ctx, ghost, state); ctx.restore();
}

function drawToolIcon(ctx, tool, x, y) {
  ctx.save(); ctx.translate(x, y);
  if (tool === 'block') { ctx.fillStyle = '#38bdf8'; ctx.fillRect(-11, -11, 22, 22); ctx.strokeStyle = '#e0f2fe'; ctx.strokeRect(-11, -11, 22, 22); }
  else if (tool === 'plank') { ctx.fillStyle = '#f59e0b'; ctx.fillRect(-18, -5, 36, 10); }
  else if (tool === 'wheel') { ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.stroke(); ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill(); }
  else if (tool === 'spring') { ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-16, 7); ctx.lineTo(-9, -7); ctx.lineTo(-2, 7); ctx.lineTo(5, -7); ctx.lineTo(12, 7); ctx.lineTo(17, -3); ctx.stroke(); }
  else if (tool === 'rocket') { ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-15, -6, 24, 12); ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(9, -6); ctx.lineTo(19, 0); ctx.lineTo(9, 6); ctx.fill(); }
  else if (tool === 'launch') { ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(5, -2, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#fda4af'; ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(2, -4); ctx.stroke(); }
  else if (tool === 'bolt') { ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(-7, 0, 5, 0, 7); ctx.arc(8, 0, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(8, 0); ctx.stroke(); }
  else if (tool === 'drag') { ctx.strokeStyle = '#a5f3fc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.stroke(); }
  else if (tool === 'erase') { ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(10, 10); ctx.moveTo(10, -10); ctx.lineTo(-10, 10); ctx.stroke(); }
  ctx.restore();
}

function drawButton(ctx, button, selected, labelOverride) {
  ctx.fillStyle = selected ? '#155e75' : 'rgba(15,23,42,0.92)';
  roundedRect(ctx, button.x, button.y, button.w, button.h, 8); ctx.fill();
  ctx.strokeStyle = selected ? '#67e8f9' : '#334155'; ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  if (button.kind === 'tool') {
    drawToolIcon(ctx, button.id, button.x + button.w / 2, button.y + 19);
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 45);
  } else {
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(labelOverride || button.label, button.x + button.w / 2, button.y + button.h / 2 + 4);
  }
}

function drawToolbar(ctx, state) {
  ctx.fillStyle = 'rgba(4,10,22,0.96)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.toolbar);
  ctx.fillStyle = '#67e8f9'; ctx.fillRect(0, VIEW.toolbar - 2, VIEW.width, 2);
  ctx.textAlign = 'left';
  ctx.font = '900 25px system-ui, sans-serif'; ctx.fillStyle = '#ecfeff';
  ctx.fillText('NEON', 18, 34);
  ctx.fillStyle = '#f9a8d4'; ctx.fillText('SANDBOX', 18, 62);
  ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = '#bae6fd';
  ctx.fillText(state.running ? 'PHYSICS RUNNING' : 'BUILD MODE', 18, 86);

  for (const button of TOOL_BUTTONS) drawButton(ctx, button, state.tool === button.id);
  for (const button of ACTION_BUTTONS) {
    const label = button.id === 'run' ? (state.running ? 'PAUSE' : 'RUN') : button.id === 'gravity' ? GRAVITY_MODES[state.gravityIndex].label : button.label;
    drawButton(ctx, button, button.id === 'run' && state.running, label);
  }

  ctx.fillStyle = 'rgba(15,23,42,0.94)';
  roundedRect(ctx, 958, 10, 304, 88, 10); ctx.fill();
  ctx.strokeStyle = '#475569'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.font = '800 12px system-ui, sans-serif'; ctx.fillStyle = '#fde68a';
  ctx.fillText('CHALLENGE: KNOCK STARS DOWN', 974, 32);
  ctx.font = '900 24px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('SCORE ' + Math.floor(state.score), 974, 64);
  ctx.font = '800 14px system-ui, sans-serif'; ctx.fillStyle = '#facc15';
  ctx.fillText('STARS ' + state.starsCollected + '/' + state.totalStars, 1120, 64);
  ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1';
  let message = state.message || '';
  while (message.length > 4 && ctx.measureText(message).width > 276) message = message.slice(0, -2);
  if (message !== (state.message || '')) message = message.trimEnd() + '…';
  ctx.fillText(message, 974, 86);
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(2,6,16,0.88)';
  ctx.fillRect(0, VIEW.height - 34, VIEW.width, 34);
  ctx.textAlign = 'center'; ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = '#e2e8f0';
  const tool = TOOL_BUTTONS.find((item) => item.id === state.tool);
  ctx.fillText((tool ? tool.hint : '') + '   |   Space run/pause · R rotate · G gravity · Drag parts to throw', VIEW.width / 2, VIEW.height - 12);
}

export function drawScene(ctx, state) {
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  drawBackground(ctx, state);
  drawPins(ctx, state);
  for (const body of state.bodies) drawBody(ctx, body, state);
  drawGhost(ctx, state);
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / (particle.maxLife || 1));
    ctx.fillStyle = particle.color;
    ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.size || 3, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawToolbar(ctx, state);
  drawHelp(ctx, state);
  if (state.banner) {
    ctx.save(); ctx.textAlign = 'center';
    ctx.font = '900 58px system-ui, sans-serif';
    ctx.shadowColor = '#f472b6'; ctx.shadowBlur = 22; ctx.fillStyle = '#fff';
    ctx.fillText(state.banner, VIEW.width / 2, 250);
    ctx.restore();
  }
}
