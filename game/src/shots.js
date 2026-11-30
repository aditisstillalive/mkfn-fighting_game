// The screenshot scenes behind ?shot=cover|select|training|result. Each plays the real game code
// forward — two CPU wardens fighting under the normal rules, or a scripted input in training —
// until the moment the scene wants (a heavy hit landing mid-combo, a blocked long poke, the end of
// a match), so every screenshot is a true frame of the game and the same each time.
import { createCpu, driveCpu, driveDummy } from './cpu.js';
import { GROUND_Y } from './config.js';
import { createRandom } from './paint.js';

function cpuDrivers(app, seed, level) {
  const cpus = [createCpu(createRandom(seed), level), createCpu(createRandom(seed * 7 + 3), level)];
  return (match) => {
    const [a, b] = match.fighters;
    driveCpu(cpus[0], app.pads[0], a, b, match);
    driveCpu(cpus[1], app.pads[1], b, a, match);
  };
}

/** Thrown by a stop test to give up on this run (the round ended before the moment came). */
class RoundOver extends Error {}

/** Run `steps` frames or until `stop(events)` says this frame is the one. */
function runUntil(app, stepFight, drivers, steps, stop) {
  try {
    for (let i = 0; i < steps; i += 1) {
      app.sounds = [];
      stepFight([], drivers);
      app.time += 1;
      if (stop(app.sounds)) return true;
    }
  } catch (err) {
    if (!(err instanceof RoundOver)) throw err;
  }
  return false;
}

function frac(f) {
  return f.health / f.def.health;
}

/** Orrin and Wren mid-exchange on the pier, round 2: a heavy blow landing inside a combo. */
function coverScene(app, startMatch, stepFight) {
  const low = (f) => f.y > GROUND_Y - 30;
  const apart = (a, b, lo) => Math.abs(a.x - b.x) > lo && low(a) && low(b);
  // A heavy blow landing at weapon's length. Seed 33 plays out to Orrin's Anvil Drop catching Wren
  // as a counter hit; the other seeds are there in case the rules change and it no longer does.
  const tries = [(e, a, b) => e.power >= 80 && apart(a, b, 120)];
  const seeds = [33, ...Array.from({ length: 40 }, (_, i) => i + 1)];
  for (const wanted of tries) {
    for (const seed of seeds) {
      app.mode = 'versus';
      app.picks = [0, 1];
      app.stageIndex = 0;
      startMatch({ quiet: true });
      const match = app.match;
      match.round = 2;
      match.wins = [1, 0];
      match.results = [{ round: 1, winner: 0, reason: 'ko', perfect: false }];
      match.phase = 'fight';
      match.phaseFrame = 60;
      const found = runUntil(app, stepFight, cpuDrivers(app, seed, 0.85), 3400, (events) => {
        if (match.phase !== 'fight') throw new RoundOver();
        const [a, b] = match.fighters;
        const hit = events.find((e) => e.type === 'hit' && !e.ko);
        if (!hit || !wanted(hit, a, b)) return false;
        const fa = frac(a);
        const fb = frac(b);
        return fa > 0.3 && fa < 0.9 && fb > 0.2 && fb < 0.8 && Math.abs(a.x - b.x) < 330;
      });
      if (found) return;
    }
  }
}

function selectScene(app) {
  app.mode = 'versus';
  app.screen = 'select';
  app.cursor = [2, 3];
  app.locked = [true, false];
  app.time = 36;
}

/** Training: Mosse's Broad Stroke at the tip of its reach, blocked by Orrin, hitboxes on. */
function trainingScene(app, startMatch, stepFight) {
  app.mode = 'training';
  app.picks = [2, 0];
  app.stageIndex = 2;
  app.training.dummy = 'block';
  app.training.boxes = true;
  startMatch({ quiet: true });
  const [a, b] = app.match.fighters;
  a.x = 500;
  b.x = 692;
  let frame = 0;
  const drivers = (match) => {
    frame += 1;
    const [me, them] = match.fighters;
    if (frame === 20) app.pads[0].press('heavy');
    driveDummy('block', app.pads[1], them, me, match);
  };
  runUntil(app, stepFight, drivers, 200, (events) => events.some((e) => e.type === 'block'));
  // Two frames on, the shield is at full size while the stroke is still live.
  runUntil(app, stepFight, drivers, 2, () => false);
}

/** A whole CPU-versus-CPU match on the foundry, played out to its result screen. */
function resultScene(app, startMatch, stepFight) {
  let firstDone = null;
  // Seed 31 plays out to Sable edging Mosse 2-1; the rest are a fallback if the rules move it.
  const seeds = [31, ...Array.from({ length: 30 }, (_, i) => i + 1)];
  for (const seed of seeds) {
    app.mode = 'cpu';
    app.picks = [3, 2];
    app.stageIndex = 1;
    startMatch({ quiet: true });
    runUntil(app, stepFight, cpuDrivers(app, seed, 0.8), 30000, () => app.screen === 'results');
    if (app.screen !== 'results') continue;
    if (!firstDone) firstDone = seed;
    // A close 2-1 match won by P1, where both sides landed real combos and blocked a fair share.
    const w = app.match.wins;
    const [p1, p2] = app.match.fighters.map((f) => f.stats);
    const believable = p1.maxCombo >= 3 && p2.maxCombo >= 2 && p1.hits >= 12 && p2.hits >= 10 && p1.blocked >= 3 && p2.blocked >= 3;
    if (w[0] + w[1] === 3 && app.match.matchWinner === 0 && believable) return;
  }
  if (firstDone) {
    startMatch({ quiet: true });
    runUntil(app, stepFight, cpuDrivers(app, firstDone, 0.8), 30000, () => app.screen === 'results');
  }
}

/** Stage the named scene into `app`; main.js then paints it once and flags it ready. */
export function stageShot(name, { app, startMatch, stepFight }) {
  if (name === 'select') selectScene(app);
  else if (name === 'training') trainingScene(app, startMatch, stepFight);
  else if (name === 'result') resultScene(app, startMatch, stepFight);
  else coverScene(app, startMatch, stepFight);
}
