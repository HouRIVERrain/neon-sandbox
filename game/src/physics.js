// A compact rigid-body engine for rectangles, circles, impacts and pin joints.
import { PART_SIZES, VIEW } from './config.js';

let nextId = 1;

export function createBody(type, x, y, options = {}) {
  const size = PART_SIZES[type] || PART_SIZES.block;
  const body = {
    id: nextId++,
    type,
    x, y,
    vx: options.vx || 0,
    vy: options.vy || 0,
    angle: options.angle || 0,
    va: options.va || 0,
    w: options.w || size.w || (size.r ? size.r * 2 : 40),
    h: options.h || size.h || (size.r ? size.r * 2 : 40),
    r: options.r || size.r || 0,
    mass: options.mass || size.mass || 1,
    restitution: options.restitution ?? (type === 'spring' ? 0.95 : type === 'ball' ? 0.42 : 0.18),
    friction: options.friction ?? (type === 'wheel' ? 0.35 : 0.62),
    static: Boolean(options.static),
    age: 0,
    flash: 0,
    collected: false,
    label: options.label || type,
  };
  body.invMass = body.static ? 0 : 1 / body.mass;
  const inertia = body.r
    ? 0.5 * body.mass * body.r * body.r
    : body.mass * (body.w * body.w + body.h * body.h) / 12;
  body.invInertia = body.static ? 0 : 1 / Math.max(1, inertia);
  return body;
}

export function createPin(a, b, worldPoint) {
  return {
    a,
    b,
    localA: worldToLocal(a, worldPoint),
    localB: worldToLocal(b, worldPoint),
    stiffness: 0.82,
  };
}

export function worldToLocal(body, point) {
  const dx = point.x - body.x, dy = point.y - body.y;
  const c = Math.cos(-body.angle), s = Math.sin(-body.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

export function localToWorld(body, point) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  return { x: body.x + point.x * c - point.y * s, y: body.y + point.x * s + point.y * c };
}

function pointVelocity(body, point) {
  const rx = point.x - body.x, ry = point.y - body.y;
  return { x: body.vx - body.va * ry, y: body.vy + body.va * rx };
}

function applyImpulse(body, impulse, point) {
  if (body.invMass === 0) return;
  body.vx += impulse.x * body.invMass;
  body.vy += impulse.y * body.invMass;
  const rx = point.x - body.x, ry = point.y - body.y;
  body.va += (rx * impulse.y - ry * impulse.x) * body.invInertia;
}

function corners(body) {
  const hw = body.w / 2, hh = body.h / 2;
  return [
    { x: -hw, y: -hh }, { x: hw, y: -hh }, { x: hw, y: hh }, { x: -hw, y: hh },
  ].map((point) => localToWorld(body, point));
}

function project(points, axis) {
  let min = Infinity, max = -Infinity;
  for (const point of points) {
    const value = point.x * axis.x + point.y * axis.y;
    min = Math.min(min, value); max = Math.max(max, value);
  }
  return { min, max };
}

function pointInRect(point, body) {
  const local = worldToLocal(body, point);
  return Math.abs(local.x) <= body.w / 2 && Math.abs(local.y) <= body.h / 2;
}

function collideCircleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const overlap = a.r + b.r - distance;
  if (overlap <= 0) return null;
  const normal = distance > 0.001 ? { x: dx / distance, y: dy / distance } : { x: 1, y: 0 };
  return { normal, overlap, point: { x: a.x + normal.x * a.r, y: a.y + normal.y * a.r } };
}

function collideCircleRect(circle, rect, flip) {
  const local = worldToLocal(rect, circle);
  const clamped = {
    x: Math.max(-rect.w / 2, Math.min(rect.w / 2, local.x)),
    y: Math.max(-rect.h / 2, Math.min(rect.h / 2, local.y)),
  };
  let normalLocal;
  let overlap;
  let contactLocal = clamped;
  if (clamped.x === local.x && clamped.y === local.y) {
    const distances = [
      { value: rect.w / 2 - local.x, normal: { x: 1, y: 0 } },
      { value: local.x + rect.w / 2, normal: { x: -1, y: 0 } },
      { value: rect.h / 2 - local.y, normal: { x: 0, y: 1 } },
      { value: local.y + rect.h / 2, normal: { x: 0, y: -1 } },
    ].sort((a, b) => a.value - b.value);
    normalLocal = distances[0].normal;
    overlap = circle.r + distances[0].value;
    contactLocal = { x: local.x + normalLocal.x * distances[0].value, y: local.y + normalLocal.y * distances[0].value };
  } else {
    const dx = local.x - clamped.x, dy = local.y - clamped.y;
    const distance = Math.hypot(dx, dy);
    overlap = circle.r - distance;
    if (overlap <= 0) return null;
    normalLocal = { x: dx / distance, y: dy / distance };
  }
  const c = Math.cos(rect.angle), s = Math.sin(rect.angle);
  let normal = { x: normalLocal.x * c - normalLocal.y * s, y: normalLocal.x * s + normalLocal.y * c };
  if (flip) normal = { x: -normal.x, y: -normal.y };
  return { normal, overlap, point: localToWorld(rect, contactLocal) };
}

