// The menus around the fight, each drawn on the canvas and driven by keyboard or mouse: title,
// how to play, fighter select (two cursors, stat bars and every move's reach and frames), stage
// select, pause with move lists, and the match result with each player's numbers.
import { FONT_DISPLAY, GROUND_Y, KEY_LABELS, VIEW } from './config.js';
import { drawFighter } from './fighter-render.js';
import { INK, outlinedText, rgba, roundRect, shade } from './paint.js';
import { POSES } from './poses.js';
import { MOVE_ORDER, ROSTER, moveReach } from './roster.js';
import { STAGES, drawStage } from './stages.js';

export const TITLE_ITEMS = [
  { id: 'versus', label: 'VERSUS', hint: 'Two players, one keyboard' },
  { id: 'cpu', label: 'VS CPU', hint: 'Play the coast\'s wardens' },
  { id: 'training', label: 'TRAINING', hint: 'Hitboxes, reach and frame data' },
  { id: 'howto', label: 'HOW TO PLAY', hint: 'Controls and rules' },
];

/** A clickable area; the main loop tests clicks against the last frame's buttons. */
function button(app, x, y, w, h, onClick) {
  app.buttons.push({ x, y, w, h, onClick });
  const m = app.mouse;
  return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
}

function panel(ctx, x, y, w, h, edge = '#5a4a52', fill = 'rgba(16,11,16,0.86)') {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

/** A fighter standing for a menu: a stand-in body at (x, feet y) facing `facing`. */
function menuFighter(def, x, y, facing, scale) {
  return {
    def, x, y, facing, vx: 0, flash: 0, state: 'menu', stateFrame: 0, grounded: true,
    trail: [],
    scale,
  };
}

function paintFighter(ctx, f, time, pose) {
  const breathe = Math.sin(time * 0.08) * 2;
  const p = POSES[pose] ?? POSES.idle;
  drawFighter(ctx, f, { pose: { ...p, t: p.t + breathe * 0.5 }, time, scale: f.scale, trail: false });
}

function drawLogo(ctx, x, y, size) {
  outlinedText(ctx, 'SALTGLASS', x, y, { size, font: FONT_DISPLAY, color: '#f3e6c8', width: size * 0.14 });
  outlinedText(ctx, 'DUEL', x, y + size * 0.82, { size: size * 0.62, font: FONT_DISPLAY, color: '#ff9a4c', width: size * 0.1 });
}

export function drawTitle(ctx, app, time) {
  drawStage(ctx, 0, time);
  ctx.fillStyle = 'rgba(8,6,14,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const left = menuFighter(ROSTER[0], 250, GROUND_Y, 1, 1.25);
  const right = menuFighter(ROSTER[1], 1030, GROUND_Y, -1, 1.25);
  paintFighter(ctx, left, time, 'hSlamWind');
  paintFighter(ctx, right, time, 'rLungeWind');
  drawLogo(ctx, VIEW.width / 2, 150, 104);
  outlinedText(ctx, 'Four wardens of the Ember Coast settle it on the tideline. Best of three.', VIEW.width / 2, 290, { size: 20, color: '#e3d6dc', width: 4 });
  TITLE_ITEMS.forEach((item, i) => {
    const w = 360;
    const h = 58;
    const x = VIEW.width / 2 - w / 2;
    const y = 340 + i * 72;
    const hover = button(app, x, y, w, h, () => app.chooseTitle(i));
    if (hover) app.titleIndex = i;
    const on = app.titleIndex === i;
    panel(ctx, x, y, w, h, on ? '#ffb35a' : '#4a3c44', on ? 'rgba(60,30,20,0.92)' : 'rgba(16,11,16,0.8)');
    outlinedText(ctx, item.label, VIEW.width / 2, y + 22, { size: 26, font: FONT_DISPLAY, color: on ? '#ffd28a' : '#e9e0e4', width: 5 });
    outlinedText(ctx, item.hint, VIEW.width / 2, y + 45, { size: 13, color: '#b9aab2', width: 3 });
  });
  outlinedText(ctx, 'W/S or ↑/↓ to choose · F, comma or Enter to confirm · mouse works everywhere', VIEW.width / 2, VIEW.height - 30, { size: 15, color: '#c9bcc3', width: 3 });
}

export function drawHowTo(ctx, app, time) {
  drawStage(ctx, 2, time);
  ctx.fillStyle = 'rgba(8,6,14,0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'HOW TO PLAY', VIEW.width / 2, 60, { size: 48, font: FONT_DISPLAY, color: '#f3e6c8', width: 8 });
  KEY_LABELS.forEach((keys, i) => {
    const x = i === 0 ? 80 : 680;
    panel(ctx, x, 110, 520, 210, i === 0 ? '#ff8a4c' : '#5ab8ff');
    outlinedText(ctx, i === 0 ? 'PLAYER 1' : 'PLAYER 2', x + 24, 140, { size: 24, align: 'left', font: FONT_DISPLAY, color: i === 0 ? '#ffb38a' : '#9fd4ff', width: 5 });
    const rows = [['Move / jump / crouch', keys.move], ['Light attack', keys.light], ['Heavy attack', keys.heavy], ['Special', keys.special], ['Throw', `${keys.light} + ${keys.heavy}`]];
    rows.forEach(([what, key], r) => {
      outlinedText(ctx, what, x + 24, 180 + r * 27, { size: 17, align: 'left', width: 3, color: '#ddd3d8' });
      outlinedText(ctx, key, x + 496, 180 + r * 27, { size: 17, align: 'right', width: 3, color: '#ffffff' });
    });
  });
  panel(ctx, 80, 340, 1120, 380);
  const rules = [
    ['Block', 'Hold away from your opponent. Stand to stop overheads (jump-ins, Anvil Drop); crouch to stop lows.'],
    ['Throw', 'Light + Heavy up close beats a block. Throw back at the same moment to tech it.'],
    ['Counter hit', 'Hit someone while their move is still winding up for extra damage and stun.'],
    ['Cancels', 'A light or low that connects can cancel into Heavy or Special; Heavy cancels into Special.'],
    ['Surge', 'The meter fills as you hit and get hit. Full: press Heavy + Special for your super.'],
    ['Reach & recovery', 'Every move has its own reach and recovery. Make them whiff, then punish.'],
    ['Dash', 'Double-tap forward to rush in; double-tap back to hop away, untouchable for its first frames.'],
    ['Rounds', '60 seconds a round, first to two rounds. On time, the higher health share wins.'],
    ['Extras', 'Esc pauses with move lists. M mutes. In training: Tab shows hitboxes, 1/2/3 sets the dummy.'],
  ];
  rules.forEach(([head, text], i) => {
    outlinedText(ctx, head, 110, 374 + i * 38, { size: 18, align: 'left', color: '#ffd28a', width: 3 });
    outlinedText(ctx, text, 300, 374 + i * 38, { size: 16, align: 'left', color: '#e6dde2', width: 3 });
  });
  const hover = button(app, VIEW.width / 2 - 120, 738, 240, 46, () => app.back());
  panel(ctx, VIEW.width / 2 - 120, 738, 240, 46, hover ? '#ffb35a' : '#4a3c44');
  outlinedText(ctx, 'BACK', VIEW.width / 2, 761, { size: 22, font: FONT_DISPLAY, width: 4 });
}

function statBar(ctx, label, value, x, y, color) {
  outlinedText(ctx, label, x, y, { size: 13, align: 'left', color: '#cfc4ca', width: 3 });
  ctx.fillStyle = '#2a2026';
  ctx.fillRect(x + 70, y - 6, 140, 12);
  ctx.fillStyle = color;
  ctx.fillRect(x + 70, y - 6, 140 * Math.max(0.05, Math.min(1, value)), 12);
}

/** The detail panel for the fighter under a player's cursor: stats and every move's numbers. */
function drawFighterSheet(ctx, def, x, y, w, side, locked) {
  const glow = def.palette.glow;
  panel(ctx, x, y, w, 338, locked ? glow : side === 0 ? '#ff8a4c' : '#5ab8ff');
  outlinedText(ctx, def.name, x + 20, y + 26, { size: 24, align: 'left', font: FONT_DISPLAY, color: shade(glow, 0.2), width: 5 });
  outlinedText(ctx, def.title, x + 20, y + 52, { size: 15, align: 'left', color: '#cfc4ca', width: 3 });
  outlinedText(ctx, def.blurb, x + 20, y + 76, { size: 13, align: 'left', color: '#e8e0e4', width: 3 });
  const reach = Math.max(moveReach(def.moves.light), moveReach(def.moves.heavy));
  statBar(ctx, 'HEALTH', def.health / 1100, x + 20, y + 104, '#f5d04a');
  statBar(ctx, 'SPEED', def.walk / 4.6, x + 20, y + 124, '#7fe0c9');
  statBar(ctx, 'REACH', reach / 210, x + 270, y + 104, '#ff8a4c');
  statBar(ctx, 'POWER', def.moves.heavy.damage / 150, x + 270, y + 124, '#ff5a7a');
  outlinedText(ctx, 'MOVE', x + 20, y + 150, { size: 11, align: 'left', color: '#9d8f96', width: 2 });
  outlinedText(ctx, 'REACH', x + 250, y + 150, { size: 11, align: 'left', color: '#9d8f96', width: 2 });
  outlinedText(ctx, 'START / ACTIVE / RECOVER', x + 362, y + 150, { size: 11, align: 'left', color: '#9d8f96', width: 2 });
  MOVE_ORDER.forEach((key, i) => {
    const move = def.moves[key];
    const ry = y + 170 + i * 23;
    outlinedText(ctx, move.name, x + 20, ry, { size: 14, align: 'left', color: '#ffffff', width: 3 });
    outlinedText(ctx, key === 'light' || key === 'heavy' || key === 'special' ? key.toUpperCase() : key === 'low' ? 'DOWN+L' : key === 'air' ? 'AIR' : key === 'super' ? 'H+S' : 'L+H', x + 196, ry, { size: 10, align: 'left', color: '#9d8f96', width: 2 });
    const r = moveReach(move);
    const barW = r === Infinity ? 70 : Math.min(70, (r / 240) * 70);
    ctx.fillStyle = r === Infinity ? rgba(glow, 0.9) : '#ff8a4c';
    ctx.fillRect(x + 250, ry - 4, barW, 8);
    outlinedText(ctx, r === Infinity ? 'WAVE' : String(r), x + 324, ry, { size: 11, align: 'left', color: '#ffd6b8', width: 2 });
    const scale = 1.7;
    let cx = x + 362;
    for (const [frames, color] of [[move.startup, '#7fd0ff'], [move.active, '#ff5a3c'], [move.recovery, '#857b84']]) {
      ctx.fillStyle = color;
      ctx.fillRect(cx, ry - 5, Math.max(2, frames * scale - 1), 10);
      cx += frames * scale;
    }
    outlinedText(ctx, `${move.startup}/${move.active}/${move.recovery}`, cx + 6, ry, { size: 11, align: 'left', color: '#cfc4ca', width: 2 });
  });
}

export function drawSelect(ctx, app, time) {
  drawStage(ctx, 1, time);
  ctx.fillStyle = 'rgba(8,6,14,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'CHOOSE YOUR WARDEN', VIEW.width / 2, 40, { size: 38, font: FONT_DISPLAY, color: '#f3e6c8', width: 7 });
  const cardW = 230;
  const gap = 24;
  const x0 = VIEW.width / 2 - (ROSTER.length * cardW + (ROSTER.length - 1) * gap) / 2;
  ROSTER.forEach((def, i) => {
    const x = x0 + i * (cardW + gap);
    const y = 74;
    const h = 290;
    button(app, x, y, cardW, h, () => app.clickFighter(i));
    const p1 = app.cursor[0] === i;
    const p2 = app.cursor[1] === i;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, rgba(shade(def.palette.main, -0.3), 0.9));
    g.addColorStop(1, 'rgba(14,10,16,0.92)');
    roundRect(ctx, x, y, cardW, h, 16);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = p1 || p2 ? 6 : 3;
    ctx.strokeStyle = p1 && p2 ? '#ffffff' : p1 ? '#ff8a4c' : p2 ? '#5ab8ff' : '#3c3036';
    ctx.stroke();
    ctx.save();
    roundRect(ctx, x, y, cardW, h, 16);
    ctx.clip();
    const pose = app.locked[0] && p1 ? 'win' : app.locked[1] && p2 ? 'win' : 'idle';
    // Smaller and set back from the facing side, so hammer, blade and oar all stay inside the card.
    const facing = i < 2 ? 1 : -1;
    paintFighter(ctx, menuFighter(def, x + cardW / 2 - facing * 34, y + h - 54, facing, 0.64), time + i * 20, pose);
    ctx.restore();
    outlinedText(ctx, def.name.split(' ')[0], x + cardW / 2, y + h - 30, { size: 24, font: FONT_DISPLAY, color: shade(def.palette.glow, 0.1), width: 5 });
    outlinedText(ctx, def.name.split(' ')[1], x + cardW / 2, y + h - 10, { size: 12, color: '#cfc4ca', width: 3 });
    if (p1) tag(ctx, x + 12, y + 12, app.locked[0] ? 'P1 ✓' : 'P1', '#ff8a4c');
    const other = app.mode === 'cpu' ? 'CPU' : app.mode === 'training' ? 'DUMMY' : 'P2';
    if (p2) tag(ctx, x + cardW - 72, y + 12, app.locked[1] ? `${other} ✓` : other, '#5ab8ff', other.length > 3 ? 84 : 60);
  });
  drawFighterSheet(ctx, ROSTER[app.cursor[0]], 40, 384, 590, 0, app.locked[0]);
  drawFighterSheet(ctx, ROSTER[app.cursor[1]], 650, 384, 590, 1, app.locked[1]);
  const opponent = app.mode === 'cpu' ? 'the CPU\'s' : 'the dummy\'s';
  const hint = app.mode !== 'versus'
    ? (app.locked[0] ? `Now pick ${opponent} warden with A/D and F` : 'A/D to choose · F to lock · G to go back · or click a card')
    : 'P1: A/D then F    ·    P2: ←/→ then comma    ·    or click a card (right-click for P2)';
  outlinedText(ctx, hint, VIEW.width / 2, VIEW.height - 40, { size: 16, color: '#e3d6dc', width: 4 });
}

