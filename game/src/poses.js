// Every pose a fighter can strike, as joint angles in degrees, and how a fighter's state picks and
// blends them. Limb angles are absolute and measured from straight down, turning toward the
// fighter's front (0 hangs down, 90 points forward, 180 points up, -90 points back). The torso
// leans from upright (+ forward). `w` is the weapon's angle; left out, the weapon follows the
// forearm by the fighter's grip. The renderer stands the lowest joint on the fighter's feet line.

const IDLE = { t: 6, h: 0, armF: [40, 115], armB: [15, 95], legF: [28, 4], legB: [-22, -14] };
const CROUCH = { t: 20, h: -6, armF: [50, 125], armB: [30, 110], legF: [84, -24], legB: [12, -70] };

export const POSES = {
  idle: IDLE,
  walkA: { ...IDLE, legF: [38, 14], legB: [-32, -22], armB: [5, 85] },
  walkB: { ...IDLE, legF: [6, -14], legB: [-4, -2], armB: [28, 100] },
  crouch: CROUCH,
  dashForward: { ...IDLE, t: 26, h: 8, legF: [48, 18], legB: [-44, -36], armB: [-30, 20] },
  dashBack: { ...IDLE, t: -14, h: -6, legF: [36, 20], legB: [-10, -6], armF: [70, 140] },
  jump: { t: 2, h: 0, armF: [100, 145], armB: [60, 125], legF: [76, -8], legB: [24, -44] },
  fall: { t: 4, h: 4, armF: [80, 130], armB: [50, 120], legF: [40, 12], legB: [-12, -24] },
  block: { t: -6, h: -8, armF: [62, 168], armB: [44, 152], legF: [30, 6], legB: [-32, -20] },
  crouchBlock: { ...CROUCH, t: 10, armF: [64, 166], armB: [44, 150] },
  hit: { t: -24, h: -22, armF: [-24, 26], armB: [-44, 6], legF: [22, 2], legB: [-30, -20] },
  airHit: { t: -52, h: -30, armF: [-70, -36], armB: [-96, -62], legF: [62, 30], legB: [32, 10] },
  down: { t: -96, h: -90, armF: [-120, -150], armB: [-100, -130], legF: [88, 94], legB: [80, 88] },
  getup: { ...CROUCH, t: 34, h: 10 },
  // The weapon is raised out in front, so the arm stays clear of the face and any hat brim.
  win: { t: -4, h: -8, armF: [100, 124], armB: [20, 70], legF: [26, 6], legB: [-26, -12], w: 166 },
  lose: { t: 44, h: 36, armF: [14, 8], armB: [6, 2], legF: [86, -6], legB: [6, -82] },
  grabWind: { ...IDLE, t: 4, armF: [70, 100], armB: [60, 100] },
  grab: { t: 18, h: 6, armF: [92, 96], armB: [86, 96], legF: [42, 10], legB: [-34, -22] },

  // Orrin and the hammer.
  hJabWind: { ...IDLE, t: -2, armF: [12, 62], w: 122 },
  hJab: { t: 20, h: 6, armF: [74, 86], armB: [40, 80], legF: [44, 10], legB: [-34, -22], w: 96 },
  hSlamWind: { t: -18, h: -10, armF: [172, 204], armB: [160, 196], legF: [24, 4], legB: [-26, -16], w: 212 },
  hSlam: { t: 38, h: 14, armF: [96, 108], armB: [84, 104], legF: [52, 16], legB: [-40, -30], w: 52 },
  hSweepWind: { ...CROUCH, t: 6, armF: [-24, 30], w: -64 },
  hSweep: { ...CROUCH, t: 28, armF: [72, 82], armB: [60, 84], w: 86 },
  hAirWind: { t: -10, h: -6, armF: [150, 190], armB: [120, 160], legF: [70, -4], legB: [20, -40], w: 200 },
  hAir: { t: 22, h: 10, armF: [80, 70], armB: [60, 80], legF: [60, 10], legB: [10, -30], w: 44 },
  hChargeWind: { ...IDLE, t: 14, armF: [10, 56], armB: [20, 70], w: 168 },
  hCharge: { t: 34, h: 10, armF: [22, 64], armB: [10, 60], legF: [54, 22], legB: [-48, -38], w: 160 },

  // Wren and the rapier.
  rJabWind: { ...IDLE, t: 0, armF: [52, 62], armB: [-30, 40], w: 88 },
  rJab: { t: 12, h: 4, armF: [88, 90], armB: [-50, 20], legF: [42, 8], legB: [-32, -18], w: 90 },
  rLungeWind: { t: -6, h: -4, armF: [28, 44], armB: [-40, 30], legF: [16, -10], legB: [-12, -22], w: 72 },
  rLunge: { t: 24, h: 8, armF: [92, 92], armB: [-62, -44], legF: [68, 16], legB: [-62, -52], w: 92 },
  rLowWind: { ...CROUCH, armF: [40, 50], armB: [-30, 30], w: 76 },
  rLow: { ...CROUCH, t: 32, armF: [74, 76], armB: [-50, 10], w: 72 },
  rAirWind: { t: -4, h: 0, armF: [120, 140], armB: [-40, 40], legF: [72, -6], legB: [22, -42], w: 150 },
  rAir: { t: 14, h: 6, armF: [62, 52], armB: [-60, 0], legF: [52, 6], legB: [-10, -36], w: 48 },

  // Mosse and the oar.
  oPokeWind: { ...IDLE, t: -6, armF: [40, 70], armB: [30, 82], w: 84 },
  oPoke: { t: 16, h: 6, armF: [86, 90], armB: [72, 92], legF: [44, 10], legB: [-34, -22], w: 92 },
  oStrokeWind: { t: -20, h: -8, armF: [-22, 10], armB: [-34, 4], legF: [24, 4], legB: [-30, -20], w: -42 },
  oStroke: { t: 22, h: 6, armF: [100, 106], armB: [82, 100], legF: [46, 12], legB: [-36, -24], w: 112 },
  oTripWind: { ...CROUCH, armF: [-10, 30], armB: [-20, 20], w: -22 },
  oTrip: { ...CROUCH, t: 30, armF: [72, 80], armB: [60, 78], w: 76 },
  oAirWind: { t: -8, h: -4, armF: [150, 170], armB: [140, 160], legF: [72, -6], legB: [22, -42], w: 160 },
  oAir: { t: 18, h: 8, armF: [80, 76], armB: [70, 80], legF: [56, 8], legB: [-6, -34], w: 66 },
  oCastWind: { t: -14, h: -12, armF: [164, 176], armB: [150, 170], legF: [24, 4], legB: [-28, -16], w: 176 },
  oCast: { t: 34, h: 12, armF: [86, 72], armB: [76, 70], legF: [50, 14], legB: [-40, -30], w: 58 },

  // Sable and the gauntlets.
  sJabWind: { ...IDLE, t: 2, armF: [36, 146], armB: [26, 150] },
  sJab: { t: 16, h: 4, armF: [90, 92], armB: [30, 150], legF: [40, 8], legB: [-34, -22] },
  sUpperWind: { ...CROUCH, t: 26, armF: [18, 60], armB: [40, 130] },
  sUpper: { t: -8, h: -14, armF: [166, 174], armB: [30, 120], legF: [20, 0], legB: [-14, -10] },
  sKickWind: { ...CROUCH, t: 10, legF: [62, 30] },
  sKick: { ...CROUCH, t: -6, legF: [88, 88], legB: [16, -60] },
  sAirWind: { t: -6, h: -4, armF: [156, 70], armB: [130, 80], legF: [72, -6], legB: [22, -42] },
  sAir: { t: 20, h: 8, armF: [56, 32], armB: [40, 100], legF: [54, 6], legB: [-6, -34] },
  sRushWind: { ...IDLE, t: 10, armF: [-20, 60], armB: [30, 140] },
  sRush: { t: 36, h: 10, armF: [90, 90], armB: [-46, -24], legF: [56, 20], legB: [-56, -46] },
};

