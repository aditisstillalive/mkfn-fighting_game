// Composes one frame of a fight: stage, tide waves, both fighters (the attacker in front), sparks,
// the super flash, then the HUD. In training it also overlays hurtboxes, live hitboxes, each
// move's reach marker and the last move's frame data.
import { CAMERA, GROUND_Y, VIEW } from './config.js';
import { hitboxRect, projectileRect } from './combat.js';
import { drawEffects } from './effects.js';
import { drawFighter } from './fighter-render.js';
import { currentMove, hurtbox } from './fighter.js';
import { drawHud } from './hud.js';
import { INK, outlinedText, rgba, roundRect } from './paint.js';
import { moveReach } from './roster.js';
import { drawStage } from './stages.js';

function drawWave(ctx, p, time) {
  const { w, h } = p.spec;
  const dir = Math.sign(p.vx);
  const x = p.x;
  const y = GROUND_Y;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const g = ctx.createLinearGradient(0, -h, 0, 0);
  g.addColorStop(0, 'rgba(210,255,245,0.95)');
  g.addColorStop(0.4, 'rgba(90,200,190,0.9)');
  g.addColorStop(1, 'rgba(20,90,110,0.85)');
  ctx.fillStyle = g;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-w * 0.9, 0);
  ctx.quadraticCurveTo(-w * 0.6, -h * 0.5, -w * 0.05, -h);
  ctx.quadraticCurveTo(w * 0.5, -h * 1.05, w * 0.55, -h * 0.55);
  ctx.quadraticCurveTo(w * 0.2, -h * 0.75, w * 0.2, -h * 0.35);
  ctx.quadraticCurveTo(w * 0.35, -h * 0.1, w * 0.6, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i += 1) {
    const fx = -w * 0.2 + i * w * 0.14;
    const fy = -h * (0.92 - i * 0.05) + Math.sin(time * 0.4 + i) * 3;
    ctx.beginPath();
    ctx.arc(fx, fy, 4 + (i % 2) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSuperFlash(ctx, match) {
  const flash = match.superFlash;
  if (!flash) return;
  const t = flash.frames / 46;
  ctx.fillStyle = `rgba(6,4,12,${0.6 * Math.min(1, t * 2)})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawSuperName(ctx, match) {
  const flash = match.superFlash;
  if (!flash) return;
  const fighter = match.fighters[flash.side];
  const t = 1 - flash.frames / 46;
  const y = 300;
  ctx.save();
  ctx.translate(VIEW.width / 2, y);
  ctx.rotate(-0.06);
  ctx.fillStyle = rgba(fighter.def.palette.glow, 0.85);
  const width = VIEW.width * Math.min(1, t * 5);
  ctx.fillRect(-width / 2 - 40, -34, width + 80, 68);
  ctx.fillStyle = INK;
  ctx.fillRect(-width / 2 - 40, -40, width + 80, 6);
  ctx.fillRect(-width / 2 - 40, 34, width + 80, 6);
  outlinedText(ctx, flash.name.toUpperCase(), 0, 2, { size: 50, color: '#ffffff', width: 9, font: 'Georgia, serif' });
  ctx.restore();
}

function drawBoxes(ctx, match) {
  ctx.lineWidth = 2;
  for (const f of match.fighters) {
    const hb = hurtbox(f);
    ctx.strokeStyle = 'rgba(120,200,255,0.9)';
    ctx.fillStyle = 'rgba(120,200,255,0.12)';
    ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
    ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);
    const move = currentMove(f);
    if (move && move.hitbox) {
      // Bright for the move's whole active window, even after it has already connected.
      const live = f.moveFrame >= move.startup && f.moveFrame < move.startup + move.active;
      const box = hitboxRect(f, move.hitbox);
      ctx.fillStyle = live ? 'rgba(255,70,60,0.45)' : 'rgba(255,70,60,0.12)';
      ctx.strokeStyle = live ? 'rgba(255,120,100,1)' : 'rgba(255,120,100,0.5)';
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    }
  }
  for (const p of match.projectiles) {
    const r = projectileRect(p);
    ctx.strokeStyle = 'rgba(255,120,100,1)';
    ctx.strokeRect(r.x, r.y, r.w, r.h);
  }
}

/** The ruler under a fighter in training: how far each of its normal moves reaches. */
function drawReachRuler(ctx, fighter) {
  const keys = ['light', 'heavy', 'low'];
  const colors = ['#ffd84a', '#ff8a4c', '#7fe0c9'];
  keys.forEach((key, i) => {
    const reach = moveReach(fighter.def.moves[key]);
    const y = GROUND_Y + 12 + i * 13;
    const x2 = fighter.x + fighter.facing * reach;
    ctx.strokeStyle = colors[i];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fighter.x, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.fillStyle = colors[i];
    ctx.fillRect(x2 - 2, y - 6, 4, 12);
    outlinedText(ctx, `${fighter.def.moves[key].name}  ${reach}px`, x2 + fighter.facing * 8, y, { size: 12, align: fighter.facing > 0 ? 'left' : 'right', width: 3 });
  });
}

/** Training's frame-data card for the last move P1 threw. */
function drawFrameData(ctx, match, training) {
  const f = match.fighters[0];
  const key = training.lastMove;
  const move = key ? f.def.moves[key] : null;
  const x = 40;
  const y = 120;
  roundRect(ctx, x, y, 330, 168, 12);
  ctx.fillStyle = 'rgba(14,10,16,0.82)';
  ctx.fill();
  ctx.strokeStyle = rgba(f.def.palette.glow, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  outlinedText(ctx, 'TRAINING  ·  FRAME DATA', x + 16, y + 22, { size: 15, align: 'left', color: f.def.palette.glow, width: 3 });
  if (!move) {
    outlinedText(ctx, 'Throw any move to read it here.', x + 16, y + 62, { size: 16, align: 'left', width: 3 });
    return;
  }
  outlinedText(ctx, `${move.name}  (${move.input})`, x + 16, y + 50, { size: 17, align: 'left', width: 3 });
  const total = move.startup + move.active + move.recovery;
  const scale = 298 / Math.max(60, total);
  let cx = x + 16;
  for (const [frames, color] of [[move.startup, '#7fd0ff'], [move.active, '#ff5a3c'], [move.recovery, '#6b6470']]) {
    ctx.fillStyle = color;
    ctx.fillRect(cx, y + 70, frames * scale - 1, 16);
    cx += frames * scale;
  }
  const reach = moveReach(move);
  const lines = [
    `startup ${move.startup}f   active ${move.active}f   recovery ${move.recovery}f`,
    `damage ${move.damage}${move.hits ? ` x${move.hits}` : ''}   reach ${reach === Infinity ? 'full screen' : `${reach}px`}   ${move.level.toUpperCase()}`,
    `on block ${move.blockstun ? move.blockstun - move.recovery - move.active + 1 : '—'}f   hitstop ${move.hitstop}f`,
  ];
  lines.forEach((line, i) => outlinedText(ctx, line, x + 16, y + 106 + i * 22, { size: 14, align: 'left', width: 3, color: '#e9e2e6' }));
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Where the camera looks: zoomed in on the pair, out as they part, never past the stage edges. */
function updateCamera(match) {
  const [a, b] = match.fighters;
  const zoom = clamp(1200 / (Math.abs(a.x - b.x) + 560), CAMERA.minZoom, CAMERA.maxZoom);
  const viewW = VIEW.width / zoom;
  const target = {
    zoom,
    left: clamp((a.x + b.x) / 2 - viewW / 2, 0, VIEW.width - viewW),
    top: Math.max(0, GROUND_Y - CAMERA.groundRow / zoom),
  };
  const cam = match.camera;
  if (!cam) match.camera = target;
  else for (const key of ['zoom', 'left', 'top']) cam[key] += (target[key] - cam[key]) * 0.18;
  const c = match.camera;
  c.left = clamp(c.left, 0, VIEW.width - VIEW.width / c.zoom);
  return c;
}

/** Training's key reminder under the clock. */
export function drawTrainingHint(ctx, training) {
  const text = `Dummy: ${training.dummy.toUpperCase()}  (1 stand · 2 block · 3 crouch)   ·   Tab hitboxes   ·   Esc menu`;
  outlinedText(ctx, text, VIEW.width / 2, 116, { size: 14, color: '#e9e2e6', width: 3 });
}

/** One full frame of the fight. */
export function drawMatch(ctx, match, time, options = {}) {
  ctx.save();
  if (match.shake > 0) {
    const s = match.shake;
    ctx.translate(Math.sin(time * 1.7) * s, Math.cos(time * 2.3) * s * 0.6);
  }
  const cam = updateCamera(match);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.left, -cam.top);
  drawStage(ctx, match.stage, time);
  for (const p of match.projectiles) drawWave(ctx, p, time);
  drawSuperFlash(ctx, match);
  const [a, b] = match.fighters;
  const order = b.state === 'attack' && a.state !== 'attack' ? [a, b] : a.state === 'attack' && b.state !== 'attack' ? [b, a] : [a, b];
  for (const f of order) drawFighter(ctx, f, { time });
  if (options.training) {
    drawBoxes(ctx, match);
    drawReachRuler(ctx, a);
  }
  drawEffects(ctx, options.effects);
  ctx.restore();
  drawSuperName(ctx, match);
  drawHud(ctx, match, time);
  if (options.training) drawFrameData(ctx, match, options.training);
}
