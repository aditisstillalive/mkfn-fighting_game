// One fighter's body and state machine: walking, jumping, crouching, blocking, attacking (with the
// input buffer and hit-confirm cancels), hitstun, knockdown and get-up, plus its physics against
// the floor and the walls. It reads its pad and never draws; combat.js decides what hits.
import { GETUP_FRAMES, GROUND_Y, KNOCKDOWN_FRAMES, METER_MAX, PUSH_WIDTH, THROW_WINDOW, WALL_LEFT, WALL_RIGHT } from './config.js';
import { moveTotal } from './roster.js';

const GRAVITY = 0.9;
const FRICTION = 0.8;

/** Which moves a connected (hit or blocked) move may cancel into during its active or recovery frames. */
// Super is checked first, so Heavy + Special pressed together never cancels into a plain heavy.
// A move may list its own `cancels` instead (Undertow lists none: its wave lands too late to follow).
// Every route listed combos on hit; the frame data is tuned so the hitstun outlasts the next startup.
const CANCELS = { light: ['super', 'heavy', 'special'], low: ['super', 'heavy', 'special'], heavy: ['super', 'special'], special: ['super'] };

/** Total standing height from the fighter's proportions. */
export function standingHeight(def) {
  const b = def.body;
  return b.thigh + b.shin + b.torso + b.neck + b.head * 2;
}

export function createFighter(def, side, pad) {
  const fighter = {
    def,
    side,
    pad,
    height: standingHeight(def),
    stats: { hits: 0, maxCombo: 0, blocked: 0, damage: 0, perfect: true },
  };
  resetFighter(fighter, side === 0 ? 420 : 860);
  return fighter;
}

/** Back to the start of a round at `x`: full health, standing, meter kept. */
export function resetFighter(fighter, x) {
  Object.assign(fighter, {
    x, y: GROUND_Y, vx: 0, vy: 0,
    facing: fighter.side === 0 ? 1 : -1,
    health: fighter.def.health,
    shownHealth: fighter.def.health,
    lagHealth: fighter.def.health,
    meter: fighter.meter ?? 0,
    state: 'idle', stateFrame: 0,
    moveKey: null, moveFrame: 0, hitsDone: 0, lastHitFrame: -99, connected: false, armorLeft: 0,
    grounded: true, crouching: false, airMoveUsed: false,
    stun: 0, comboTaken: 0, comboDamage: 0, walkPhase: 0, flash: 0,
  });
  fighter.stats.perfect = true;
}

/** Holding away from the opponent. */
export function holdingBack(fighter) {
  return fighter.facing > 0 ? fighter.pad.held.left : fighter.pad.held.right;
}

function holdingForward(fighter) {
  return fighter.facing > 0 ? fighter.pad.held.right : fighter.pad.held.left;
}

function setState(fighter, state) {
  fighter.state = state;
  fighter.stateFrame = 0;
}

/** Can act on its own this frame: standing, walking, crouching or holding block with no stun. */
export function isActionable(fighter) {
  return fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch' || fighter.state === 'block';
}

export function currentMove(fighter) {
  return fighter.state === 'attack' ? fighter.def.moves[fighter.moveKey] : null;
}

/** Frames of invulnerability: get-up, lying down, and any move's invuln window. */
export function isInvulnerable(fighter) {
  if (fighter.state === 'down' || fighter.state === 'getup') return true;
  if (fighter.state === 'dash' && fighter.dashDir < 0 && fighter.stateFrame <= DASH.back.invuln) return true;
  const move = currentMove(fighter);
  return Boolean(move && move.invuln && fighter.moveFrame >= move.invuln[0] && fighter.moveFrame <= move.invuln[1]);
}

/** In an attack's startup: a hit now is a counter hit. */
export function inStartup(fighter) {
  const move = currentMove(fighter);
  return Boolean(move && fighter.moveFrame < move.startup);
}

