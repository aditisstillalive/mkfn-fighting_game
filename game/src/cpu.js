// The CPU opponent and the training dummy. Both drive a pad exactly as a keyboard would. The CPU
// keeps to its best range, blocks what it sees coming (crouching for lows, standing for
// overheads), anti-airs jumps, punishes whiffed moves and cancels its own hits into combos, with a
// reaction delay so it can be read and beaten.
import { currentMove } from './fighter.js';
import { moveReach } from './roster.js';

export function createCpu(random, level = 0.7) {
  return { random, level, wait: 0, plan: null, holdFrames: 0 };
}

function press(pad, button) {
  pad.press(button);
}

function setHeld(pad, { forward = false, back = false, down = false, up = false }, facing) {
  pad.held.left = facing > 0 ? back : forward;
  pad.held.right = facing > 0 ? forward : back;
  pad.held.down = down;
  pad.held.up = up;
}

/** Fill `pad` for this frame for the CPU fighter `me` against `them`. */
export function driveCpu(cpu, pad, me, them, match) {
  const r = cpu.random;
  const moves = me.def.moves;
  const dist = Math.abs(them.x - me.x);
  const theirMove = currentMove(them);
  const threat = theirMove && them.moveFrame < theirMove.startup + theirMove.active && (theirMove.projectile || dist < moveReach(theirMove) + 40);
  const waveComing = match.projectiles.some((p) => p.owner !== me.side && Math.abs(p.x - me.x) < 260 && Math.sign(p.vx) === Math.sign(me.x - p.x));

  if (cpu.holdFrames > 0) {
    cpu.holdFrames -= 1;
    return;
  }
  setHeld(pad, {}, me.facing);

  // Cancel a connected light or low into heavy or special.
  if (me.state === 'attack' && me.connected && (me.moveKey === 'light' || me.moveKey === 'low') && r() < cpu.level) {
    press(pad, me.meter >= 100 && r() < 0.5 ? 'special' : r() < 0.5 ? 'heavy' : 'special');
    if (me.meter >= 100 && r() < 0.6) { press(pad, 'heavy'); press(pad, 'special'); }
    return;
  }
  if (cpu.wait > 0) {
    cpu.wait -= 1;
    if (cpu.plan === 'block') setHeld(pad, { back: true, down: cpu.blockLow }, me.facing);
    else if (cpu.plan === 'approach') setHeld(pad, { forward: true }, me.facing);
    else if (cpu.plan === 'retreat') setHeld(pad, { back: true }, me.facing);
    return;
  }
  cpu.wait = 4 + Math.floor(r() * 8 * (1.2 - cpu.level));

  if ((threat || waveComing) && r() < 0.35 + cpu.level * 0.5) {
    const level = waveComing ? 'mid' : theirMove.level;
    if (waveComing && r() < 0.35) {
      press(pad, 'up');
      setHeld(pad, { forward: true }, me.facing);
      cpu.plan = null;
      return;
    }
    cpu.plan = 'block';
    cpu.blockLow = level === 'low' || (level === 'mid' && r() < 0.4);
    setHeld(pad, { back: true, down: cpu.blockLow }, me.facing);
    return;
  }

  // Anti-air a jump that is coming in.
  if (!them.grounded && them.state === 'jump' && dist < 230 && r() < cpu.level * 0.7) {
    press(pad, me.def.id === 'sable' || me.def.id === 'mosse' ? 'heavy' : 'light');
    return;
  }

  // Punish a whiff in recovery.
  if (theirMove && them.moveFrame >= theirMove.startup + theirMove.active && !them.connected) {
    const punish = ['special', 'heavy', 'light'].find((key) => moveReach(moves[key]) + 20 > dist && !moves[key].projectile);
    if (punish && r() < cpu.level) {
      press(pad, punish);
      return;
    }
  }

  const lightReach = moveReach(moves.light);
  const heavyReach = moveReach(moves.heavy);
  const roll = r();
  if (dist > heavyReach + 30) {
    if (moves.special.projectile && roll < 0.22) press(pad, 'special');
    else if (roll < 0.1) {
      press(pad, 'up');
      setHeld(pad, { forward: true }, me.facing);
    } else if (me.meter >= 100 && moves.super.projectile && roll < 0.3) {
      press(pad, 'heavy');
      press(pad, 'special');
    } else {
      cpu.plan = 'approach';
      setHeld(pad, { forward: true }, me.facing);
    }
    return;
  }
  if (dist < 80 && roll < 0.18) {
    press(pad, 'light');
    press(pad, 'heavy');
    return;
  }
  if (dist <= lightReach + 10) {
    if (roll < 0.35) press(pad, 'light');
    else if (roll < 0.58) {
      setHeld(pad, { down: true }, me.facing);
      press(pad, 'light');
    } else if (roll < 0.72) press(pad, 'heavy');
    else {
      cpu.plan = 'retreat';
      setHeld(pad, { back: true }, me.facing);
    }
    return;
  }
  if (roll < 0.3) press(pad, 'heavy');
  else if (roll < 0.45) press(pad, 'special');
  else if (roll < 0.55) {
    press(pad, 'up');
    setHeld(pad, { forward: true }, me.facing);
  } else {
    cpu.plan = 'approach';
    setHeld(pad, { forward: true }, me.facing);
  }
}

/** Training dummy: 'stand', 'block' (stands and blocks everything it can) or 'crouch'. */
export function driveDummy(mode, pad, me, them, match) {
  pad.held.left = false;
  pad.held.right = false;
  pad.held.up = false;
  pad.held.down = mode === 'crouch';
  if (mode === 'block') {
    // Hold back only while something is coming, so the dummy blocks instead of walking away.
    const move = currentMove(them);
    const wave = match.projectiles.some((p) => p.owner !== me.side);
    if (!move && !wave && me.state !== 'blockstun') return;
    const back = me.facing > 0 ? 'left' : 'right';
    pad.held[back] = true;
    pad.held.down = Boolean(move && move.level === 'low');
    if (wave) pad.held.down = false;
  }
}