const LIMBS = ['armF', 'armB', 'legF', 'legB'];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** A pose between `a` and `b`; a missing weapon angle stays missing unless one side has it. */
export function blendPoses(a, b, t) {
  const out = { t: lerp(a.t, b.t, t), h: lerp(a.h, b.h, t) };
  for (const limb of LIMBS) out[limb] = [lerp(a[limb][0], b[limb][0], t), lerp(a[limb][1], b[limb][1], t)];
  if (a.w !== undefined || b.w !== undefined) {
    const aw = a.w ?? b.w;
    const bw = b.w ?? a.w;
    out.w = lerp(aw, bw, t);
  }
  return out;
}

const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeIn = (t) => t * t;

/**
 * The pose for an attack `frame` frames into `move`: wind up through most of the startup, snap to
 * the strike for its last frames and the active window, then ease back to stance in recovery.
 */
export function attackPose(move, frame, base) {
  const wind = POSES[move.poses[0]];
  const strike = POSES[move.poses[1]];
  if (move.flurry && frame >= move.startup) {
    const beat = Math.floor((frame - move.startup) / 3) % 2;
    return beat === 0 ? strike : blendPoses(strike, wind, 0.6);
  }
  const snap = Math.max(2, Math.min(4, Math.floor(move.startup / 3)));
  const windEnd = move.startup - snap;
  if (frame < windEnd) return blendPoses(base, wind, easeOut(Math.min(1, frame / Math.max(1, windEnd))));
  if (frame < move.startup) return blendPoses(wind, strike, easeOut((frame - windEnd + 1) / snap));
  if (frame < move.startup + move.active) return strike;
  const t = (frame - move.startup - move.active) / Math.max(1, move.recovery);
  return blendPoses(strike, base, easeIn(Math.min(1, t)));
}