function startMove(fighter, key, world) {
  const move = fighter.def.moves[key];
  setState(fighter, 'attack');
  fighter.moveKey = key;
  fighter.moveFrame = 0;
  fighter.hitsDone = 0;
  fighter.lastHitFrame = -99;
  fighter.connected = false;
  fighter.armorLeft = move.armor ? 1 : 0;
  fighter.crouching = Boolean(move.crouch);
  if (key === 'air') fighter.airMoveUsed = true;
  if (key === 'super') {
    fighter.meter -= METER_MAX;
    world.superFlash = { side: fighter.side, frames: 46, name: move.name };
    world.freeze = Math.max(world.freeze, 34);
  }
  if (fighter.grounded && key !== 'super') fighter.vx = 0;
  world.events.push({ type: 'swing', side: fighter.side, key, sfx: move.sfx });
}

/** The move the buffered buttons ask for now, or null. Order: super, throw, special, heavy, light. */
function wantedMove(fighter) {
  const pad = fighter.pad;
  if (!fighter.grounded) return pad.buffered('light') || pad.buffered('heavy') ? (fighter.airMoveUsed ? null : 'air') : null;
  if (fighter.meter >= METER_MAX && pad.buffered('heavy', THROW_WINDOW + 2) && pad.buffered('special', THROW_WINDOW + 2)) return 'super';
  if (pad.buffered('light', THROW_WINDOW) && pad.buffered('heavy', THROW_WINDOW)) return 'throw';
  if (pad.buffered('special')) return 'special';
  if (pad.buffered('heavy')) return 'heavy';
  if (pad.buffered('light')) return pad.held.down ? 'low' : 'light';
  return null;
}

function consumeFor(fighter, key) {
  const pad = fighter.pad;
  if (key === 'super') { pad.consume('heavy'); pad.consume('special'); }
  else if (key === 'throw') { pad.consume('light'); pad.consume('heavy'); }
  else if (key === 'air') { pad.consume('light'); pad.consume('heavy'); }
  else if (key === 'low') pad.consume('light');
  else pad.consume(key);
}

function tryAttack(fighter, world) {
  const key = wantedMove(fighter);
  if (!key) return false;
  consumeFor(fighter, key);
  startMove(fighter, key, world);
  return true;
}

/** During a move: upgrade a just-started light/heavy into a throw/super, or cancel a connected move. */
function tryCancel(fighter, world) {
  const move = currentMove(fighter);
  const pad = fighter.pad;
  if (fighter.moveFrame <= THROW_WINDOW && fighter.grounded) {
    // Light then heavy, or heavy then light, within the window: either order is a throw.
    const partner = { light: 'heavy', heavy: 'light' }[fighter.moveKey];
    if (partner && pad.buffered(partner, THROW_WINDOW) && !pad.buffered('special', THROW_WINDOW + 2)) {
      consumeFor(fighter, 'throw');
      startMove(fighter, 'throw', world);
      return;
    }
    if ((fighter.moveKey === 'heavy' || fighter.moveKey === 'special') && fighter.meter >= METER_MAX && pad.buffered('heavy', THROW_WINDOW + 2) && pad.buffered('special', THROW_WINDOW + 2)) {
      consumeFor(fighter, 'super');
      startMove(fighter, 'super', world);
      return;
    }
  }
  const routes = move.cancels ?? CANCELS[fighter.moveKey];
  if (!routes || !fighter.connected || fighter.moveFrame < move.startup) return;
  for (const next of routes) {
    if (next === 'super' && !(fighter.meter >= METER_MAX && pad.buffered('heavy') && pad.buffered('special'))) continue;
    if (next !== 'super' && !pad.buffered(next)) continue;
    consumeFor(fighter, next);
    startMove(fighter, next, world);
    return;
  }
}

function threatened(fighter, opponent, world) {
  if (opponent.state === 'attack' && Math.abs(opponent.x - fighter.x) < 330) return true;
  return world.projectiles.some((p) => p.owner !== fighter.side && Math.abs(p.x - fighter.x) < 300);
}