function collideRectRect(a, b) {
  const pointsA = corners(a), pointsB = corners(b);
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle), s = Math.sin(body.angle);
    axes.push({ x: c, y: s }, { x: -s, y: c });
  }
  let best = null;
  for (const axis of axes) {
    const pa = project(pointsA, axis), pb = project(pointsB, axis);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (!best || overlap < best.overlap) best = { normal: axis, overlap };
  }
  const centerDelta = { x: b.x - a.x, y: b.y - a.y };
  if (centerDelta.x * best.normal.x + centerDelta.y * best.normal.y < 0) {
    best.normal = { x: -best.normal.x, y: -best.normal.y };
  }
  const inside = [
    ...pointsA.filter((point) => pointInRect(point, b)),
    ...pointsB.filter((point) => pointInRect(point, a)),
  ];
  const point = inside.length
    ? inside.reduce((sum, p) => ({ x: sum.x + p.x / inside.length, y: sum.y + p.y / inside.length }), { x: 0, y: 0 })
    : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return { ...best, point };
}

function findCollision(a, b) {
  if (a.r && b.r) return collideCircleCircle(a, b);
  if (a.r && !b.r) return collideCircleRect(a, b, true);
  if (!a.r && b.r) return collideCircleRect(b, a, false);
  return collideRectRect(a, b);
}

function solveCollision(a, b, hit, events) {
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum === 0) return;
  const va = pointVelocity(a, hit.point), vb = pointVelocity(b, hit.point);
  const relative = { x: vb.x - va.x, y: vb.y - va.y };
  const normalSpeed = relative.x * hit.normal.x + relative.y * hit.normal.y;
  const springBoost = a.type === 'spring' || b.type === 'spring' ? 1.18 : 1;
  const restitution = Math.max(a.restitution, b.restitution) * springBoost;
  let impulseMagnitude = 0;
  if (normalSpeed < 0) {
    impulseMagnitude = -(1 + (normalSpeed < -90 ? restitution : 0)) * normalSpeed / invMassSum;
    const impulse = { x: hit.normal.x * impulseMagnitude, y: hit.normal.y * impulseMagnitude };
    applyImpulse(a, { x: -impulse.x, y: -impulse.y }, hit.point);
    applyImpulse(b, impulse, hit.point);
    const tangent = { x: -hit.normal.y, y: hit.normal.x };
    const tangentSpeed = relative.x * tangent.x + relative.y * tangent.y;
    const friction = Math.sqrt(a.friction * b.friction);
    const frictionImpulse = Math.max(-impulseMagnitude * friction, Math.min(impulseMagnitude * friction, -tangentSpeed / invMassSum));
    applyImpulse(a, { x: -tangent.x * frictionImpulse, y: -tangent.y * frictionImpulse }, hit.point);
    applyImpulse(b, { x: tangent.x * frictionImpulse, y: tangent.y * frictionImpulse }, hit.point);
    if (impulseMagnitude > 90) events.push({ x: hit.point.x, y: hit.point.y, strength: impulseMagnitude, a, b });
  }
  const correction = Math.max(0, hit.overlap - 0.4) * 0.72 / invMassSum;
  a.x -= hit.normal.x * correction * a.invMass;
  a.y -= hit.normal.y * correction * a.invMass;
  b.x += hit.normal.x * correction * b.invMass;
  b.y += hit.normal.y * correction * b.invMass;
}

