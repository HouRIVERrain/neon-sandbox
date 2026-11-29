// Neon Sandbox: build a machine, run the physics, and knock every star down.
import { GRAVITY_MODES, VIEW } from './config.js';
import { createBody, createPin, stepPhysics } from './physics.js';
import { clearScene, loadPreset, loadScreenshotScene } from './scenes.js';
import { drawScene } from './render.js';
import { bindInput } from './input.js';
import { sfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = (Number(params.get('seed') || 1) >>> 0) || 1;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const state = {
  bodies: [],
  pins: [],
  particles: [],
  tool: 'block',
  running: false,
  gravityIndex: 0,
  gravity: GRAVITY_MODES[0].value,
  score: 0,
  starsCollected: 0,
  totalStars: 0,
  message: 'Choose a part, build a structure, then press RUN.',
  banner: '',
  bannerTime: 0,
  mouse: { x: 640, y: 320 },
  ghostAngle: 0,
  aim: null,
  drag: null,
  boltStart: null,
  pendingLaunch: null,
  time: 0,
  shake: 0,
  lastThud: 0,
  shotMode: Boolean(shot),
  shot,
};

function setMessage(message) {
  state.message = message;
  statusEl.textContent = message;
}

function burst(x, y, colors, count = 12, speed = 220) {
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const velocity = speed * (0.35 + rand() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 70,
      life: 0.45 + rand() * 0.4,
      maxLife: 0.85,
      color: colors[i % colors.length],
      size: 2 + rand() * 3,
    });
  }
}

function setRunning(running) {
  state.running = running;
  if (running && state.pendingLaunch) {
    state.pendingLaunch.arm.va = -6.8;
    state.pendingLaunch.ball.vx = 590;
    state.pendingLaunch.ball.vy = -440;
    state.pendingLaunch = null;
    sfx.launch();
  }
  setMessage(running ? 'Physics running. Drag parts, launch balls, or pause to rebuild.' : 'Build mode. Place parts, then press RUN.');
}

const actions = {
  unlockAudio,
  setMessage,
  selectTool(tool) {
    state.tool = tool;
    state.boltStart = null;
    setMessage(tool === 'launch' ? 'Drag in the arena and release to fire.' : tool[0].toUpperCase() + tool.slice(1) + ' selected.');
  },
  placePart(type, point, angle) {
    const body = createBody(type, point.x, Math.min(point.y, VIEW.floor - 20), { angle });
    state.bodies.push(body);
    burst(point.x, point.y, ['#67e8f9', '#fde68a'], 5, 90);
    sfx.place();
    setMessage(type[0].toUpperCase() + type.slice(1) + ' placed. Press RUN when your machine is ready.');
  },
  launchBall(point, vx, vy) {
    const speed = Math.hypot(vx, vy);
    const cap = speed > 980 ? 980 / speed : 1;
    state.bodies.push(createBody('ball', point.x, point.y, { vx: vx * cap, vy: vy * cap, label: 'launched cannonball' }));
    setRunning(true);
    sfx.launch();
    setMessage('Cannonball away.');
  },
  addPin(a, b, point) {
    state.pins.push(createPin(a, b, point));
    sfx.bolt();
    setMessage('Parts bolted together.');
  },
  removeBody(body) {
    state.bodies = state.bodies.filter((item) => item !== body);
    state.pins = state.pins.filter((pin) => pin.a !== body && pin.b !== body);
    if (body.type === 'star' && !body.collected) state.totalStars = Math.max(0, state.totalStars - 1);
    sfx.erase();
    setMessage('Part removed.');
  },
  toggleRunning() {
    setRunning(!state.running);
  },
  cycleGravity() {
    state.gravityIndex = (state.gravityIndex + 1) % GRAVITY_MODES.length;
    state.gravity = GRAVITY_MODES[state.gravityIndex].value;
    setMessage('Gravity: ' + GRAVITY_MODES[state.gravityIndex].label + '.');
  },
  runAction(button) {
    if (button.id === 'run') setRunning(!state.running);
    else if (button.id === 'gravity') actions.cycleGravity();
    else if (button.id === 'clear') {
      clearScene(state);
      state.running = false;
      setMessage('Arena cleared. Build something new.');
    } else if (button.kind === 'preset') {
      loadPreset(state, button.id);
      setMessage(state.message);
    }
  },
};

function updateParticles(dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 520 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function update(dt) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 24);
  if (state.bannerTime > 0) {
    state.bannerTime -= dt;
    if (state.bannerTime <= 0 && state.banner !== 'CHALLENGE COMPLETE') state.banner = '';
  }
  updateParticles(dt);
  if (!state.running) return;

  if (state.drag) {
    const body = state.drag.body;
    body.vx += (state.drag.target.x - body.x) * 22 * dt;
    body.vy += (state.drag.target.y - body.y) * 22 * dt;
    body.vx *= Math.pow(0.02, dt);
    body.vy *= Math.pow(0.02, dt);
  }

  const events = stepPhysics(state, dt);
  for (const event of events) {
    state.score += Math.min(35, event.strength / 55);
    state.shake = Math.min(9, state.shake + event.strength / 900);
    if (event.a) event.a.flash = 0.12;
    if (event.b) event.b.flash = 0.12;
    burst(event.x, event.y, ['#fda4af', '#fde68a', '#e2e8f0'], Math.min(10, 3 + Math.floor(event.strength / 250)), 180);
    if (event.strength > 260 && state.time - state.lastThud > 0.12) {
      state.lastThud = state.time;
      sfx.thud(event.strength);
    }
  }

  for (const body of state.bodies) {
    if (body.type === 'rocket') {
      const tailX = body.x - Math.cos(body.angle) * 48;
      const tailY = body.y - Math.sin(body.angle) * 48;
      state.particles.push({
        x: tailX, y: tailY,
        vx: -Math.cos(body.angle) * 130 + (rand() - 0.5) * 40,
        vy: -Math.sin(body.angle) * 130 + (rand() - 0.5) * 40,
        life: 0.32, maxLife: 0.32, color: rand() > 0.5 ? '#fb923c' : '#fde68a', size: 3,
      });
    }
    if (body.type === 'star' && !body.collected && body.y >= VIEW.floor - body.r - 3) {
      body.collected = true;
      state.starsCollected++;
      state.score += 250;
      burst(body.x, body.y, ['#facc15', '#fef9c3', '#67e8f9'], 22, 260);
      sfx.collect();
      if (state.starsCollected >= state.totalStars && state.totalStars > 0) {
        state.banner = 'CHALLENGE COMPLETE';
        state.bannerTime = 999;
        setMessage('Challenge complete. Keep building or load another preset.');
      } else {
        setMessage('Star collected: ' + state.starsCollected + ' of ' + state.totalStars + '.');
      }
    }
  }
}

if (shot) {
  loadScreenshotScene(state, shot);
  setMessage(state.message);
} else {
  loadPreset(state, 'showcase');
  setMessage(state.message);
}
bindInput(canvas, state, actions);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (state.shotMode) state.time += 1 / 60;
  else update(dt);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
