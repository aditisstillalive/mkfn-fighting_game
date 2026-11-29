// A match: two fighters on one stage, best of three rounds. Runs the round flow (ROUND N, FIGHT!,
// the timer, K.O. with slow motion or TIME, the round winner's pose, the next round or the match
// result) and the frame order: hitstop and super freeze first, then both fighters, then combat.
import { FPS, METER_MAX, ROUNDS_TO_WIN, ROUND_SECONDS } from './config.js';
import { resolveCombat } from './combat.js';
import { createFighter, resetFighter, separateFighters, stepFighter } from './fighter.js';

const INTRO_FRAMES = 110;
const KO_FRAMES = 150;
const ROUND_END_FRAMES = 210;

/** mode: 'versus' | 'cpu' | 'training'. */
export function createMatch({ defs, pads, stage, mode }) {
  const fighters = [createFighter(defs[0], 0, pads[0]), createFighter(defs[1], 1, pads[1])];
  const match = {
    mode, stage, fighters,
    projectiles: [], events: [],
    freeze: 0, slowmo: 0, shake: 0, superFlash: null,
    round: 1, wins: [0, 0], results: [],
    timer: ROUND_SECONDS * FPS,
    phase: mode === 'training' ? 'fight' : 'intro', phaseFrame: 0,
    roundWinner: -1, matchWinner: -1, endReason: '',
    frame: 0,
  };
  if (mode === 'training') for (const f of fighters) f.meter = METER_MAX;
  return match;
}

function setPhase(match, phase) {
  match.phase = phase;
  match.phaseFrame = 0;
}

function startRound(match) {
  const [a, b] = match.fighters;
  resetFighter(a, 420);
  resetFighter(b, 860);
  match.projectiles = [];
  match.timer = ROUND_SECONDS * FPS;
  setPhase(match, 'intro');
}

/** Who took the round: the fighter left standing, or on time the one with more health in proportion. */
function decideRound(match, reason) {
  const [a, b] = match.fighters;
  const ra = a.health / a.def.health;
  const rb = b.health / b.def.health;
  let winner = -1;
  if (a.health <= 0 && b.health > 0) winner = 1;
  else if (b.health <= 0 && a.health > 0) winner = 0;
  else if (reason === 'time' && Math.abs(ra - rb) > 0.001) winner = ra > rb ? 0 : 1;
  match.roundWinner = winner;
  match.endReason = reason;
  if (winner >= 0) match.wins[winner] += 1;
  match.results.push({ round: match.round, winner, reason, perfect: winner >= 0 && match.fighters[winner].health === match.fighters[winner].def.health });
  match.events.push({ type: reason === 'time' ? 'timeup' : 'roundko', winner });
}

function settleWinnerPose(match) {
  const w = match.roundWinner;
  match.fighters.forEach((f, i) => {
    if (i === w && f.grounded) {
      f.state = 'win';
      f.stateFrame = 0;
    } else if (w < 0 || i !== w) {
      if (f.health > 0 && f.grounded) {
        f.state = 'lose';
        f.stateFrame = 0;
      }
    }
  });
}

/** Training: the dummy's health refills once it is out of a combo, and both meters stay full. */
function refillTraining(match) {
  for (const f of match.fighters) {
    f.meter = METER_MAX;
    if (f.state !== 'hitstun' && f.state !== 'launched' && f.state !== 'down' && f.stateFrame > 50 && f.health < f.def.health) {
      f.health = f.def.health;
      f.lagHealth = f.health;
    }
    if (f.health <= 0) f.health = 1;
  }
}

function stepBodies(match, live) {
  const [a, b] = match.fighters;
  stepFighter(a, b, match, live);
  stepFighter(b, a, match, live);
  separateFighters(a, b);
  if (live) resolveCombat(match);
}

/** One 60 fps frame. Events for sound and sparks pile up in match.events until the caller drains them. */
export function stepMatch(match) {
  match.frame += 1;
  if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.7);
  if (match.superFlash) {
    match.superFlash.frames -= 1;
    if (match.superFlash.frames <= 0) match.superFlash = null;
  }
  if (match.freeze > 0) {
    match.freeze -= 1;
    return;
  }
  if (match.slowmo > 0) {
    match.slowmo -= 1;
    if (match.slowmo % 3 !== 0) return;
  }
  match.phaseFrame += 1;
  if (match.phase === 'intro') {
    stepBodies(match, false);
    if (match.phaseFrame >= INTRO_FRAMES) {
      setPhase(match, 'fight');
      match.events.push({ type: 'fight' });
    }
  } else if (match.phase === 'fight') {
    stepBodies(match, true);
    if (match.mode === 'training') {
      refillTraining(match);
      return;
    }
    match.timer = Math.max(0, match.timer - 1);
    const [a, b] = match.fighters;
    if (a.health <= 0 || b.health <= 0) {
      decideRound(match, 'ko');
      setPhase(match, 'ko');
    } else if (match.timer === 0) {
      decideRound(match, 'time');
      setPhase(match, 'ko');
    }
  } else if (match.phase === 'ko') {
    stepBodies(match, false);
    if (match.phaseFrame === 70) settleWinnerPose(match);
    if (match.phaseFrame >= KO_FRAMES) setPhase(match, 'roundEnd');
  } else if (match.phase === 'roundEnd') {
    stepBodies(match, false);
    if (match.phaseFrame >= ROUND_END_FRAMES) {
      const champion = match.wins.findIndex((w) => w >= ROUNDS_TO_WIN);
      if (champion >= 0) {
        match.matchWinner = champion;
        setPhase(match, 'matchEnd');
        match.events.push({ type: 'matchEnd', winner: champion });
      } else {
        match.round += 1;
        startRound(match);
      }
    }
  } else if (match.phase === 'matchEnd') {
    stepBodies(match, false);
  }
}

/** Seconds left on the round clock, as shown. */
export function secondsLeft(match) {
  return Math.ceil(match.timer / FPS);
}
