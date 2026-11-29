// Who hits whom this frame: active hitboxes and waves against hurtboxes, then the outcome of each
// contact — blocked (high/low/overhead rules, chip, pushback), armoured through, a counter hit, a
// throw or a throw tech, a clean hit with combo scaling, launch and knockdown. Every contact
// freezes the action for its hitstop and leaves an event for sound and sparks.
import {
  CHIP, COMBO_FLOOR, COMBO_SCALING, COUNTER_BONUS, METER_MAX, METER_ON_BLOCK, METER_ON_HIT, METER_WHEN_HIT, WALL_LEFT, WALL_RIGHT,
} from './config.js';
import { currentMove, holdingBack, hurtbox, inStartup, isInvulnerable } from './fighter.js';

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** The move's hitbox in world space, mirrored for a fighter facing left. */
export function hitboxRect(fighter, box) {
  const x = fighter.facing > 0 ? fighter.x + box.x : fighter.x - box.x - box.w;
  return { x, y: fighter.y + box.y, w: box.w, h: box.h };
}

/** The live hitbox of the fighter's move this frame, or null. */
export function activeHitbox(fighter) {
  const move = currentMove(fighter);
  if (!move || !move.hitbox) return null;
  const f = fighter.moveFrame;
  if (f < move.startup || f >= move.startup + move.active) return null;
  if (move.hits) {
    if (fighter.hitsDone >= move.hits || f - fighter.lastHitFrame < move.interval) return null;
  } else if (fighter.hitsDone > 0) return null;
  return hitboxRect(fighter, move.hitbox);
}

export function projectileRect(p) {
  return { x: p.x - p.spec.w / 2, y: p.y - p.spec.h, w: p.spec.w, h: p.spec.h };
}

/** Holding back the right way for this level: lows need a crouch, overheads a stand. */
function blocks(defender, level, fromX) {
  if (level === 'throw' || !defender.grounded) return false;
  const ok = ['idle', 'walk', 'crouch', 'block', 'blockstun'].includes(defender.state);
  if (!ok) return false;
  const facingSource = (fromX - defender.x) * defender.facing >= 0;
  if (!facingSource || !holdingBack(defender)) return false;
  const crouched = defender.pad.held.down;
  if (level === 'low') return crouched;
  if (level === 'high') return !crouched;
  return true;
}

function centreOf(a, b) {
  const x1 = Math.max(a.x, b.x);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y1 = Math.max(a.y, b.y);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
}

/** Push the defender away; against a wall the attacker slides back instead. */
function pushApart(attacker, defender, amount, dir) {
  const room = dir > 0 ? WALL_RIGHT - defender.x : defender.x - WALL_LEFT;
  if (room < 30 && attacker) attacker.vx = -dir * amount * 0.9;
  defender.vx = dir * amount;
}

/** Apply a contact of `spec` (a move or a wave) from `attacker` to `defender` at `at`. */
function contact(world, attacker, defender, spec, at, fromX, isProjectile) {
  const dir = defender.x >= fromX ? 1 : -1;
  const events = world.events;
  if (spec.level !== 'throw' && blocks(defender, spec.level, fromX)) {
    const chip = spec.chip ? Math.round(spec.damage * CHIP) : 0;
    defender.health = Math.max(1, defender.health - chip);
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.stun = spec.blockstun;
    defender.crouching = defender.pad.held.down;
    pushApart(isProjectile ? null : attacker, defender, spec.knockback * 0.8 + 2, dir);
    attacker.meter = Math.min(METER_MAX, attacker.meter + spec.damage * METER_ON_BLOCK);
    defender.meter = Math.min(METER_MAX, defender.meter + spec.damage * METER_ON_BLOCK);
    defender.stats.blocked += 1;
    world.freeze = Math.max(world.freeze, Math.max(3, spec.hitstop - 3));
    events.push({ type: 'block', side: defender.side, x: at.x, y: at.y, level: spec.level, dir, power: spec.damage });
    return;
  }

  const defMove = currentMove(defender);
  if (spec.level !== 'throw' && defMove && defender.armorLeft > 0 && defMove.armor
    && defender.moveFrame >= defMove.armor[0] && defender.moveFrame <= defMove.armor[1]) {
    defender.armorLeft -= 1;
    const taken = Math.round(spec.damage * 0.6);
    defender.health = Math.max(0, defender.health - taken);
    defender.flash = 8;
    world.freeze = Math.max(world.freeze, spec.hitstop);
    events.push({ type: 'armor', side: defender.side, x: at.x, y: at.y, dir });
    if (defender.health > 0) return;
  }

  const counter = inStartup(defender) && spec.level !== 'throw';
  const comboing = defender.state === 'hitstun' || defender.state === 'launched';
  defender.comboTaken = comboing ? defender.comboTaken + 1 : 1;
  if (!comboing) defender.comboDamage = 0;
  const scale = Math.max(COMBO_FLOOR, 1 - COMBO_SCALING * (defender.comboTaken - 1));
  const damage = Math.round(spec.damage * scale * (counter ? COUNTER_BONUS : 1));
  defender.health = Math.max(0, defender.health - damage);
  defender.comboDamage += damage;
  defender.flash = 6;
  defender.stats.perfect = false;
  attacker.stats.hits += 1;
  attacker.stats.damage += damage;
  attacker.stats.maxCombo = Math.max(attacker.stats.maxCombo, defender.comboTaken);
  attacker.meter = Math.min(METER_MAX, attacker.meter + damage * METER_ON_HIT);
  defender.meter = Math.min(METER_MAX, defender.meter + damage * METER_WHEN_HIT);

  const airborne = !defender.grounded;
  const ko = defender.health <= 0;
  const launch = spec.launch ?? (spec.knockdown && !airborne ? -7 : airborne ? -6 : 0);
  defender.moveKey = null;
  defender.armorLeft = 0;
  if (ko || spec.knockdown || airborne || spec.launch) {
    defender.state = 'launched';
    defender.grounded = false;
    defender.vy = ko ? Math.min(launch, -10) : launch;
    defender.vx = dir * (spec.knockback * 0.6 + (ko ? 4 : 1.5));
    defender.crouching = false;
  } else {
    defender.state = 'hitstun';
    defender.stun = spec.hitstun + (counter ? 6 : 0);
    defender.crouching = defender.pad.held.down && defender.grounded;
    pushApart(isProjectile ? null : attacker, defender, spec.knockback, dir);
  }
  defender.stateFrame = 0;
  const stop = spec.hitstop + (counter ? 4 : 0) + (ko ? 10 : 0);
  world.freeze = Math.max(world.freeze, stop);
  world.shake = Math.max(world.shake, (spec.shake ?? Math.min(8, spec.damage / 18)) + (counter ? 3 : 0));
  events.push({
    type: spec.level === 'throw' ? 'throw' : 'hit', side: defender.side, by: attacker.side, x: at.x, y: at.y, dir,
    damage, counter, combo: defender.comboTaken, ko, power: spec.damage, glow: attacker.def.palette.glow,
  });
  if (ko) {
    world.slowmo = 70;
    events.push({ type: 'ko', side: defender.side, by: attacker.side });
  }
}

