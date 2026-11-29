// The four wardens of the Ember Coast and every move they have, as frame data. A move's hitbox is
// measured from the fighter's feet, x forward along its facing and y up (negative), so a move's
// reach is hitbox.x + hitbox.w. Startup, active and recovery are in 60 fps frames. Levels: mid
// (block standing or crouching), low (crouch-block only), high (an overhead: stand-block only),
// throw (cannot be blocked; beaten by jumping, by hitting first, or teched by throwing back).

/** A throw every fighter shares the frame data of; each names its own. */
function throwMove(name, damage) {
  return {
    name, input: 'LIGHT + HEAVY (close)', level: 'throw', startup: 5, active: 2, recovery: 24, damage,
    hitbox: { x: 10, y: -170, w: 62, h: 140 }, hitstun: 0, blockstun: 0, hitstop: 9, knockback: 11, launch: -9,
    knockdown: true, poses: ['grabWind', 'grab'], sfx: 'throw',
  };
}

export const ROSTER = [
  {
    id: 'orrin',
    name: 'ORRIN KILNWARD',
    title: 'Warden of the Kilns',
    blurb: 'Swings a glass-forge hammer. Slow, armoured, every hit hurts.',
    health: 1100,
    walk: 2.6,
    backWalk: 2.1,
    jump: -15.5,
    airSpeed: 3.2,
    weapon: 'hammer',
    grip: 40,
    body: { thigh: 42, shin: 42, torso: 60, neck: 8, head: 21, upperArm: 36, foreArm: 34, chest: 54, hip: 40, limb: 20 },
    palette: { skin: '#c98a62', main: '#d0621f', dark: '#5b2a12', trim: '#f2c14e', cloth: '#3b2f2b', hair: '#7a3a1a', glow: '#ffb347', metal: '#8d8f96' },
    moves: {
      light: {
        name: 'Haft Jab', input: 'LIGHT', level: 'mid', startup: 7, active: 3, recovery: 12, damage: 55,
        hitbox: { x: 30, y: -150, w: 72, h: 50 }, hitstun: 18, blockstun: 12, hitstop: 6, knockback: 5,
        poses: ['hJabWind', 'hJab'], sfx: 'light',
      },
      heavy: {
        name: 'Anvil Drop', input: 'HEAVY', level: 'high', startup: 19, active: 4, recovery: 26, damage: 135,
        hitbox: { x: 40, y: -215, w: 98, h: 215 }, hitstun: 26, blockstun: 18, hitstop: 12, knockback: 9,
        knockdown: true, armor: [9, 17], poses: ['hSlamWind', 'hSlam'], sfx: 'heavy', trail: true, shake: 9,
        note: 'Overhead: crouching will not stop it. Armoured while winding up.',
      },
      low: {
        name: 'Ash Sweep', input: 'DOWN + LIGHT', level: 'low', startup: 10, active: 4, recovery: 21, damage: 70,
        hitbox: { x: 20, y: -44, w: 102, h: 44 }, hitstun: 20, blockstun: 12, hitstop: 7, knockback: 6,
        knockdown: true, crouch: true, poses: ['hSweepWind', 'hSweep'], sfx: 'light', trail: true,
      },
      air: {
        name: 'Falling Mallet', input: 'LIGHT / HEAVY in air', level: 'high', startup: 9, active: 7, recovery: 10, damage: 85,
        hitbox: { x: 8, y: -120, w: 88, h: 80 }, hitstun: 20, blockstun: 13, hitstop: 8, knockback: 6,
        poses: ['hAirWind', 'hAir'], sfx: 'heavy', trail: true,
      },
      special: {
        name: 'Kiln Charge', input: 'SPECIAL', level: 'mid', startup: 14, active: 10, recovery: 26, damage: 100,
        hitbox: { x: 18, y: -178, w: 62, h: 130 }, hitstun: 24, blockstun: 16, hitstop: 10, knockback: 12,
        knockdown: true, armor: [4, 16], lunge: [6, 22, 9.5], chip: true, poses: ['hChargeWind', 'hCharge'], sfx: 'heavy', shake: 6,
        note: 'Shoulder rush that walks through one hit.',
      },
      super: {
        name: 'Crucible Breaker', input: 'HEAVY + SPECIAL (full meter)', level: 'mid', startup: 12, active: 8, recovery: 34, damage: 290,
        hitbox: { x: 10, y: -270, w: 210, h: 270 }, hitstun: 40, blockstun: 24, hitstop: 16, knockback: 13, launch: -15,
        knockdown: true, chip: true, invuln: [1, 12], poses: ['hSlamWind', 'hSlam'], sfx: 'super', trail: true, shake: 16,
      },
      throw: throwMove('Bellows Lift', 125),
    },
  },
  {
    id: 'wren',
    name: 'WREN SALTVEIL',
    title: 'Needle of the Tideglass Guild',
    blurb: 'A fencer with a spun-glass blade. Long, thin pokes and the fastest feet.',
    health: 960,
    walk: 4.6,
    backWalk: 3.8,
    jump: -17.5,
    airSpeed: 4.8,
    weapon: 'rapier',
    grip: -18,
    body: { thigh: 54, shin: 56, torso: 66, neck: 12, head: 18, upperArm: 42, foreArm: 40, chest: 30, hip: 24, limb: 12 },
    palette: { skin: '#e7c3a6', main: '#1f9aa3', dark: '#0d3f4a', trim: '#e9f6f4', cloth: '#21313e', hair: '#f1efe6', glow: '#8ff5ff', metal: '#cdeff5' },
    moves: {
      light: {
        name: 'Needle Jab', input: 'LIGHT', level: 'mid', startup: 5, active: 2, recovery: 10, damage: 42,
        hitbox: { x: 40, y: -150, w: 88, h: 46 }, hitstun: 15, blockstun: 10, hitstop: 5, knockback: 5,
        poses: ['rJabWind', 'rJab'], sfx: 'light', trail: true,
      },
      heavy: {
        name: 'Long Lunge', input: 'HEAVY', level: 'mid', startup: 12, active: 4, recovery: 25, damage: 100,
        hitbox: { x: 40, y: -145, w: 140, h: 40 }, hitstun: 22, blockstun: 14, hitstop: 9, knockback: 9,
        lunge: [4, 16, 6.5], poses: ['rLungeWind', 'rLunge'], sfx: 'heavy', trail: true,
        note: 'The longest single poke on the coast, and the longest to recover.',
      },
      low: {
        name: 'Ankle Pin', input: 'DOWN + LIGHT', level: 'low', startup: 8, active: 3, recovery: 16, damage: 50,
        hitbox: { x: 40, y: -48, w: 106, h: 24 }, hitstun: 17, blockstun: 11, hitstop: 6, knockback: 5,
        crouch: true, poses: ['rLowWind', 'rLow'], sfx: 'light', trail: true,
      },
      air: {
        name: 'Diving Glint', input: 'LIGHT / HEAVY in air', level: 'high', startup: 6, active: 8, recovery: 8, damage: 58,
        hitbox: { x: 14, y: -100, w: 96, h: 46 }, hitstun: 17, blockstun: 11, hitstop: 6, knockback: 5,
        poses: ['rAirWind', 'rAir'], sfx: 'light', trail: true,
      },
      special: {
        name: 'Glint Step', input: 'SPECIAL', level: 'mid', startup: 11, active: 4, recovery: 21, damage: 84,
        hitbox: { x: 30, y: -150, w: 112, h: 44 }, hitstun: 22, blockstun: 13, hitstop: 9, knockback: 9,
        lunge: [2, 14, 13], invuln: [1, 9], chip: true, poses: ['rLungeWind', 'rLunge'], sfx: 'heavy', trail: true,
        note: 'Steps through attacks for its first nine frames.',
      },
      super: {
        name: 'Thousand Facets', input: 'HEAVY + SPECIAL (full meter)', level: 'mid', startup: 9, active: 26, recovery: 26, damage: 52,
        hits: 5, interval: 5, hitbox: { x: 20, y: -200, w: 150, h: 150 }, hitstun: 22, blockstun: 10, hitstop: 5, knockback: 2,
        lunge: [3, 30, 4], invuln: [1, 9], chip: true, poses: ['rJabWind', 'rJab'], flurry: true, sfx: 'super', trail: true, shake: 4,
      },
      throw: throwMove('Veil Toss', 110),
    },
  },
  {
    id: 'mosse',
    name: 'MOSSE TIDECALLER',
    title: 'Ferryman of the Drowned Steps',
    blurb: 'Fights with a brass-shod oar. Owns the far range and sends the tide at you.',
    health: 1000,
    walk: 3.2,
    backWalk: 2.7,
    jump: -16.5,
    airSpeed: 3.6,
    weapon: 'oar',
    grip: 30,
    body: { thigh: 50, shin: 50, torso: 64, neck: 10, head: 20, upperArm: 40, foreArm: 38, chest: 36, hip: 30, limb: 15 },
    palette: { skin: '#a8754f', main: '#4f8a3c', dark: '#24401f', trim: '#c9a55a', cloth: '#5b4a33', hair: '#3a2c1e', glow: '#7fe0c9', metal: '#c9a55a' },
    moves: {
      light: {
        name: 'Oar Poke', input: 'LIGHT', level: 'mid', startup: 8, active: 3, recovery: 14, damage: 48,
        hitbox: { x: 50, y: -140, w: 104, h: 40 }, hitstun: 16, blockstun: 11, hitstop: 6, knockback: 6,
        poses: ['oPokeWind', 'oPoke'], sfx: 'light',
      },
      heavy: {
        name: 'Broad Stroke', input: 'HEAVY', level: 'mid', startup: 17, active: 5, recovery: 27, damage: 115,
        hitbox: { x: 0, y: -205, w: 204, h: 120 }, hitstun: 24, blockstun: 16, hitstop: 10, knockback: 13,
        poses: ['oStrokeWind', 'oStroke'], sfx: 'heavy', trail: true, shake: 5,
        note: 'A wide arc that also catches jumpers.',
      },
      low: {
        name: 'Keel Trip', input: 'DOWN + LIGHT', level: 'low', startup: 11, active: 4, recovery: 21, damage: 62,
        hitbox: { x: 40, y: -40, w: 140, h: 40 }, hitstun: 20, blockstun: 12, hitstop: 7, knockback: 5,
        knockdown: true, crouch: true, poses: ['oTripWind', 'oTrip'], sfx: 'light', trail: true,
      },
      air: {
        name: 'Tiller Swing', input: 'LIGHT / HEAVY in air', level: 'high', startup: 9, active: 6, recovery: 12, damage: 72,
        hitbox: { x: 0, y: -130, w: 124, h: 86 }, hitstun: 19, blockstun: 12, hitstop: 7, knockback: 6,
        poses: ['oAirWind', 'oAir'], sfx: 'heavy', trail: true,
      },
      special: {
        name: 'Undertow', input: 'SPECIAL', level: 'mid', startup: 18, active: 2, recovery: 30, damage: 70,
        hitbox: null, projectile: { art: 'wave', speed: 7, w: 64, h: 74, life: 120, damage: 70, hitstun: 20, blockstun: 14, hitstop: 7, knockback: 7, chip: true },
        poses: ['oCastWind', 'oCast'], sfx: 'cast',
        note: 'A rolling wave along the ground. Jump it or block it.',
      },
      super: {
        name: 'Riptide', input: 'HEAVY + SPECIAL (full meter)', level: 'mid', startup: 14, active: 2, recovery: 30, damage: 230,
        hitbox: null, invuln: [1, 14],
        projectile: { art: 'bigwave', speed: 9, w: 130, h: 210, life: 150, damage: 230, hitstun: 40, blockstun: 22, hitstop: 14, knockback: 13, launch: -14, knockdown: true, chip: true },
        poses: ['oCastWind', 'oCast'], sfx: 'super', shake: 8,
      },
      throw: throwMove('Overboard', 120),
    },
  },
  {
    id: 'sable',
    name: 'SABLE VANT',
    title: 'Lamplighter of Cinder Row',
    blurb: 'Spark-charged gauntlets. Tiny reach, frightening speed, lives up close.',
    health: 950,
    walk: 4.2,
    backWalk: 3.4,
    jump: -17,
    airSpeed: 4.6,
    weapon: 'gauntlets',
    grip: 0,
    body: { thigh: 40, shin: 40, torso: 54, neck: 8, head: 19, upperArm: 32, foreArm: 30, chest: 32, hip: 26, limb: 14 },
    palette: { skin: '#8d5a45', main: '#7b3fb0', dark: '#2e1745', trim: '#ff6ad5', cloth: '#1f1a2b', hair: '#1a1022', glow: '#ff7af0', metal: '#ffd36e' },
    moves: {
      light: {
        name: 'Spark Jab', input: 'LIGHT', level: 'mid', startup: 4, active: 2, recovery: 8, damage: 35,
        hitbox: { x: 22, y: -136, w: 58, h: 36 }, hitstun: 15, blockstun: 10, hitstop: 5, knockback: 4,
        poses: ['sJabWind', 'sJab'], sfx: 'light',
      },
      heavy: {
        name: 'Rising Coil', input: 'HEAVY', level: 'mid', startup: 8, active: 5, recovery: 25, damage: 95,
        hitbox: { x: 12, y: -230, w: 62, h: 170 }, hitstun: 26, blockstun: 14, hitstop: 10, knockback: 5, launch: -13,
        knockdown: true, invuln: [1, 7], poses: ['sUpperWind', 'sUpper'], sfx: 'heavy', trail: true, shake: 5,
        note: 'Anti-air uppercut, invulnerable as it starts. Very punishable if blocked.',
      },
      low: {
        name: 'Cinder Kick', input: 'DOWN + LIGHT', level: 'low', startup: 6, active: 3, recovery: 13, damage: 45,
        hitbox: { x: 22, y: -42, w: 72, h: 36 }, hitstun: 17, blockstun: 10, hitstop: 5, knockback: 4,
        crouch: true, poses: ['sKickWind', 'sKick'], sfx: 'light',
      },
      air: {
        name: 'Hammerfist', input: 'LIGHT / HEAVY in air', level: 'high', startup: 5, active: 6, recovery: 8, damage: 55,
        hitbox: { x: 4, y: -96, w: 72, h: 62 }, hitstun: 18, blockstun: 11, hitstop: 6, knockback: 5,
        poses: ['sAirWind', 'sAir'], sfx: 'light',
      },
      special: {
        name: 'Arc Rush', input: 'SPECIAL', level: 'mid', startup: 9, active: 12, recovery: 18, damage: 80,
        hitbox: { x: 18, y: -155, w: 64, h: 75 }, hitstun: 22, blockstun: 13, hitstop: 9, knockback: 10,
        lunge: [4, 20, 12], chip: true, poses: ['sRushWind', 'sRush'], sfx: 'heavy', trail: true,
        note: 'Crosses half the stage in a blink.',
      },
      super: {
        name: 'Overload Barrage', input: 'HEAVY + SPECIAL (full meter)', level: 'mid', startup: 7, active: 28, recovery: 24, damage: 46,
        hits: 6, interval: 4, hitbox: { x: 10, y: -190, w: 100, h: 150 }, hitstun: 22, blockstun: 9, hitstop: 5, knockback: 2,
        lunge: [2, 30, 3.5], invuln: [1, 8], chip: true, poses: ['sJabWind', 'sJab'], flurry: true, sfx: 'super', trail: true, shake: 4,
      },
      throw: throwMove('Short Circuit', 115),
    },
  },
];

export const MOVE_ORDER = ['light', 'heavy', 'low', 'air', 'special', 'super', 'throw'];

/** Reach in pixels from the fighter's centre: how far its hitbox (or its wave) gets. */
export function moveReach(move) {
  if (move.projectile) return Infinity;
  return move.hitbox.x + move.hitbox.w + (move.lunge ? Math.round((move.lunge[1] - move.lunge[0]) * move.lunge[2] * 0.5) : 0);
}

export function moveTotal(move) {
  return move.startup + move.active + move.recovery;
}

export function fighterById(id) {
  return ROSTER.find((fighter) => fighter.id === id) ?? ROSTER[0];
}
