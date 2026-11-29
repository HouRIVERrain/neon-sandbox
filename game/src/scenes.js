// Preset constructions and deterministic screenshot scenes.
import { VIEW } from './config.js';
import { createBody, createPin } from './physics.js';

function add(state, body) {
  state.bodies.push(body);
  return body;
}

function addStar(state, x, y) {
  const star = add(state, createBody('star', x, y, { label: 'goal star' }));
  state.totalStars++;
  return star;
}

function addTower(state, baseX = 930, baseY = VIEW.floor) {
  for (let level = 0; level < 4; level++) {
    const y = baseY - 27 - level * 56;
    add(state, createBody('block', baseX - 58, y));
    add(state, createBody('block', baseX + 58, y));
    if (level < 3) add(state, createBody('plank', baseX, y - 37, { w: 176, h: 16 }));
  }
  add(state, createBody('block', baseX, baseY - 27 - 4 * 56));
  addStar(state, baseX, baseY - 92 - 4 * 56);
}

function addCar(state, x, y, withRocket = true) {
  const deck = add(state, createBody('plank', x, y, { w: 190, h: 20, label: 'car deck' }));
  const wheelA = add(state, createBody('wheel', x - 62, y + 34));
  const wheelB = add(state, createBody('wheel', x + 62, y + 34));
  state.pins.push(createPin(deck, wheelA, { x: x - 62, y: y + 34 }));
  state.pins.push(createPin(deck, wheelB, { x: x + 62, y: y + 34 }));
  add(state, createBody('block', x - 28, y - 34, { w: 58, h: 42, label: 'cargo crate' }));
  if (withRocket) {
    const rocket = add(state, createBody('rocket', x - 72, y - 28, { label: 'car rocket' }));
    state.pins.push(createPin(deck, rocket, { x: x - 72, y: y - 28 }));
  }
  return deck;
}

function addBridge(state) {
  const floor = VIEW.floor;
  add(state, createBody('block', 190, floor - 82, { w: 330, h: 164, static: true, label: 'left cliff' }));
  add(state, createBody('block', 1090, floor - 82, { w: 330, h: 164, static: true, label: 'right cliff' }));
  add(state, createBody('plank', 505, floor - 176, { w: 330, h: 18, angle: -0.025 }));
  add(state, createBody('plank', 780, floor - 184, { w: 330, h: 18, angle: 0.02 }));
  add(state, createBody('block', 640, floor - 118, { w: 56, h: 120, label: 'bridge pier' }));
  addStar(state, 640, floor - 232);
}

function addCatapult(state) {
  const floor = VIEW.floor;
  const base = add(state, createBody('plank', 250, floor - 58, { w: 210, h: 20, label: 'catapult base' }));
  const wheelA = add(state, createBody('wheel', 190, floor - 27));
  const wheelB = add(state, createBody('wheel', 312, floor - 27));
  state.pins.push(createPin(base, wheelA, { x: 190, y: floor - 27 }));
  state.pins.push(createPin(base, wheelB, { x: 312, y: floor - 27 }));
  const arm = add(state, createBody('plank', 286, floor - 112, { w: 190, h: 16, angle: -0.72, label: 'catapult arm' }));
  state.pins.push(createPin(base, arm, { x: 238, y: floor - 66 }));
  const ball = add(state, createBody('ball', 348, floor - 176, { label: 'catapult ball' }));
  state.pendingLaunch = { arm, ball };
}

export function clearScene(state) {
  state.bodies = [];
  state.pins = [];
  state.particles = [];
  state.score = 0;
  state.starsCollected = 0;
  state.totalStars = 0;
  state.pendingLaunch = null;
  state.boltStart = null;
}