function tag(ctx, x, y, text, color, w = 60) {
  const left = x + 60 - w;
  roundRect(ctx, left, y, w, 30, 8);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  outlinedText(ctx, text, left + w / 2, y + 16, { size: 16, width: 3 });
}

export function drawStageSelect(ctx, app, time) {
  drawStage(ctx, app.stageIndex, time);
  ctx.fillStyle = 'rgba(8,6,14,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'CHOOSE THE GROUND', VIEW.width / 2, 70, { size: 42, font: FONT_DISPLAY, color: '#f3e6c8', width: 7 });
  const w = 360;
  const h = 225;
  STAGES.forEach((stage, i) => {
    const x = VIEW.width / 2 - (3 * w + 2 * 30) / 2 + i * (w + 30);
    const y = 220;
    const hover = button(app, x, y, w, h + 70, () => app.clickStage(i));
    if (hover) app.stageIndex = i;
    ctx.save();
    roundRect(ctx, x, y, w, h, 14);
    ctx.clip();
    ctx.translate(x, y);
    ctx.scale(w / VIEW.width, h / VIEW.height);
    drawStage(ctx, i, time);
    ctx.restore();
    roundRect(ctx, x, y, w, h, 14);
    ctx.lineWidth = app.stageIndex === i ? 6 : 3;
    ctx.strokeStyle = app.stageIndex === i ? '#ffb35a' : '#3c3036';
    ctx.stroke();
    outlinedText(ctx, stage.name, x + w / 2, y + h + 26, { size: 22, font: FONT_DISPLAY, color: app.stageIndex === i ? '#ffd28a' : '#e9e0e4', width: 5 });
    outlinedText(ctx, stage.subtitle, x + w / 2, y + h + 52, { size: 14, color: '#cfc4ca', width: 3 });
  });
  const [a, b] = app.picks.map((i) => ROSTER[i]);
  outlinedText(ctx, `${a.name}   vs   ${b.name}`, VIEW.width / 2, 620, { size: 28, font: FONT_DISPLAY, color: '#ffffff', width: 6 });
  outlinedText(ctx, 'A/D or ←/→ to choose · F, comma, Enter or click to fight · G or Esc to go back', VIEW.width / 2, VIEW.height - 40, { size: 16, color: '#e3d6dc', width: 4 });
}

