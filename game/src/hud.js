// The fight HUD: both health bars with the draining damage chunk, names, emblems and round pips,
// the round clock, the surge meters, the combo counter, and the round banners (ROUND N, FIGHT!,
// K.O., TIME, who won the round).
import { FONT_DISPLAY, METER_MAX, VIEW } from './config.js';
import { secondsLeft } from './match.js';
import { INK, outlinedText, polygon, rgba, roundRect, shade } from './paint.js';
import { STAGES } from './stages.js';

const BAR = { y: 34, h: 30, inner: 56, outer: 548 };

function barPoints(side, x0, x1, y, h) {
  if (side === 0) return [[x0 + 14, y], [x1, y], [x1 - 14, y + h], [x0, y + h]];
  const a = VIEW.width - x1;
  const b = VIEW.width - x0;
  return [[a, y], [b - 14, y], [b, y + h], [a + 14, y + h]];
}

function drawHealthBar(ctx, fighter, side, time) {
  const { y, h, inner, outer } = BAR;
  const x0 = VIEW.width / 2 - outer - 22;
  const x1 = VIEW.width / 2 - inner;
  const width = x1 - x0;
  polygon(ctx, barPoints(side, x0 - 6, x1 + 6, y - 6, h + 12), '#1d1418', INK, 4);
  const frac = Math.max(0, fighter.health / fighter.def.health);
  const lag = Math.max(0, fighter.lagHealth / fighter.def.health);
  // Bars drain toward the outside edge so the full end always sits by the clock.
  const span = (f) => (side === 0 ? [x1 - width * f, x1] : [x1 - width * f, x1]);
  const [l0, l1] = span(lag);
  polygon(ctx, barPoints(side, l0, l1, y, h), '#f4f1e6', null);
  const [h0, h1] = span(frac);
  const low = frac < 0.3;
  const pulse = low ? 0.15 + Math.sin(time * 0.25) * 0.15 : 0;
  const color = low ? shade('#e8452c', pulse) : frac < 0.6 ? '#f2b33d' : '#f5d04a';
  if (frac > 0) polygon(ctx, barPoints(side, h0, h1, y, h), color, null);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  const [g0, g1] = side === 0 ? [h0 + 6, h1] : [VIEW.width - h1, VIEW.width - h0 - 6];
  if (frac > 0) ctx.fillRect(g0, y + 3, Math.max(0, g1 - g0), 6);
}

function drawEmblem(ctx, fighter, x, y) {
  const pal = fighter.def.palette;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x - 8, y - 8, 4, x, y, 28);
  g.addColorStop(0, shade(pal.main, 0.25));
  g.addColorStop(1, shade(pal.main, -0.35));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  outlinedText(ctx, fighter.def.name[0], x, y + 2, { size: 30, font: FONT_DISPLAY, color: pal.trim, width: 4 });
}