export function loadPreset(state, name) {
  clearScene(state);
  state.running = false;
  state.banner = '';
  if (name === 'tower') {
    addTower(state, 900);
    add(state, createBody('spring', 430, VIEW.floor - 10));
    addCar(state, 245, VIEW.floor - 62, false);
    state.message = 'Tower loaded. Launch a cannonball or build a machine to knock the star down.';
  } else if (name === 'bridge') {
    addBridge(state);
    addCar(state, 205, VIEW.floor - 226, true);
    addTower(state, 1085, VIEW.floor - 164);
    state.message = 'Bridge loaded. Run physics and drive the rocket car across.';
  } else if (name === 'catapult') {
    addCatapult(state);
    addTower(state, 930);
    state.message = 'Catapult loaded. Press RUN to fling the ball.';
  } else if (name === 'car') {
    addCar(state, 250, VIEW.floor - 62, true);
    add(state, createBody('plank', 560, VIEW.floor - 42, { w: 260, h: 18, angle: -0.22, label: 'launch ramp' }));
    addTower(state, 980);
    addStar(state, 560, VIEW.floor - 150);
    state.message = 'Rocket car loaded. Press RUN and watch it climb the ramp.';
  } else {
    addTower(state, 960);
    addCar(state, 250, VIEW.floor - 62, true);
    add(state, createBody('spring', 560, VIEW.floor - 10));
    addStar(state, 560, VIEW.floor - 92);
    state.message = 'Build anything. Knock every gold star to the floor.';
  }
}

function burst(state, x, y, colors, count = 16) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * (90 + (i % 5) * 34),
      vy: Math.sin(angle) * (90 + (i % 4) * 28) - 70,
      life: 0.8,
      maxLife: 0.8,
      color: colors[i % colors.length],
      size: 3 + (i % 3),
    });
  }
}

export function loadScreenshotScene(state, shot) {
  if (shot === 'start') {
    clearScene(state);
    addBridge(state);
    addTower(state, 1085, VIEW.floor - 164);
    addCar(state, 205, VIEW.floor - 226, true);
    add(state, createBody('spring', 640, VIEW.floor - 10));
    addStar(state, 640, VIEW.floor - 92);
    state.running = false;
    state.tool = 'plank';
    state.ghostAngle = -0.18;
    state.mouse = { x: 640, y: 300 };
    state.banner = '';
    state.message = 'Plank selected. Click to place it, then RUN.';
    return;
  }
  if (shot === 'play') {
    loadPreset(state, 'catapult');
    state.running = true;
    state.tool = 'launch';
    state.score = 420;
    state.banner = 'IMPACT!';
    const towerBodies = state.bodies.filter((body) => body.x > 800 && body.type !== 'star');
    towerBodies.forEach((body, index) => {
      if (index % 3 === 0) { body.angle += 0.28; body.vx -= 80; body.va -= 1.4; }
      if (index % 4 === 1) { body.y -= 18; body.vy -= 80; }
    });
    add(state, createBody('ball', 690, 300, { vx: 520, vy: -80, label: 'flying cannonball' }));
    for (let i = 1; i <= 7; i++) {
      state.particles.push({ x: 690 - i * 34, y: 300 + i * 7, vx: 0, vy: 0, life: 0.7, maxLife: 0.7, color: '#fda4af', size: 4 });
    }
    add(state, createBody('plank', 790, 410, { angle: 0.62, vx: -120, vy: -160, va: 2.2, label: 'falling plank' }));
    burst(state, 900, 390, ['#fda4af', '#fde68a', '#67e8f9'], 22);
    state.message = 'Ball mid-flight; tower collapsing.';
    return;
  }
  loadPreset(state, 'bridge');
  state.running = true;
  state.tool = 'drag';
  state.score = 1250;
  state.starsCollected = state.totalStars;
  state.bodies.filter((body) => body.type === 'star').forEach((body) => { body.collected = true; });
  const carDeck = state.bodies.find((body) => body.label === 'car deck');
  if (carDeck) {
    const dx = 520;
    for (const body of state.bodies) {
      if (body.label === 'car deck' || body.label === 'cargo crate' || body.label === 'car rocket' || body.type === 'wheel') body.x += dx;
    }
  }
  add(state, createBody('block', 600, VIEW.floor - 27, { angle: 0.18, label: 'fallen tower block' }));
  add(state, createBody('plank', 690, VIEW.floor - 18, { angle: -0.12, label: 'fallen tower plank' }));
  burst(state, 640, 260, ['#facc15', '#67e8f9', '#f9a8d4', '#86efac'], 34);
  state.banner = 'CHALLENGE COMPLETE';
  state.message = 'Rocket car crossed; all stars collected.';
}