function moveListColumn(ctx, def, x, y) {
  outlinedText(ctx, def.name, x, y, { size: 22, align: 'left', font: FONT_DISPLAY, color: def.palette.glow, width: 4 });
  MOVE_ORDER.forEach((key, i) => {
    const move = def.moves[key];
    outlinedText(ctx, move.name, x, y + 36 + i * 30, { size: 16, align: 'left', width: 3 });
    outlinedText(ctx, move.input, x + 200, y + 36 + i * 30, { size: 13, align: 'left', color: '#cfc4ca', width: 3 });
  });
}

export const PAUSE_ITEMS = ['RESUME', 'FIGHTER SELECT', 'TITLE'];

export function drawPause(ctx, app) {
  ctx.fillStyle = 'rgba(8,6,14,0.92)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'PAUSED', VIEW.width / 2, 90, { size: 56, font: FONT_DISPLAY, color: '#f3e6c8', width: 8 });
  const [a, b] = app.match.fighters;
  moveListColumn(ctx, a.def, 120, 190);
  moveListColumn(ctx, b.def, 700, 190);
  PAUSE_ITEMS.forEach((label, i) => {
    const x = VIEW.width / 2 - 470 + i * 330;
    const hover = button(app, x, 640, 280, 56, () => app.choosePause(i));
    if (hover) app.pauseIndex = i;
    const on = app.pauseIndex === i;
    panel(ctx, x, 640, 280, 56, on ? '#ffb35a' : '#4a3c44', on ? 'rgba(60,30,20,0.92)' : 'rgba(16,11,16,0.86)');
    outlinedText(ctx, label, x + 140, 668, { size: 22, font: FONT_DISPLAY, color: on ? '#ffd28a' : '#ffffff', width: 4 });
  });
  outlinedText(ctx, 'A/D or ←/→ to choose · F or Enter to confirm · Esc to resume · M to mute', VIEW.width / 2, 740, { size: 16, color: '#cfc4ca', width: 3 });
}

