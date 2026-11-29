// Hit sparks, guard flashes, dust and pop-up words. Combat leaves events; this turns them into
// short-lived visuals and paints them: a white-hot starburst with streaks for a clean hit, a blue
// hexagon shield for a block, an orange ring for armour, dust for landings and knockdowns.
import { GROUND_Y, FONT_DISPLAY } from './config.js';
import { outlinedText, rgba } from './paint.js';

export function createEffects(random) {
  return { items: [], random };
}

function push(effects, item) {
  effects.items.push({ age: 0, ...item });
}

function streaks(effects, x, y, dir, count, color, speed) {
  const r = effects.random;
  for (let i = 0; i < count; i += 1) {
    const angle = (dir > 0 ? 0 : Math.PI) + (r() - 0.5) * 2.2;
    const v = speed * (0.5 + r());
    push(effects, { kind: 'streak', x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 2, life: 14 + r() * 10, color });
  }
}

/** Turn this frame's combat events into visuals. */
export function spawnEffects(effects, events) {
  const r = effects.random;
  for (const e of events) {
    if (e.type === 'hit' || e.type === 'throw') {
      const size = 26 + Math.min(70, e.power * 0.34) + (e.counter ? 14 : 0);
      push(effects, { kind: 'burst', x: e.x, y: e.y, size, life: 16, spin: r() * Math.PI, color: e.glow, spikes: 9 + Math.floor(r() * 4), dir: e.dir });
      push(effects, { kind: 'ring', x: e.x, y: e.y, size: size * 0.6, life: 14, color: '#ffffff' });
      streaks(effects, e.x, e.y, e.dir, 8 + Math.floor(e.power / 20), e.glow, 9);
      if (e.counter) push(effects, { kind: 'word', x: e.x, y: e.y - size - 20, text: 'COUNTER!', life: 50, color: '#ffd84a' });
      if (e.type === 'throw') push(effects, { kind: 'word', x: e.x, y: e.y - 90, text: 'THROW', life: 40, color: '#ffffff' });
    } else if (e.type === 'block') {
      push(effects, { kind: 'shield', x: e.x, y: e.y, size: 34 + Math.min(30, e.power * 0.15), life: 14, dir: e.dir, level: e.level });
      streaks(effects, e.x, e.y, -e.dir, 5, '#bfe6ff', 6);
    } else if (e.type === 'armor') {
      push(effects, { kind: 'ring', x: e.x, y: e.y, size: 50, life: 16, color: '#ffb347' });
      push(effects, { kind: 'word', x: e.x, y: e.y - 70, text: 'ARMOUR', life: 36, color: '#ffb347' });
    } else if (e.type === 'tech') {
      push(effects, { kind: 'ring', x: e.x, y: e.y, size: 60, life: 18, color: '#ffffff' });
      push(effects, { kind: 'word', x: e.x, y: e.y - 40, text: 'TECH', life: 40, color: '#9fe8ff' });
    } else if (e.type === 'clash') {
      push(effects, { kind: 'burst', x: e.x, y: e.y, size: 60, life: 16, spin: 0, color: '#ffffff', spikes: 12, dir: 1 });
    } else if (e.type === 'trade') {
      push(effects, { kind: 'word', x: e.x, y: e.y, text: 'TRADE', life: 40, color: '#ffffff' });
    } else if (e.type === 'land' && e.hard) {
      for (let i = 0; i < 10; i += 1) push(effects, { kind: 'dust', x: e.x + (r() - 0.5) * 90, y: GROUND_Y - 4, vx: (r() - 0.5) * 3, vy: -r() * 2, size: 10 + r() * 14, life: 30 + r() * 16 });
    } else if (e.type === 'jump' || (e.type === 'land' && !e.hard)) {
      for (let i = 0; i < 4; i += 1) push(effects, { kind: 'dust', x: e.x + (r() - 0.5) * 40, y: GROUND_Y - 2, vx: (r() - 0.5) * 2, vy: -r(), size: 6 + r() * 6, life: 18 });
    }
  }
}

export function updateEffects(effects) {
  for (const p of effects.items) {
    p.age += 1;
    if (p.kind === 'streak') {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.5;
      p.vx *= 0.9;
    } else if (p.kind === 'dust') {
      p.x += p.vx;
      p.y += p.vy;
      p.size += 0.4;
    } else if (p.kind === 'word') p.y -= 0.6;
  }
  effects.items = effects.items.filter((p) => p.age < p.life);
}

function drawBurst(ctx, p) {
  const t = p.age / p.life;
  const size = p.size * (0.7 + t * 0.6);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.spin);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rgba(p.color, 0.9 * (1 - t));
  ctx.beginPath();
  for (let i = 0; i < p.spikes * 2; i += 1) {
    const angle = (i / (p.spikes * 2)) * Math.PI * 2;
    const len = i % 2 === 0 ? size * (i % 4 === 0 ? 1.25 : 0.9) : size * 0.28;
    ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${1 - t})`;
  ctx.beginPath();
  for (let i = 0; i < p.spikes * 2; i += 1) {
    const angle = (i / (p.spikes * 2)) * Math.PI * 2 + 0.1;
    const len = i % 2 === 0 ? size * 0.62 : size * 0.18;
    ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShield(ctx, p) {
  const t = p.age / p.life;
  const s = p.size * (0.9 + t * 0.3);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(0.55, 1);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
  }
  ctx.closePath();
  ctx.fillStyle = `rgba(110,190,255,${0.35 * (1 - t)})`;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = `rgba(200,235,255,${1 - t})`;
  ctx.stroke();
  ctx.restore();
}

export function drawEffects(ctx, effects) {
  for (const p of effects.items) {
    const t = p.age / p.life;
    if (p.kind === 'burst') drawBurst(ctx, p);
    else if (p.kind === 'shield') drawShield(ctx, p);
    else if (p.kind === 'ring') {
      ctx.strokeStyle = rgba(p.color, 1 - t);
      ctx.lineWidth = 5 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + t * 1.2), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'streak') {
      ctx.strokeStyle = rgba(p.color, 1 - t);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(210,200,185,${0.35 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'word') {
      ctx.globalAlpha = Math.min(1, (1 - t) * 2);
      outlinedText(ctx, p.text, p.x, p.y, { size: 30, color: p.color, font: FONT_DISPLAY, width: 7 });
      ctx.globalAlpha = 1;
    }
  }
}