function stepGrounded(fighter, opponent, world) {
  const pad = fighter.pad;
  if (tryAttack(fighter, world)) return;
  if (pad.buffered('up', 3)) {
    pad.consume('up');
    const dir = holdingForward(fighter) ? 1 : holdingBack(fighter) ? -1 : 0;
    setState(fighter, 'jump');
    fighter.grounded = false;
    fighter.crouching = false;
    fighter.vy = fighter.def.jump;
    fighter.vx = dir * fighter.facing * fighter.def.airSpeed;
    world.events.push({ type: 'jump', side: fighter.side, x: fighter.x });
    return;
  }
  if (pad.dash) {
    fighter.dashDir = (pad.dash === 'right' ? 1 : -1) * fighter.facing;
    pad.dash = null;
    fighter.crouching = false;
    setState(fighter, 'dash');
    world.events.push({ type: 'jump', side: fighter.side, x: fighter.x });
    return;
  }
  const back = holdingBack(fighter);
  fighter.crouching = pad.held.down;
  let next = 'idle';
  if (pad.held.down) next = back && threatened(fighter, opponent, world) ? 'block' : 'crouch';
  else if (back && threatened(fighter, opponent, world)) next = 'block';
  else if (back) {
    next = 'walk';
    fighter.vx = -fighter.facing * fighter.def.backWalk;
  } else if (holdingForward(fighter)) {
    next = 'walk';
    fighter.vx = fighter.facing * fighter.def.walk;
  }
  if (next === 'walk') fighter.walkPhase += 0.16 * (fighter.vx * fighter.facing > 0 ? 1 : -1);
  if (next !== fighter.state) setState(fighter, next);
}

function stepAttack(fighter, world) {
  const move = currentMove(fighter);
  if (move.lunge && fighter.moveFrame >= move.lunge[0] && fighter.moveFrame <= move.lunge[1]) fighter.vx = fighter.facing * move.lunge[2];
  if (move.projectile && fighter.moveFrame === move.startup) {
    const spec = move.projectile;
    world.projectiles.push({
      owner: fighter.side, spec, art: spec.art, level: move.level,
      x: fighter.x + fighter.facing * 70, y: GROUND_Y, vx: fighter.facing * spec.speed, life: spec.life, age: 0,
    });
    world.events.push({ type: 'cast', side: fighter.side, x: fighter.x + fighter.facing * 70 });
  }
  tryCancel(fighter, world);
  if (fighter.state !== 'attack' || currentMove(fighter) !== move) return;
  fighter.moveFrame += 1;
  if (fighter.moveFrame >= moveTotal(move)) {
    fighter.crouching = fighter.pad.held.down;
    setState(fighter, fighter.grounded ? (fighter.crouching ? 'crouch' : 'idle') : 'jump');
  }
}

function land(fighter, world) {
  fighter.y = GROUND_Y;
  fighter.vy = 0;
  fighter.grounded = true;
  fighter.airMoveUsed = false;
  world.events.push({ type: 'land', side: fighter.side, x: fighter.x, hard: fighter.state === 'launched' });
  if (fighter.state === 'launched' || (fighter.state === 'hitstun' && fighter.health <= 0)) {
    setState(fighter, 'down');
    fighter.vx *= 0.4;
  } else if (fighter.state === 'jump' || fighter.state === 'attack') {
    fighter.vx = 0;
    setState(fighter, 'idle');
  } else if (fighter.state === 'hitstun') {
    fighter.vx *= 0.5;
  }
}

/** One frame for `fighter`; `live` is false outside a round's fight, when only physics runs. */
export function stepFighter(fighter, opponent, world, live) {
  fighter.stateFrame += 1;
  if (fighter.flash > 0) fighter.flash -= 1;
  const free = isActionable(fighter);
  if (free && fighter.grounded && Math.abs(opponent.x - fighter.x) > 4) fighter.facing = opponent.x > fighter.x ? 1 : -1;

  if (fighter.grounded && !(fighter.state === 'walk')) fighter.vx *= FRICTION;
  if (live && fighter.grounded && free) stepGrounded(fighter, opponent, world);
  else if (!live && free && fighter.state !== 'idle') setState(fighter, 'idle');
  else if (fighter.state === 'jump') {
    if (live) tryAttack(fighter, world);
  } else if (fighter.state === 'attack') stepAttack(fighter, world);
  else if (fighter.state === 'dash') stepDash(fighter);
  else if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    fighter.stun -= 1;
    if (fighter.stun <= 0 && fighter.grounded) setState(fighter, fighter.health <= 0 ? 'down' : fighter.crouching ? 'crouch' : 'idle');
  } else if (fighter.state === 'down') {
    if (fighter.stateFrame >= KNOCKDOWN_FRAMES && fighter.health > 0 && live) setState(fighter, 'getup');
  } else if (fighter.state === 'getup') {
    if (fighter.stateFrame >= GETUP_FRAMES) setState(fighter, 'idle');
  }

  if (!fighter.grounded) {
    fighter.vy += GRAVITY;
    fighter.y += fighter.vy;
    if (fighter.y >= GROUND_Y) land(fighter, world);
  }
  fighter.x += fighter.vx;
  fighter.x = Math.max(WALL_LEFT, Math.min(WALL_RIGHT, fighter.x));
  if (fighter.state === 'walk' && !fighter.pad.held.left && !fighter.pad.held.right) setState(fighter, 'idle');
  fighter.pad.dash = null;
  fighter.pad.tick();
  easeHealthBars(fighter);
}

