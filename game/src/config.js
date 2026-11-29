// Tunables shared by every module: the logical screen, the floor, the walls, the match rules and
// the feel numbers (input buffer, damage scaling, meter gain). Nothing here changes at run time.

/** The logical canvas; the page scales it to fit the window and letterboxes the rest. */
export const VIEW = { width: 1280, height: 800 };

/** Feet rest on this line; the stage paints its floor from here down. */
export const GROUND_Y = 688;

/** How far apart the two fighters' centres may stand, and the stage walls. */
export const WALL_LEFT = 70;
export const WALL_RIGHT = 1210;
export const PUSH_WIDTH = 66;

/** The fight camera: closest zoom, and the screen row the floor sits on. */
export const CAMERA = { maxZoom: 1.34, minZoom: 1, groundRow: 716 };

/** Fixed simulation step: the game logic counts frames at 60 per second. */
export const FPS = 60;
export const STEP = 1 / FPS;

export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

/** Frames a button press stays live so a move still comes out when pressed a little early. */
export const INPUT_BUFFER = 7;
/** Light + heavy pressed within this many frames of each other is a throw. */
export const THROW_WINDOW = 3;

/** Each hit after the first in a combo deals this much less, down to the floor. */
export const COMBO_SCALING = 0.12;
export const COMBO_FLOOR = 0.4;
export const COUNTER_BONUS = 1.2;

export const METER_MAX = 100;
export const METER_ON_HIT = 0.075;
export const METER_ON_BLOCK = 0.035;
export const METER_WHEN_HIT = 0.05;

/** Frames lying down after a knockdown and frames of invulnerable get-up. */
export const KNOCKDOWN_FRAMES = 34;
export const GETUP_FRAMES = 16;

/** Chip damage a blocked special or super still deals, as a fraction. */
export const CHIP = 0.12;

/** Keys for each player. P1 plays on the left of the keyboard, P2 on the arrows. */
export const KEYS = [
  { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], light: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'] },
  {
    up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    light: ['Comma', 'Numpad1', 'KeyK'], heavy: ['Period', 'Numpad2', 'KeyL'], special: ['Slash', 'Numpad3', 'Semicolon'],
  },
];

export const KEY_LABELS = [
  { move: 'W A S D', light: 'F', heavy: 'G', special: 'H' },
  { move: 'ARROWS', light: ', or K', heavy: '. or L', special: '/ or ;' },
];

export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Palatino Linotype", "Book Antiqua", serif';
