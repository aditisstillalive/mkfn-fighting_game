// Boot and the one loop. Owns the app state (which screen, mode, picks, the match), turns keys and
// clicks into menu actions, advances the fight in fixed 60 fps steps (input -> pads -> match ->
// sparks and sound) and paints the current screen, letterboxed to the window.
// ?shot=cover|select|training|result stages a scene for a screenshot instead of running the loop.
import { STEP, VIEW } from './config.js';
import { playEvents, toggleMute, unlockAudio } from './audio.js';
import { createCpu, driveCpu, driveDummy } from './cpu.js';
import { createEffects, spawnEffects, updateEffects } from './effects.js';
import { createKeyboard, createPad, feedPadFromKeyboard, menuAction } from './input.js';
import { createMatch, stepMatch } from './match.js';
import { createRandom } from './paint.js';
import { ROSTER } from './roster.js';
import { drawMatch } from './scene.js';
import { TITLE_ITEMS, drawHowTo, drawPause, drawResults, drawSelect, drawStageSelect, drawTitle } from './screens.js';
import { STAGES } from './stages.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
let layout = { scale: 1, ox: 0, oy: 0 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  layout = { scale, ox: (canvas.width - VIEW.width * scale) / 2, oy: (canvas.height - VIEW.height * scale) / 2, dpr };
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const dpr = layout.dpr || 1;
  return {
    x: ((event.clientX - rect.left) * dpr - layout.ox) / layout.scale,
    y: ((event.clientY - rect.top) * dpr - layout.oy) / layout.scale,
  };
}

const keyboard = createKeyboard(canvas, toLogical);
const seedParam = Number.parseInt(new URLSearchParams(window.location.search).get('seed') ?? '', 10);
const random = createRandom(Number.isInteger(seedParam) ? seedParam : Date.now());

export const app = {
  screen: 'title', mode: 'versus', titleIndex: 0, resultIndex: 0,
  cursor: [0, 1], locked: [false, false], picks: [0, 1], stageIndex: 0,
  match: null, effects: createEffects(random), pads: [createPad(), createPad()],
  cpu: createCpu(random), training: { boxes: true, dummy: 'stand', lastMove: null },
  buttons: [], mouse: keyboard.mouse, time: 0, sounds: [],
  say(text) { status.textContent = text; },
  chooseTitle(i) {
    app.titleIndex = i;
    const id = TITLE_ITEMS[i].id;
    app.sounds.push({ type: 'menu', ok: true });
    if (id === 'howto') { app.screen = 'howto'; return; }
    app.mode = id;
    app.toSelect();
  },
  back() { app.screen = 'title'; },
  toTitle() { app.screen = 'title'; app.match = null; },
  toSelect() {
    app.screen = 'select';
    app.locked = [false, false];
    app.say('Fighter select');
  },
  clickFighter(i, player) {
    const p = player ?? (app.mode === 'versus' ? (app.locked[0] ? 1 : 0) : app.locked[0] ? 1 : 0);
    if (app.locked[p]) return;
    app.cursor[p] = i;
    lockFighter(p);
  },
  clickStage(i) {
    app.stageIndex = i;
    startMatch();
  },
  resume() { app.screen = 'fight'; },
  rematch() {
    startMatch();
  },
};

function lockFighter(p) {
  app.locked[p] = true;
  app.picks[p] = app.cursor[p];
  app.sounds.push({ type: 'menu', ok: true });
  if (app.mode === 'training' && p === 0 && !app.locked[1]) {
    app.locked[1] = true;
    app.picks[1] = app.cursor[1];
  }
  if (app.locked[0] && app.locked[1]) {
    app.screen = 'stage';
    app.say(`${ROSTER[app.picks[0]].name} versus ${ROSTER[app.picks[1]].name}. Choose a stage.`);
  }
}

export function startMatch(options = {}) {
  app.pads.forEach((pad) => pad.clear());
  app.match = createMatch({ defs: app.picks.map((i) => ROSTER[i]), pads: app.pads, stage: app.stageIndex, mode: app.mode });
  app.effects.items = [];
  app.training.lastMove = null;
  app.screen = 'fight';
  app.resultIndex = 0;
  if (!options.quiet) app.say(`Round 1. ${ROSTER[app.picks[0]].name} versus ${ROSTER[app.picks[1]].name} at ${STAGES[app.stageIndex].name}.`);
}

/** One fixed step of the fight: pads from keyboard / CPU / dummy, the match, then its events. */
export function stepFight(keys, drivers = null) {
  const match = app.match;
  const [a, b] = match.fighters;
  if (drivers) drivers(match);
  else {
    feedPadFromKeyboard(app.pads[0], 0, keyboard.held, keys);
    if (app.mode === 'versus') feedPadFromKeyboard(app.pads[1], 1, keyboard.held, keys);
    else if (app.mode === 'cpu') driveCpu(app.cpu, app.pads[1], b, a, match);
    else driveDummy(app.training.dummy, app.pads[1], b, a, match);
  }
  stepMatch(match);
  for (const e of match.events) {
    if (e.type === 'swing' && e.side === 0) app.training.lastMove = e.key;
    if (e.type === 'roundko' || e.type === 'timeup') app.say(e.winner < 0 ? 'Round drawn.' : `${match.fighters[e.winner].def.name} takes the round.`);
    if (e.type === 'matchEnd') app.say(`${match.fighters[e.winner].def.name} wins the match.`);
  }
  spawnEffects(app.effects, match.events);
  app.sounds.push(...match.events);
  match.events = [];
  updateEffects(app.effects);
  if (match.phase === 'matchEnd' && match.phaseFrame > 70 && app.screen === 'fight') app.screen = 'results';
}