/** The pose for a fighter's whole state this frame. */
export function poseFor(fighter) {
  const s = fighter.state;
  if (s === 'attack') {
    const move = fighter.def.moves[fighter.moveKey];
    const base = move.crouch ? CROUCH : fighter.grounded ? IDLE : POSES.fall;
    return attackPose(move, fighter.moveFrame, base);
  }
  if (s === 'walk') {
    const phase = (Math.sin(fighter.walkPhase) + 1) / 2;
    return blendPoses(POSES.walkA, POSES.walkB, phase);
  }
  if (s === 'dash') return fighter.dashDir > 0 ? POSES.dashForward : POSES.dashBack;
  if (s === 'crouch') return CROUCH;
  if (s === 'jump') return fighter.vy < 2 ? POSES.jump : blendPoses(POSES.jump, POSES.fall, Math.min(1, (fighter.vy - 2) / 8));
  if (s === 'block') return fighter.crouching ? POSES.crouchBlock : POSES.block;
  if (s === 'blockstun') return fighter.crouching ? POSES.crouchBlock : POSES.block;
  if (s === 'hitstun') return fighter.grounded ? (fighter.crouching ? blendPoses(CROUCH, POSES.hit, 0.5) : POSES.hit) : POSES.airHit;
  if (s === 'launched') return POSES.airHit;
  if (s === 'down') return POSES.down;
  if (s === 'getup') return blendPoses(POSES.down, POSES.getup, Math.min(1, fighter.stateFrame / 8));
  if (s === 'win') return blendPoses(IDLE, POSES.win, Math.min(1, fighter.stateFrame / 14));
  if (s === 'lose') return blendPoses(POSES.hit, POSES.lose, Math.min(1, fighter.stateFrame / 20));
  const breathe = Math.sin(fighter.stateFrame * 0.08) * 0.5 + 0.5;
  return blendPoses(IDLE, { ...IDLE, t: IDLE.t + 3, armF: [IDLE.armF[0] + 4, IDLE.armF[1] + 4] }, breathe);
}
