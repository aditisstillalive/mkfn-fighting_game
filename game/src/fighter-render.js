// Draws a fighter from its pose: builds the skeleton (hip, torso, head, two arms, two legs), stands
// its lowest joint on the feet line, then paints back limbs, cloth, torso, front limbs, head and
// weapon in ink-outlined flat colour, each warden with its own gear and silhouette. Also paints the
// weapon trail of a swing and the hit flash.
import { GROUND_Y } from './config.js';
import { INK, limb, mix, polygon, rgba, shade } from './paint.js';
import { poseFor } from './poses.js';

const RAD = Math.PI / 180;
const dirOf = (angle) => [Math.sin(angle * RAD), Math.cos(angle * RAD)];
const add = (p, d, len) => [p[0] + d[0] * len, p[1] + d[1] * len];

/** Joint positions in the fighter's own space (x toward its front, y down, feet on y = 0). */
export function buildSkeleton(def, pose) {
  const b = def.body;
  const torsoDir = [Math.sin(pose.t * RAD), -Math.cos(pose.t * RAD)];
  const hip = [0, 0];
  const shoulder = add(hip, torsoDir, b.torso);
  const neckDir = [Math.sin((pose.t + pose.h * 0.5) * RAD), -Math.cos((pose.t + pose.h * 0.5) * RAD)];
  const neck = add(shoulder, neckDir, b.neck);
  const headDir = [Math.sin((pose.t + pose.h) * RAD), -Math.cos((pose.t + pose.h) * RAD)];
  const head = add(neck, headDir, b.head);
  const arm = (angles, offset) => {
    const s = [shoulder[0] + offset, shoulder[1] + 4];
    const elbow = add(s, dirOf(angles[0]), b.upperArm);
    const hand = add(elbow, dirOf(angles[1]), b.foreArm);
    return { s, elbow, hand };
  };
  const leg = (angles, offset) => {
    const h = [hip[0] + offset, hip[1]];
    const knee = add(h, dirOf(angles[0]), b.thigh);
    const foot = add(knee, dirOf(angles[1]), b.shin);
    return { h, knee, foot };
  };
  const sk = {
    hip, shoulder, neck, head, torsoDir, headDir,
    armF: arm(pose.armF, 4), armB: arm(pose.armB, -4),
    legF: leg(pose.legF, 5), legB: leg(pose.legB, -5),
    weaponAngle: pose.w ?? pose.armF[1] + def.grip,
  };
  const points = [sk.hip, sk.shoulder, sk.armF.hand, sk.armB.hand, sk.legF.knee, sk.legF.foot, sk.legB.knee, sk.legB.foot, [sk.head[0], sk.head[1] + b.head]];
  const lowest = Math.max(...points.map((p) => p[1]));
  const shift = (p) => { p[1] -= lowest; };
  for (const p of [sk.hip, sk.shoulder, sk.neck, sk.head]) shift(p);
  for (const part of [sk.armF, sk.armB, sk.legF, sk.legB]) for (const p of Object.values(part)) shift(p);
  return sk;
}

/** The weapon's far tip in the fighter's own space, for trails. */
function weaponTip(def, sk) {
  const d = dirOf(sk.weaponAngle);
  const reach = { hammer: 84, rapier: 132, oar: 122, gauntlets: 6 }[def.weapon];
  return add(sk.armF.hand, d, reach);
}