function moveCursor(p, dir) {
  if (app.locked[p]) return;
  app.cursor[p] = (app.cursor[p] + dir + ROSTER.length) % ROSTER.length;
  app.sounds.push({ type: 'menu', ok: false });
}

function handleMenuKey(code) {
  const a = menuAction(code);
  if (code === 'KeyM') { toggleMute(); return; }
  if (app.screen === 'fight') {
    if (code === 'Escape') { app.screen = 'pause'; return; }
    if (app.mode === 'training') {
      if (code === 'Tab') app.training.boxes = !app.training.boxes;
      if (code === 'Digit1') app.training.dummy = 'stand';
      if (code === 'Digit2') app.training.dummy = 'block';
      if (code === 'Digit3') app.training.dummy = 'crouch';
    }
    return;
  }
  if (!a) return;
  if (app.screen === 'title') {
    if (a.action === 'up') app.titleIndex = (app.titleIndex + TITLE_ITEMS.length - 1) % TITLE_ITEMS.length;
    if (a.action === 'down') app.titleIndex = (app.titleIndex + 1) % TITLE_ITEMS.length;
    if (a.action === 'ok') app.chooseTitle(app.titleIndex);
  } else if (app.screen === 'howto') {
    if (a.action === 'ok' || a.action === 'back') app.back();
  } else if (app.screen === 'select') {
    // In CPU and training modes P1's keys pick both fighters, one after the other.
    const p = app.mode === 'versus' ? a.player : app.locked[0] ? 1 : 0;
    if (a.action === 'back') {
      if (p >= 0 && app.locked[p]) app.locked[p] = false;
      else if (app.mode !== 'versus' && app.locked[0]) app.locked[0] = false;
      else app.screen = 'title';
      return;
    }
    if (p < 0) {
      if (a.action === 'ok') lockFighter(app.locked[0] ? 1 : 0);
      return;
    }
    if (a.action === 'left') moveCursor(p, -1);
    if (a.action === 'right') moveCursor(p, 1);
    if (a.action === 'ok' && !app.locked[p]) lockFighter(p);
  } else if (app.screen === 'stage') {
    if (a.action === 'left') app.stageIndex = (app.stageIndex + STAGES.length - 1) % STAGES.length;
    if (a.action === 'right') app.stageIndex = (app.stageIndex + 1) % STAGES.length;
    if (a.action === 'ok') startMatch();
    if (a.action === 'back') { app.screen = 'select'; app.locked = [false, false]; }
  } else if (app.screen === 'pause') {
    if (a.action === 'back' || a.action === 'ok') app.resume();
  } else if (app.screen === 'results') {
    if (a.action === 'left') app.resultIndex = (app.resultIndex + 2) % 3;
    if (a.action === 'right') app.resultIndex = (app.resultIndex + 1) % 3;
    if (a.action === 'ok') [app.rematch, app.toSelect, app.toTitle][app.resultIndex]();
    if (a.action === 'back') app.toSelect();
  }
}

function handleClick(click) {
  if (app.screen === 'select') {
    const hit = app.buttons.find((b) => click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
    if (hit) {
      if (click.button === 2 && app.mode === 'versus') {
        const index = app.buttons.indexOf(hit);
        app.clickFighter(index, 1);
      } else hit.onClick();
    }
    return;
  }
  if (app.screen === 'fight') return;
  for (const b of app.buttons) {
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      b.onClick();
      return;
    }
  }
}

/** Paint the current screen into the logical 1280x800 view. */
export function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07050a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(layout.scale, 0, 0, layout.scale, layout.ox, layout.oy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
  app.buttons = [];
  const t = app.time;
  if (app.screen === 'title') drawTitle(ctx, app, t);
  else if (app.screen === 'howto') drawHowTo(ctx, app, t);
  else if (app.screen === 'select') drawSelect(ctx, app, t);
  else if (app.screen === 'stage') drawStageSelect(ctx, app, t);
  else if (app.match) {
    drawMatch(ctx, app.match, t, { effects: app.effects, training: app.mode === 'training' && app.training.boxes ? app.training : null });
    if (app.mode === 'training') drawTrainingHint(ctx);
    if (app.screen === 'pause') drawPause(ctx, app);
    if (app.screen === 'results') drawResults(ctx, app, t);
  }
  ctx.restore();
}

function drawTrainingHint(ctx2) {
  const d = app.training.dummy;
  ctx2.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillStyle = 'rgba(255,255,255,0.8)';
  ctx2.fillText(`Dummy: ${d.toUpperCase()}  (1 stand · 2 block · 3 crouch)   ·   Tab hitboxes   ·   Esc menu`, VIEW.width / 2, 116);
}

let last = 0;
let carry = 0;
/** Presses wait here until a fight step reads them, so none is lost on a frame with no step. */
let pending = [];
function frame(now) {
  const dt = last ? Math.min(0.25, (now - last) / 1000) : STEP;
  last = now;
  carry += dt;
  const { keys, clicks } = keyboard.drain();
  if (keys.length || clicks.length) unlockAudio();
  for (const code of keys) handleMenuKey(code);
  for (const click of clicks) handleClick(click);
  if (app.screen === 'fight') pending.push(...keys);
  else pending = [];
  while (carry >= STEP) {
    carry -= STEP;
    app.time += 1;
    if (app.screen === 'fight' && app.match) {
      stepFight(pending);
      pending = [];
    } else updateEffects(app.effects);
  }
  playEvents(app.sounds);
  app.sounds = [];
  render();
  requestAnimationFrame(frame);
}

resize();
window.addEventListener('resize', () => { resize(); render(); });
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageShot(shot, { app, startMatch, stepFight });
  render();
  render();
  window.__shotReady = true;
} else {
  app.say('Saltglass Duel. Choose a mode.');
  requestAnimationFrame(frame);
}
