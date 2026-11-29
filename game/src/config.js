// Shared dimensions, tools and button layout for Neon Sandbox.
export const VIEW = { width: 1280, height: 720, floor: 652, toolbar: 108, left: 18, right: 1262 };

export const TOOLS = [
  { id: 'block', label: 'Block', key: '1', hint: 'Place a sturdy crate' },
  { id: 'plank', label: 'Plank', key: '2', hint: 'Place a bridge plank; R rotates' },
  { id: 'wheel', label: 'Wheel', key: '3', hint: 'Place a rolling wheel' },
  { id: 'spring', label: 'Spring', key: '4', hint: 'Place a bouncy spring pad' },
  { id: 'rocket', label: 'Rocket', key: '5', hint: 'Place a thrusting rocket' },
  { id: 'launch', label: 'Launch', key: '6', hint: 'Drag and release to fire a cannonball' },
  { id: 'bolt', label: 'Bolt', key: '7', hint: 'Click two parts to pin them together' },
  { id: 'drag', label: 'Drag', key: '8', hint: 'Grab and throw a part' },
  { id: 'erase', label: 'Erase', key: '9', hint: 'Click a part to remove it' },
];

export const TOOL_BUTTONS = TOOLS.map((tool, index) => ({
  ...tool,
  kind: 'tool',
  x: 214 + index * 82,
  y: 10,
  w: 76,
  h: 52,
}));

export const ACTION_BUTTONS = [
  { id: 'run', label: 'RUN', kind: 'action', x: 214, y: 70, w: 82, h: 30 },
  { id: 'tower', label: 'Tower', kind: 'preset', x: 304, y: 70, w: 82, h: 30 },
  { id: 'bridge', label: 'Bridge', kind: 'preset', x: 394, y: 70, w: 82, h: 30 },
  { id: 'catapult', label: 'Catapult', kind: 'preset', x: 484, y: 70, w: 96, h: 30 },
  { id: 'car', label: 'Rocket car', kind: 'preset', x: 588, y: 70, w: 104, h: 30 },
  { id: 'gravity', label: 'Gravity', kind: 'action', x: 700, y: 70, w: 96, h: 30 },
  { id: 'clear', label: 'Clear', kind: 'action', x: 804, y: 70, w: 76, h: 30 },
];

export const GRAVITY_MODES = [
  { id: 'earth', label: 'Earth', value: 920 },
  { id: 'moon', label: 'Moon', value: 260 },
  { id: 'zero', label: 'Zero-G', value: 0 },
];

export const PART_SIZES = {
  block: { w: 54, h: 54, mass: 2.4 },
  plank: { w: 154, h: 18, mass: 1.7 },
  wheel: { r: 27, mass: 1.1 },
  spring: { w: 88, h: 20, mass: 1.4 },
  rocket: { w: 76, h: 30, mass: 1.5 },
  ball: { r: 17, mass: 3.2 },
  star: { r: 19, mass: 0.7 },
};