function throwable(defender) {
  return defender.grounded && ['idle', 'walk', 'crouch', 'block', 'attack', 'dash'].includes(defender.state) && !isInvulnerable(defender);
}

/** The attacker's live hitbox, its move and the defender's body, when they touch; else null. */
function meleeContact(attacker, defender) {
  const box = activeHitbox(attacker);
  if (!box) return null;
  const body = hurtbox(defender);
  return overlap(box, body) ? { box, body, move: currentMove(attacker) } : null;
}

function applyMelee(world, attacker, defender, touch) {
  const { box, body, move } = touch;
  if (move.level === 'throw') {
    if (!throwable(defender)) return;
    attacker.hitsDone = 1;
    attacker.connected = true;
    if (defender.state === 'attack' && defender.moveKey === 'throw' && defender.moveFrame < 8) {
      for (const [f, d] of [[attacker, -attacker.facing], [defender, -defender.facing]]) {
        f.state = 'hitstun';
        f.stun = 14;
        f.stateFrame = 0;
        f.vx = d * 9;
      }
      world.freeze = Math.max(world.freeze, 8);
      world.events.push({ type: 'tech', x: (attacker.x + defender.x) / 2, y: attacker.y - 120 });
      return;
    }
  } else if (isInvulnerable(defender)) return;
  attacker.hitsDone += 1;
  attacker.lastHitFrame = attacker.moveFrame;
  attacker.connected = true;
  contact(world, attacker, defender, move, centreOf(box, body), attacker.x, false);
}

function stepProjectiles(world) {
  const [a, b] = world.fighters;
  for (const p of world.projectiles) {
    p.x += p.vx;
    p.age += 1;
    p.life -= 1;
    if (p.x < WALL_LEFT - 80 || p.x > WALL_RIGHT + 80) p.life = 0;
  }
  for (const p of world.projectiles) {
    for (const q of world.projectiles) {
      if (p === q || p.owner === q.owner || p.life <= 0 || q.life <= 0) continue;
      if (overlap(projectileRect(p), projectileRect(q))) {
        const big = p.spec.damage > q.spec.damage * 1.5 ? p : q.spec.damage > p.spec.damage * 1.5 ? q : null;
        if (big !== p) p.life = 0;
        if (big !== q) q.life = 0;
        world.events.push({ type: 'clash', x: (p.x + q.x) / 2, y: p.y - 40 });
      }
    }
  }
  for (const p of world.projectiles) {
    if (p.life <= 0) continue;
    const owner = p.owner === 0 ? a : b;
    const target = p.owner === 0 ? b : a;
    if (isInvulnerable(target)) continue;
    const rect = projectileRect(p);
    const body = hurtbox(target);
    if (!overlap(rect, body)) continue;
    p.life = 0;
    contact(world, owner, target, { ...p.spec, level: p.level }, centreOf(rect, body), p.x - p.vx * 6, true);
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0);
}

/** Resolve every contact this frame. Both melee contacts are read before either applies, so trades happen. */
export function resolveCombat(world) {
  const [a, b] = world.fighters;
  const aTouch = meleeContact(a, b);
  const bTouch = meleeContact(b, a);
  if (aTouch && bTouch) {
    if (aTouch.move.level === 'throw' && bTouch.move.level !== 'throw') applyMelee(world, b, a, bTouch);
    else if (bTouch.move.level === 'throw' && aTouch.move.level !== 'throw') applyMelee(world, a, b, aTouch);
    else {
      world.events.push({ type: 'trade', x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 150 });
      applyMelee(world, a, b, aTouch);
      if (aTouch.move.level !== 'throw') applyMelee(world, b, a, bTouch);
    }
  } else if (aTouch) applyMelee(world, a, b, aTouch);
  else if (bTouch) applyMelee(world, b, a, bTouch);
  stepProjectiles(world);
}