function drawNamePlate(ctx, match, fighter, side) {
  const nameX = side === 0 ? 92 : VIEW.width - 92;
  const who = side === 0 ? 'P1' : match.mode === 'cpu' ? 'CPU' : match.mode === 'training' ? 'DUMMY' : 'P2';
  const tagW = who.length * 11 + 16;
  const tagX = side === 0 ? nameX : nameX - tagW;
  roundRect(ctx, tagX, BAR.y + BAR.h + 14, tagW, 24, 6);
  ctx.fillStyle = side === 0 ? '#ff8a4c' : '#5ab8ff';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  outlinedText(ctx, who, tagX + tagW / 2, BAR.y + BAR.h + 27, { size: 15, width: 3 });
  const textX = side === 0 ? nameX + tagW + 10 : nameX - tagW - 10;
  outlinedText(ctx, fighter.def.name, textX, BAR.y + BAR.h + 26, { size: 22, align: side === 0 ? 'left' : 'right', width: 5 });
  const emblemX = side === 0 ? 42 : VIEW.width - 42;
  drawEmblem(ctx, fighter, emblemX, BAR.y + BAR.h + 12);
  for (let i = 0; i < 2; i += 1) {
    const px = side === 0 ? VIEW.width / 2 - 78 - i * 30 : VIEW.width / 2 + 78 + i * 30;
    const py = BAR.y + BAR.h + 24;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = match.wins[side] > i ? '#ffd84a' : '#3a2f34';
    ctx.beginPath();
    ctx.arc(px, py, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawClock(ctx, match) {
  const x = VIEW.width / 2;
  roundRect(ctx, x - 44, 18, 88, 66, 12);
  ctx.fillStyle = '#1d1418';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  const text = match.mode === 'training' ? '∞' : String(secondsLeft(match));
  const urgent = match.mode !== 'training' && secondsLeft(match) <= 10;
  outlinedText(ctx, text, x, 52, { size: 42, font: FONT_DISPLAY, color: urgent ? '#ff7a5a' : '#ffffff', width: 6 });
  if (match.mode !== 'training') {
    const where = STAGES[match.stage]?.name ?? '';
    outlinedText(ctx, `ROUND ${match.round}  ·  ${where}`, x, 116, { size: 14, color: '#e8dccf', width: 4 });
  }
}

function drawMeter(ctx, fighter, side, time) {
  const w = 300;
  const h = 16;
  const y = VIEW.height - 44;
  const x = side === 0 ? 40 : VIEW.width - 40 - w;
  const frac = fighter.meter / METER_MAX;
  const full = frac >= 1;
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 8);
  ctx.fillStyle = INK;
  ctx.fill();
  const fillW = w * frac;
  const fx = side === 0 ? x : x + w - fillW;
  const glow = fighter.def.palette.glow;
  ctx.fillStyle = full ? rgba(glow, 0.75 + Math.sin(time * 0.3) * 0.25) : shade(glow, -0.35);
  roundRect(ctx, fx, y, Math.max(0, fillW), h, 6);
  ctx.fill();
  const label = full ? 'SURGE READY  ·  HEAVY + SPECIAL' : 'SURGE';
  outlinedText(ctx, label, side === 0 ? x : x + w, y - 16, { size: 15, align: side === 0 ? 'left' : 'right', color: full ? '#ffffff' : '#c9bfc4', width: 4 });
}

function drawCombo(ctx, match) {
  match.fighters.forEach((victim, i) => {
    const show = victim.comboTaken >= 2 && (victim.state === 'hitstun' || victim.state === 'launched' || (victim.state === 'down' && victim.stateFrame < 40));
    if (!show) return;
    const attackerSide = 1 - i;
    const x = attackerSide === 0 ? 70 : VIEW.width - 70;
    const align = attackerSide === 0 ? 'left' : 'right';
    outlinedText(ctx, `${victim.comboTaken} HITS`, x, 190, { size: 46, align, font: FONT_DISPLAY, color: '#ffd84a', width: 8 });
    outlinedText(ctx, `${victim.comboDamage} DAMAGE`, x, 228, { size: 18, align, color: '#ffffff', width: 5 });
  });
}

function banner(ctx, text, sub, color, progress) {
  const y = VIEW.height * 0.4;
  const grow = Math.min(1, progress * 4);
  ctx.fillStyle = `rgba(10,6,10,${0.55 * grow})`;
  ctx.fillRect(0, y - 70 * grow, VIEW.width, 140 * grow);
  ctx.fillStyle = rgba(color, 0.9 * grow);
  ctx.fillRect(0, y - 70 * grow, VIEW.width, 4);
  ctx.fillRect(0, y + 70 * grow - 4, VIEW.width, 4);
  const size = 92 * (0.8 + 0.2 * grow);
  outlinedText(ctx, text, VIEW.width / 2, y - (sub ? 10 : 0), { size, font: FONT_DISPLAY, color, width: 10 });
  if (sub) outlinedText(ctx, sub, VIEW.width / 2, y + 48, { size: 24, color: '#ffffff', width: 5 });
}

function drawBanners(ctx, match) {
  const f = match.phaseFrame;
  if (match.phase === 'intro') {
    if (f < 70) banner(ctx, `ROUND ${match.round}`, match.wins.some((w) => w === 1) && match.wins[0] === match.wins[1] ? 'DECIDING ROUND' : '', '#f5d04a', f / 70);
    else banner(ctx, 'FIGHT!', '', '#ff8a4c', (f - 70) / 40);
  } else if (match.phase === 'fight' && f < 30 && match.mode !== 'training') {
    ctx.globalAlpha = 1 - f / 30;
    banner(ctx, 'FIGHT!', '', '#ff8a4c', 1);
    ctx.globalAlpha = 1;
  } else if (match.phase === 'ko') {
    const text = match.endReason === 'time' ? 'TIME' : match.roundWinner < 0 ? 'DOUBLE K.O.' : 'K.O.';
    banner(ctx, text, '', '#ff5a3c', f / 40);
  } else if (match.phase === 'roundEnd') {
    const w = match.roundWinner;
    const name = w < 0 ? 'DRAW' : `${match.fighters[w].def.name.split(' ')[0]} WINS`;
    const last = match.results[match.results.length - 1];
    const sub = w < 0 ? `ROUND ${match.round}` : `ROUND ${match.round}${last && last.perfect ? '  ·  FLAWLESS' : ''}  ·  ${match.wins[0]} – ${match.wins[1]}`;
    banner(ctx, name, sub, w < 0 ? '#ffffff' : match.fighters[w].def.palette.glow, f / 40);
  }
}

/** Everything drawn over the fight. */
export function drawHud(ctx, match, time) {
  match.fighters.forEach((f, side) => drawHealthBar(ctx, f, side, time));
  match.fighters.forEach((f, side) => drawNamePlate(ctx, match, f, side));
  drawClock(ctx, match);
  // Training keeps both meters full, so it shows no meters and leaves the floor to the reach rulers.
  if (match.mode !== 'training') match.fighters.forEach((f, side) => drawMeter(ctx, f, side, time));
  drawCombo(ctx, match);
  drawBanners(ctx, match);
}