function drawLeg(ctx, leg, b, color, boot) {
  limb(ctx, leg.h[0], leg.h[1], leg.knee[0], leg.knee[1], b.limb + 2, color);
  limb(ctx, leg.knee[0], leg.knee[1], leg.foot[0], leg.foot[1], b.limb, color);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(leg.foot[0] + 7, leg.foot[1] - 4, b.limb * 0.95 + 3, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = boot;
  ctx.beginPath();
  ctx.ellipse(leg.foot[0] + 7, leg.foot[1] - 4, b.limb * 0.95, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawArm(ctx, arm, b, sleeve, skin) {
  limb(ctx, arm.s[0], arm.s[1], arm.elbow[0], arm.elbow[1], b.limb, sleeve);
  limb(ctx, arm.elbow[0], arm.elbow[1], arm.hand[0], arm.hand[1], b.limb * 0.85, skin);
}

function drawTorso(ctx, sk, b, pal) {
  const [dx, dy] = sk.torsoDir;
  const n = [-dy, dx];
  const hipW = b.hip / 2;
  const chestW = b.chest / 2;
  const s = sk.shoulder;
  const h = sk.hip;
  polygon(ctx, [
    [h[0] + n[0] * hipW, h[1] + n[1] * hipW + 6],
    [s[0] + n[0] * chestW, s[1] + n[1] * chestW],
    [s[0] - n[0] * chestW * 0.8, s[1] - n[1] * chestW * 0.8 - 4],
    [h[0] - n[0] * hipW, h[1] - n[1] * hipW + 6],
  ], pal.main, INK, 5);
  // Belt.
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(h[0] + n[0] * hipW + dx * 10, h[1] + n[1] * hipW + dy * 10);
  ctx.lineTo(h[0] - n[0] * hipW + dx * 10, h[1] - n[1] * hipW + dy * 10);
  ctx.stroke();
}

function drawWeapon(ctx, def, sk, pal, glowing) {
  const hand = sk.armF.hand;
  const d = dirOf(sk.weaponAngle);
  const angle = Math.atan2(d[1], d[0]);
  ctx.save();
  ctx.translate(hand[0], hand[1]);
  ctx.rotate(angle);
  if (def.weapon === 'hammer') {
    limb(ctx, -24, 0, 80, 0, 9, '#7a5534');
    ctx.fillStyle = INK;
    ctx.fillRect(64, -27, 40, 54);
    ctx.fillStyle = pal.metal;
    ctx.fillRect(67, -24, 34, 48);
    ctx.fillStyle = shade(pal.metal, -0.3);
    ctx.fillRect(67, 12, 34, 12);
    ctx.fillStyle = glowing ? '#fff3c4' : pal.glow;
    ctx.fillRect(76, -12, 16, 20);
  } else if (def.weapon === 'rapier') {
    ctx.strokeStyle = rgba(pal.glow, 0.35);
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(132, 0);
    ctx.stroke();
    limb(ctx, 10, 0, 132, 0, 3, glowing ? '#ffffff' : pal.metal);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(6, 0, 10, -1.3, 1.3);
    ctx.stroke();
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 3;
    ctx.stroke();
    limb(ctx, -10, 0, 6, 0, 5, pal.dark);
  } else if (def.weapon === 'oar') {
    limb(ctx, -66, 0, 96, 0, 8, '#8a6a3e');
    polygon(ctx, [[86, -4], [100, -15], [126, -12], [134, 0], [126, 12], [100, 15], [86, 4]], pal.metal, INK, 4);
    ctx.fillStyle = shade(pal.metal, -0.25);
    ctx.fillRect(98, -2, 26, 4);
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-60, -6, 8, 12);
  }
  ctx.restore();
}

function drawFist(ctx, hand, b, pal, glowing, time) {
  const r = b.limb * 0.95;
  const pulse = 0.55 + Math.sin(time * 0.3) * 0.15;
  const g = ctx.createRadialGradient(hand[0], hand[1], 2, hand[0], hand[1], r * 2.6);
  g.addColorStop(0, rgba(pal.glow, glowing ? 0.9 : pulse));
  g.addColorStop(1, rgba(pal.glow, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(hand[0], hand[1], r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(hand[0], hand[1], r + 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.metal;
  ctx.beginPath();
  ctx.arc(hand[0], hand[1], r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = glowing ? '#ffffff' : pal.trim;
  ctx.fillRect(hand[0] - r * 0.5, hand[1] - 2, r, 4);
}

/** Cloth that hangs behind the body: coat tails, scarf, poncho back. */
function drawBackCloth(ctx, f, sk, pal, time) {
  const sway = Math.sin(time * 0.09) * 6 - f.vx * f.facing * 2.4;
  if (f.def.id === 'wren') {
    const h = sk.hip;
    polygon(ctx, [
      [h[0] - 4, h[1] - 14], [h[0] - 22, h[1] - 8],
      [h[0] - 44 + sway, h[1] + 62], [h[0] - 26 + sway * 0.6, h[1] + 66], [h[0] + 4, h[1] + 10],
    ], pal.dark, INK, 4);
    const hd = sk.head;
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(hd[0] - 10, hd[1] - 8);
    ctx.quadraticCurveTo(hd[0] - 34 + sway, hd[1] - 4, hd[0] - 46 + sway * 1.5, hd[1] + 26);
    ctx.stroke();
    ctx.strokeStyle = pal.hair;
    ctx.lineWidth = 6;
    ctx.stroke();
  } else if (f.def.id === 'sable') {
    const n = sk.neck;
    ctx.lineCap = 'round';
    for (const [w, c] of [[14, INK], [8, pal.trim]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(n[0], n[1] + 4);
      ctx.bezierCurveTo(n[0] - 30, n[1] + 6 + sway, n[0] - 50, n[1] - 16 - sway, n[0] - 84 + sway * 2, n[1] + 4 + sway);
      ctx.stroke();
    }
  } else if (f.def.id === 'mosse') {
    const s = sk.shoulder;
    polygon(ctx, [[s[0] - 6, s[1] - 6], [s[0] - 40 + sway * 0.5, s[1] + 58], [s[0] + 2, s[1] + 50]], shade(pal.cloth, -0.2), INK, 4);
  }
}

/** Cloth and gear worn in front of the torso: apron, poncho, lantern. */
function drawFrontGear(ctx, f, sk, pal, time) {
  const s = sk.shoulder;
  const h = sk.hip;
  if (f.def.id === 'orrin') {
    // A scorched leather smith's apron from chest to knee, with a brass ring at the strap.
    const leather = mix(pal.dark, '#8a5a36', 0.55);
    polygon(ctx, [[s[0] - 6, s[1] + 10], [s[0] + 24, s[1] + 12], [h[0] + 34, h[1] + 46], [h[0] - 12, h[1] + 50]], leather, INK, 4);
    ctx.strokeStyle = shade(leather, -0.3);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(h[0] - 4, h[1] + 20);
    ctx.lineTo(h[0] + 24, h[1] + 18);
    ctx.stroke();
    ctx.fillStyle = pal.trim;
    ctx.beginPath();
    ctx.arc(s[0] + 9, s[1] + 14, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.def.id === 'mosse') {
    polygon(ctx, [[s[0] - 14, s[1] - 2], [s[0] + 22, s[1] + 2], [h[0] + 22, h[1] - 6], [h[0] - 14, h[1] - 2]], pal.cloth, INK, 4);
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s[0] - 8, s[1] + 20);
    ctx.lineTo(h[0] + 16, h[1] - 18);
    ctx.stroke();
    const lx = h[0] - 18;
    const ly = h[1] + 10 + Math.sin(time * 0.1) * 2;
    const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26);
    g.addColorStop(0, rgba(pal.glow, 0.7));
    g.addColorStop(1, rgba(pal.glow, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(lx - 7, ly - 9, 14, 18);
    ctx.fillStyle = pal.glow;
    ctx.fillRect(lx - 4, ly - 6, 8, 12);
  } else if (f.def.id === 'wren') {
    polygon(ctx, [[s[0] - 8, s[1] - 10], [s[0] + 10, s[1] - 12], [s[0] + 8, s[1] + 6], [s[0] - 6, s[1] + 4]], pal.trim, INK, 3);
  }
}

function drawHead(ctx, f, sk, pal, time) {
  const [x, y] = sk.head;
  const r = f.def.body.head;
  const tilt = Math.atan2(sk.headDir[0], -sk.headDir[1]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const id = f.def.id;
  if (id === 'sable') {
    polygon(ctx, [[-r * 1.15, -r * 0.4], [-r * 1.9, r * 0.5], [-r * 0.6, r * 1.1], [r * 0.9, r * 0.9], [r * 1.15, -r * 0.2], [r * 0.3, -r * 1.25], [-r * 0.7, -r * 1.1]], pal.main, INK, 4);
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(r * 0.45, r * 0.05, r * 0.6, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.glow;
    ctx.fillRect(r * 0.55, -r * 0.18, r * 0.42, r * 0.18);
    ctx.restore();
    return;
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(r * 0.45, -r * 0.2, r * 0.26, r * 0.3);
  if (id === 'orrin') {
    polygon(ctx, [[-r * 0.3, r * 0.15], [r * 1.05, r * 0.05], [r * 0.85, r * 1.05], [r * 0.1, r * 1.3], [-r * 0.6, r * 0.7]], pal.hair, INK, 3);
    ctx.fillStyle = INK;
    ctx.fillRect(-r - 2, -r * 0.6, r * 2 + 4, r * 0.42);
    ctx.fillStyle = pal.trim;
    ctx.beginPath();
    ctx.arc(r * 0.62, -r * 0.4, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'wren') {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(-r * 0.1, -r * 0.15, r * 1.02, Math.PI * 0.85, Math.PI * 1.95);
    ctx.fill();
    ctx.fillStyle = rgba(pal.glow, 0.9);
    ctx.fillRect(r * 0.15, -r * 0.32, r * 0.95, r * 0.28);
  } else if (id === 'mosse') {
    polygon(ctx, [[-r * 0.1, r * 0.3], [r * 1.0, r * 0.2], [r * 0.6, r * 1.1], [0, r * 1.05]], '#8f8a80', INK, 3);
    const sway = Math.sin(time * 0.05) * 0.04;
    ctx.rotate(sway);
    polygon(ctx, [[-r * 2.4, -r * 0.55], [r * 2.5, -r * 0.62], [r * 1.9, -r * 0.95], [-r * 1.9, -r * 0.88]], pal.trim, INK, 4);
    polygon(ctx, [[-r * 1.2, -r * 0.9], [r * 1.2, -r * 0.95], [r * 0.2, -r * 2.1]], shade(pal.trim, -0.25), INK, 4);
  }
  ctx.restore();
}

/** Paint `fighter` this frame. `options.time` drives cloth sway; `options.dim` darkens it (super flash). */
export function drawFighter(ctx, fighter, options = {}) {
  const def = fighter.def;
  const pose = options.pose ?? poseFor(fighter);
  const sk = buildSkeleton(def, pose);
  const time = options.time ?? 0;
  const flash = fighter.flash > 0 ? Math.min(1, fighter.flash / 6) * 0.3 : 0;
  const tint = (c) => (flash > 0 ? mix(c, '#ffffff', flash) : c);
  const base = def.palette;
  const pal = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, tint(v)]));
  const backPal = { main: shade(pal.main, -0.38), skin: shade(pal.skin, -0.32), cloth: shade(pal.cloth, -0.3) };
  const b = def.body;
  const scale = options.scale ?? 1;

  if (!options.noShadow) {
    const lift = Math.max(0, GROUND_Y - fighter.y);
    ctx.fillStyle = `rgba(0,0,0,${0.38 * Math.max(0.3, 1 - lift / 260)})`;
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 4, (54 - Math.min(30, lift / 8)) * scale, 11 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing * scale, scale);
  const glowing = fighter.state === 'attack' && fighter.moveKey === 'super';
  drawBackCloth(ctx, fighter, sk, pal, time);
  drawLeg(ctx, sk.legB, b, backPal.cloth, INK);
  drawArm(ctx, sk.armB, b, backPal.main, backPal.skin);
  if (def.weapon === 'gauntlets') drawFist(ctx, sk.armB.hand, b, pal, false, time);
  if (def.weapon === 'oar') drawWeapon(ctx, def, sk, pal, glowing);
  drawTorso(ctx, sk, b, pal);
  drawLeg(ctx, sk.legF, b, pal.cloth, pal.dark);
  drawFrontGear(ctx, fighter, sk, pal, time);
  drawHead(ctx, fighter, sk, pal, time);
  if (def.weapon === 'hammer' || def.weapon === 'rapier') drawWeapon(ctx, def, sk, pal, glowing);
  drawArm(ctx, sk.armF, b, pal.main, pal.skin);
  if (def.weapon === 'gauntlets') drawFist(ctx, sk.armF.hand, b, pal, glowing, time);
  ctx.restore();

  if (options.trail !== false) updateAndDrawTrail(ctx, fighter, sk);
}

/** Record the weapon tip while a trailing move is swinging and paint the fading arc behind it. */
function updateAndDrawTrail(ctx, fighter, sk) {
  const move = fighter.state === 'attack' ? fighter.def.moves[fighter.moveKey] : null;
  if (!fighter.trail) fighter.trail = [];
  const swinging = move && move.trail && fighter.moveFrame >= move.startup - 4 && fighter.moveFrame < move.startup + move.active + 2;
  if (swinging && fighter.trailFrame !== fighter.moveFrame) {
    fighter.trailFrame = fighter.moveFrame;
    const tip = fighter.def.weapon === 'gauntlets' ? sk.armF.hand : weaponTip(fighter.def, sk);
    const root = sk.armF.hand;
    fighter.trail.push({ tip: [fighter.x + tip[0] * fighter.facing, fighter.y + tip[1]], root: [fighter.x + root[0] * fighter.facing, fighter.y + root[1]], life: 10 });
  }
  for (const p of fighter.trail) p.life -= 1;
  fighter.trail = fighter.trail.filter((p) => p.life > 0).slice(-8);
  const t = fighter.trail;
  if (t.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 1; i < t.length; i += 1) {
    const a = t[i - 1];
    const c = t[i];
    const alpha = Math.min(a.life, c.life) / 10;
    ctx.fillStyle = rgba(fighter.def.palette.glow, 0.42 * alpha);
    ctx.beginPath();
    ctx.moveTo(a.tip[0], a.tip[1]);
    ctx.lineTo(c.tip[0], c.tip[1]);
    ctx.lineTo(c.root[0] * 0.3 + c.tip[0] * 0.7, c.root[1] * 0.3 + c.tip[1] * 0.7);
    ctx.lineTo(a.root[0] * 0.3 + a.tip[0] * 0.7, a.root[1] * 0.3 + a.tip[1] * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
