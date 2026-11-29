// Keyboard and mouse in, pads out. A pad is what a fighter reads each frame: which directions and
// buttons are held, and how many frames ago each button was pressed (the input buffer). The
// keyboard fills one pad per player; the CPU fills its pad the same way, so the fighter code never
// knows who is playing it.
import { INPUT_BUFFER, KEYS } from './config.js';

const BUTTONS = ['light', 'heavy', 'special', 'up', 'left', 'right'];
const NEVER = 9999;
/** Two taps of a direction within this many frames is a dash. */
const DASH_WINDOW = 12;

/** A fresh pad: nothing held, every button pressed "never". */
export function createPad() {
  const pad = {
    held: { left: false, right: false, up: false, down: false, light: false, heavy: false, special: false },
    age: { light: NEVER, heavy: NEVER, special: NEVER, up: NEVER, left: NEVER, right: NEVER },
    /** 'left' or 'right' when that direction was just double-tapped; the fighter clears it. */
    dash: null,
    press(button) {
      if (!(button in pad.age)) return;
      if ((button === 'left' || button === 'right') && pad.age[button] > 0 && pad.age[button] <= DASH_WINDOW) pad.dash = button;
      pad.age[button] = 0;
    },
    /** Called once per simulation frame, after the fighter has read the pad. */
    tick() {
      for (const button of BUTTONS) if (pad.age[button] < NEVER) pad.age[button] += 1;
    },
    /** True when the button was pressed within the buffer and not yet used. */
    buffered(button, window = INPUT_BUFFER) {
      return pad.age[button] <= window;
    },
    consume(button) {
      pad.age[button] = NEVER;
    },
    clear() {
      for (const key of Object.keys(pad.held)) pad.held[key] = false;
      for (const button of BUTTONS) pad.age[button] = NEVER;
      pad.dash = null;
    },
  };
  return pad;
}

/** Listens to the page: held keys, keys pressed since the last poll, and mouse clicks on the canvas. */
export function createKeyboard(canvas, toLogical) {
  const held = new Set();
  const pressed = [];
  const clicks = [];
  const mouse = { x: -1, y: -1 };
  const gameKeys = new Set(KEYS.flatMap((keys) => Object.values(keys).flat()).concat(['Space', 'Tab', 'Enter', 'Escape']));
  window.addEventListener('keydown', (event) => {
    if (gameKeys.has(event.code)) event.preventDefault();
    if (!event.repeat) pressed.push(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (event) => Object.assign(mouse, toLogical(event)));
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    clicks.push({ ...toLogical(event), button: event.button });
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return {
    held,
    mouse,
    /** Keys and clicks since the last call; the menus read these once per frame. */
    drain() {
      const out = { keys: pressed.splice(0), clicks: clicks.splice(0) };
      return out;
    },
  };
}

/** Copy the keyboard's state for player `index` into `pad`; `keys` are this frame's new presses. */
export function feedPadFromKeyboard(pad, index, held, keys) {
  const map = KEYS[index];
  for (const action of Object.keys(map)) pad.held[action] = map[action].some((code) => held.has(code));
  for (const code of keys) {
    for (const action of BUTTONS) if (map[action].includes(code)) pad.press(action);
  }
}

/** Which player (0, 1) a menu key belongs to, and what it means: left, right, up, down, ok, back. */
export function menuAction(code) {
  for (let index = 0; index < KEYS.length; index += 1) {
    const map = KEYS[index];
    for (const action of ['left', 'right', 'up', 'down']) if (map[action].includes(code)) return { player: index, action };
    if (map.light.includes(code)) return { player: index, action: 'ok' };
    if (map.heavy.includes(code)) return { player: index, action: 'back' };
  }
  if (code === 'Enter' || code === 'Space') return { player: -1, action: 'ok' };
  if (code === 'Escape') return { player: -1, action: 'back' };
  return null;
}