/** Forward dash closes ground fast; back-dash is shorter-ranged but slips hits for its first frames. */
const DASH = { forward: { frames: 16, speed: 2.4 }, back: { frames: 18, speed: 2.7, invuln: 6 } };

function stepDash(fighter) {
  const kind = fighter.dashDir > 0 ? DASH.forward : DASH.back;
  const base = fighter.dashDir > 0 ? fighter.def.walk : fighter.def.backWalk;
  fighter.vx = fighter.facing * fighter.dashDir * base * kind.speed * (1 - fighter.stateFrame / (kind.frames + 6));
  if (fighter.stateFrame >= kind.frames) setState(fighter, 'idle');
}

/** The health bar shows the hit at once; the pale "lag" chunk drains after a beat. */
function easeHealthBars(fighter) {
  fighter.shownHealth = fighter.health;
  if (fighter.lagHealth > fighter.health) {
    if (fighter.state !== 'hitstun' && fighter.state !== 'launched') fighter.lagHealth = Math.max(fighter.health, fighter.lagHealth - 6);
  } else fighter.lagHealth = fighter.health;
}

/** Keep the two bodies from overlapping: grounded fighters push each other apart evenly. */
export function separateFighters(a, b) {
  const minGap = PUSH_WIDTH;
  const dx = b.x - a.x;
  const gap = Math.abs(dx);
  const airborneApart = Math.abs(a.y - b.y) > Math.min(a.height, b.height) * 0.7;
  if (gap >= minGap || airborneApart) return;
  if (a.state === 'down' || b.state === 'down') return;
  const push = (minGap - gap) / 2;
  const dir = dx === 0 ? (a.side === 0 ? 1 : -1) : Math.sign(dx);
  a.x -= dir * push;
  b.x += dir * push;
  for (const f of [a, b]) f.x = Math.max(WALL_LEFT, Math.min(WALL_RIGHT, f.x));
  if (Math.abs(b.x - a.x) < minGap - 1) {
    if (a.x <= WALL_LEFT + 1 || b.x <= WALL_LEFT + 1) (a.x < b.x ? b : a).x = WALL_LEFT + minGap;
    else (a.x > b.x ? b : a).x = WALL_RIGHT - minGap;
  }
}

/** The body others hit, in world space: standing, crouching, airborne, or stretched by a move. */
export function hurtbox(fighter) {
  const h = fighter.height;
  let height = fighter.crouching && fighter.grounded ? h * 0.64 : h;
  let width = 64;
  if (fighter.state === 'down') { height = 44; width = 150; }
  if (fighter.state === 'launched' || (!fighter.grounded && fighter.state === 'hitstun')) height = h * 0.7;
  if (!fighter.grounded && fighter.state === 'jump') height = h * 0.82;
  let front = width / 2;
  const move = currentMove(fighter);
  if (move && move.hitbox && fighter.moveFrame >= move.startup) front = Math.max(front, move.hitbox.x + move.hitbox.w * 0.55);
  const back = width / 2;
  const x = fighter.facing > 0 ? fighter.x - back : fighter.x - front;
  return { x, y: fighter.y - height, w: back + front, h: height };
}