function solveBounds(body, events) {
  if (body.static) return;
  const points = body.r
    ? [{ x: body.x, y: body.y + body.r }, { x: body.x - body.r, y: body.y }, { x: body.x + body.r, y: body.y }]
    : corners(body);
  const lowest = Math.max(...points.map((point) => point.y));
  if (lowest > VIEW.floor) {
    const contact = points.reduce((best, point) => point.y > best.y ? point : best, points[0]);
    const before = body.vy;
    body.y -= lowest - VIEW.floor;
    if (body.vy > 0) body.vy = body.vy > 120 ? -body.vy * body.restitution : 0;
    body.vx *= body.type === 'wheel' ? 0.995 : 0.86;
    body.va *= 0.82;
    if (before > 150) events.push({ x: contact.x, y: VIEW.floor, strength: before * body.mass, a: body, b: null });
  }
  const leftmost = Math.min(...points.map((point) => point.x));
  const rightmost = Math.max(...points.map((point) => point.x));
  if (leftmost < VIEW.left) { body.x += VIEW.left - leftmost; body.vx = Math.abs(body.vx) * 0.45; }
  if (rightmost > VIEW.right) { body.x -= rightmost - VIEW.right; body.vx = -Math.abs(body.vx) * 0.45; }
  if (body.y < VIEW.toolbar + 28) { body.y = VIEW.toolbar + 28; body.vy = Math.max(0, body.vy); }
}

function solvePin(pin) {
  const pointA = localToWorld(pin.a, pin.localA);
  const pointB = localToWorld(pin.b, pin.localB);
  const error = { x: pointB.x - pointA.x, y: pointB.y - pointA.y };
  const invMassSum = pin.a.invMass + pin.b.invMass;
  if (invMassSum === 0) return;
  const correction = pin.stiffness / invMassSum;
  pin.a.x += error.x * correction * pin.a.invMass;
  pin.a.y += error.y * correction * pin.a.invMass;
  pin.b.x -= error.x * correction * pin.b.invMass;
  pin.b.y -= error.y * correction * pin.b.invMass;
  const va = pointVelocity(pin.a, pointA), vb = pointVelocity(pin.b, pointB);
  const impulse = { x: (vb.x - va.x) * 0.32 / invMassSum, y: (vb.y - va.y) * 0.32 / invMassSum };
  applyImpulse(pin.a, impulse, pointA);
  applyImpulse(pin.b, { x: -impulse.x, y: -impulse.y }, pointB);
}

export function stepPhysics(state, dt) {
  const events = [];
  const substeps = 4;
  const step = dt / substeps;
  for (let s = 0; s < substeps; s++) {
    for (const body of state.bodies) {
      if (body.static || body.collected) continue;
      body.age += step;
      body.flash = Math.max(0, body.flash - step);
      body.vy += state.gravity * step;
      if (body.type === 'rocket' && state.running) {
        const thrust = 760;
        body.vx += Math.cos(body.angle) * thrust * step;
        body.vy += Math.sin(body.angle) * thrust * step;
      }
      body.vx *= Math.pow(0.12, step);
      body.vy *= Math.pow(0.55, step);
      body.va *= Math.pow(0.18, step);
      body.x += body.vx * step;
      body.y += body.vy * step;
      body.angle += body.va * step;
    }
    for (let i = 0; i < state.bodies.length; i++) {
      for (let j = i + 1; j < state.bodies.length; j++) {
        const a = state.bodies[i], b = state.bodies[j];
        if (a.collected || b.collected || (a.static && b.static)) continue;
        const broad = Math.hypot(a.x - b.x, a.y - b.y);
        const reach = (a.r || Math.hypot(a.w, a.h) / 2) + (b.r || Math.hypot(b.w, b.h) / 2);
        if (broad > reach + 4) continue;
        const hit = findCollision(a, b);
        if (hit) solveCollision(a, b, hit, events);
      }
    }
    for (const body of state.bodies) solveBounds(body, events);
    for (let iteration = 0; iteration < 3; iteration++) {
      for (const pin of state.pins) solvePin(pin);
    }
  }
  return events;
}

export function bodyAtPoint(bodies, point) {
  for (let i = bodies.length - 1; i >= 0; i--) {
    const body = bodies[i];
    if (body.collected) continue;
    if (body.r && Math.hypot(point.x - body.x, point.y - body.y) <= body.r + 5) return body;
    if (!body.r && pointInRect(point, body)) return body;
  }
  return null;
}