/** The match result, drawn over the frozen last frame of the fight. */
export function drawResults(ctx, app, time) {
  const match = app.match;
  const w = match.matchWinner;
  const winner = match.fighters[w];
  const loser = match.fighters[1 - w];
  // Only the stage behind the result: the fight itself (HUD, both bodies) is not drawn here.
  drawStage(ctx, match.stage, time);
  ctx.fillStyle = 'rgba(8,6,14,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = winner.def.palette.glow;
  const g = ctx.createRadialGradient(320, 520, 20, 320, 520, 360);
  g.addColorStop(0, rgba(glow, 0.35));
  g.addColorStop(1, rgba(glow, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 160, 700, 640);
  paintFighter(ctx, menuFighter(winner.def, 320, 690, 1, 1.45), time, 'win');
  outlinedText(ctx, w === 0 ? 'PLAYER 1 WINS THE MATCH' : app.mode === 'cpu' ? 'THE CPU WINS THE MATCH' : 'PLAYER 2 WINS THE MATCH', VIEW.width / 2, 56, { size: 26, color: '#cfc4ca', width: 5 });
  outlinedText(ctx, winner.def.name, VIEW.width / 2, 112, { size: 70, font: FONT_DISPLAY, color: shade(glow, 0.15), width: 10 });
  outlinedText(ctx, `defeats ${loser.def.name}  ·  ${match.wins[w]} rounds to ${match.wins[1 - w]}`, VIEW.width / 2, 168, { size: 22, color: '#ffffff', width: 5 });
  const px = 640;
  panel(ctx, px, 210, 580, 400);
  outlinedText(ctx, 'ROUND BY ROUND', px + 24, 240, { size: 16, align: 'left', color: '#9d8f96', width: 3 });
  match.results.forEach((r, i) => {
    const who = r.winner < 0 ? 'Draw' : match.fighters[r.winner].def.name.split(' ')[0];
    const how = r.reason === 'time' ? 'on time' : r.perfect ? 'FLAWLESS K.O.' : 'by K.O.';
    const color = r.winner < 0 ? '#ffffff' : match.fighters[r.winner].def.palette.glow;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px + 36, 274 + i * 32, 8, 0, Math.PI * 2);
    ctx.fill();
    outlinedText(ctx, `Round ${r.round}: ${who} ${how}`, px + 56, 274 + i * 32, { size: 18, align: 'left', width: 3 });
  });
  const sy = 400;
  outlinedText(ctx, 'NUMBERS', px + 24, sy, { size: 16, align: 'left', color: '#9d8f96', width: 3 });
  outlinedText(ctx, match.fighters[0].def.name.split(' ')[0], px + 330, sy, { size: 16, color: match.fighters[0].def.palette.glow, width: 3 });
  outlinedText(ctx, match.fighters[1].def.name.split(' ')[0], px + 480, sy, { size: 16, color: match.fighters[1].def.palette.glow, width: 3 });
  const rows = [['Hits landed', 'hits'], ['Best combo', 'maxCombo'], ['Damage dealt', 'damage'], ['Attacks blocked', 'blocked']];
  rows.forEach(([label, key], i) => {
    const y = sy + 38 + i * 38;
    outlinedText(ctx, label, px + 24, y, { size: 18, align: 'left', width: 3 });
    match.fighters.forEach((f, side) => outlinedText(ctx, String(f.stats[key]), px + 330 + side * 150, y, { size: 22, width: 4 }));
  });
  const items = [['REMATCH', () => app.rematch()], ['NEW FIGHTERS', () => app.toSelect()], ['TITLE', () => app.toTitle()]];
  items.forEach(([label, fn], i) => {
    const x = px + i * 196;
    const hover = button(app, x, 640, 184, 56, fn);
    if (hover) app.resultIndex = i;
    const on = app.resultIndex === i;
    panel(ctx, x, 640, 184, 56, on ? '#ffb35a' : '#4a3c44', on ? 'rgba(60,30,20,0.92)' : 'rgba(16,11,16,0.86)');
    outlinedText(ctx, label, x + 92, 668, { size: 20, font: FONT_DISPLAY, color: on ? '#ffd28a' : '#ffffff', width: 4 });
  });
  outlinedText(ctx, 'A/D to choose · F or Enter to confirm', px + 290, 730, { size: 15, color: '#cfc4ca', width: 3 });
}
