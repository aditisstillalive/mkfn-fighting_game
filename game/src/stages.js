// The three stages of the Ember Coast. Each paints a static backdrop once into an offscreen canvas
// and a few moving touches each frame (waves, kiln flicker, swinging lanterns). Backdrops stay dark
// and low in contrast at fighter height so the fighters always read first.
import { GROUND_Y, VIEW } from './config.js';
import { createRandom, rgba } from './paint.js';

export const STAGES = [
  { id: 'pier', name: 'SALTGLASS PIER', subtitle: 'Dusk over the glass spires', paint: paintPier, animate: animatePier },
  { id: 'kiln', name: 'KILNWORKS FOUNDRY', subtitle: 'Where the coast melts its sand', paint: paintKiln, animate: animateKiln },
  { id: 'terrace', name: 'LANTERN TERRACE', subtitle: 'Rooftops of Cinder Row at night', paint: paintTerrace, animate: animateTerrace },
];

const cache = new Map();

function verticalGradient(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  return g;
}

function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Floor planks or tiles drawn in simple perspective between `top` and the bottom of the screen. */
function floorLines(ctx, top, color, rows, columns) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 1; i <= rows; i += 1) {
    const y = top + (VIEW.height - top) * (i / rows) ** 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  const cx = VIEW.width / 2;
  for (let i = -columns; i <= columns; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 70, top);
    ctx.lineTo(cx + i * 190, VIEW.height);
    ctx.stroke();
  }
}

function vignette(ctx) {
  const g = ctx.createRadialGradient(VIEW.width / 2, VIEW.height * 0.55, VIEW.height * 0.35, VIEW.width / 2, VIEW.height * 0.55, VIEW.width * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function paintPier(ctx) {
  const r = createRandom(7);
  ctx.fillStyle = verticalGradient(ctx, 0, 520, [[0, '#1c1d3d'], [0.55, '#4a3a66'], [0.85, '#8a5a72'], [1, '#c2826f']]);
  ctx.fillRect(0, 0, VIEW.width, 520);
  for (let i = 0; i < 60; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.4})`;
    ctx.fillRect(r() * VIEW.width, r() * 260, 2, 2);
  }
  glow(ctx, 1040, 470, 260, '#f3b37a', 0.35);
  ctx.fillStyle = '#f6cf9a';
  ctx.beginPath();
  ctx.arc(1040, 482, 46, Math.PI, 0);
  ctx.fill();
  // Glass spires on the far shore.
  for (let i = 0; i < 16; i += 1) {
    const x = i < 8 ? 20 + i * 52 + r() * 20 : 760 + (i - 8) * 60 + r() * 20;
    const h = 60 + r() * 170;
    const w = 14 + r() * 18;
    ctx.fillStyle = '#2a2a4c';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, 505);
    ctx.lineTo(x, 505 - h);
    ctx.lineTo(x + w / 2, 505);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,230,240,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 505 - h);
    ctx.lineTo(x + w / 4, 505);
    ctx.stroke();
  }
  ctx.fillStyle = verticalGradient(ctx, 500, 610, [[0, '#3c4a6c'], [1, '#1d2740']]);
  ctx.fillRect(0, 500, VIEW.width, 110);
  ctx.fillStyle = verticalGradient(ctx, 600, VIEW.height, [[0, '#4a3a33'], [1, '#2a201c']]);
  ctx.fillRect(0, 600, VIEW.width, VIEW.height - 600);
  floorLines(ctx, 600, 'rgba(20,12,10,0.55)', 9, 9);
  // Railing along the back edge.
  ctx.fillStyle = '#231915';
  ctx.fillRect(0, 560, VIEW.width, 8);
  for (let x = 20; x < VIEW.width; x += 120) ctx.fillRect(x, 560, 10, 44);
  vignette(ctx);
}

function animatePier(ctx, time) {
  ctx.strokeStyle = 'rgba(200,220,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i += 1) {
    const y = 512 + (i % 7) * 13;
    const x = ((i * 173 + time * (0.4 + (i % 3) * 0.2)) % (VIEW.width + 200)) - 100;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 60 + (i % 4) * 20, y);
    ctx.stroke();
  }
  for (let i = 0; i < 11; i += 1) {
    const x = 25 + i * 120;
    const flicker = 0.4 + Math.sin(time * 0.13 + i * 1.7) * 0.08;
    glow(ctx, x, 548, 34, '#ffc07a', flicker);
    ctx.fillStyle = '#ffd59a';
    ctx.fillRect(x - 4, 542, 8, 10);
  }
}

function paintKiln(ctx) {
  const r = createRandom(11);
  ctx.fillStyle = verticalGradient(ctx, 0, 620, [[0, '#120b0c'], [1, '#2c1714']]);
  ctx.fillRect(0, 0, VIEW.width, 620);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let y = 60; y < 620; y += 34) {
    const off = (y / 34) % 2 === 0 ? 0 : 40;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
    for (let x = off; x < VIEW.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 34);
      ctx.stroke();
    }
  }
  for (const x of [200, 640, 1080]) {
    ctx.fillStyle = '#1a0f0d';
    ctx.beginPath();
    ctx.moveTo(x - 120, 600);
    ctx.lineTo(x - 120, 380);
    ctx.arc(x, 380, 120, Math.PI, 0);
    ctx.lineTo(x + 120, 600);
    ctx.fill();
    ctx.fillStyle = '#3a150c';
    ctx.beginPath();
    ctx.moveTo(x - 70, 600);
    ctx.lineTo(x - 70, 430);
    ctx.arc(x, 430, 70, Math.PI, 0);
    ctx.lineTo(x + 70, 600);
    ctx.fill();
  }
  ctx.strokeStyle = '#2a1d1a';
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i += 1) {
    const x = 90 + i * 180 + r() * 40;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 120 + r() * 160);
    ctx.stroke();
  }
  ctx.fillStyle = verticalGradient(ctx, 600, VIEW.height, [[0, '#3a2a26'], [1, '#1c1412']]);
  ctx.fillRect(0, 600, VIEW.width, VIEW.height - 600);
  floorLines(ctx, 600, 'rgba(0,0,0,0.5)', 6, 6);
  vignette(ctx);
}

function animateKiln(ctx, time) {
  for (const [i, x] of [200, 640, 1080].entries()) {
    // Kept a deep, dim red so the fire never competes with the fighters standing in front of it.
    const flicker = 0.16 + Math.sin(time * 0.11 + i * 2.1) * 0.03 + Math.sin(time * 0.37 + i) * 0.02;
    glow(ctx, x, 500, 150, '#d0441a', flicker);
    ctx.fillStyle = rgba('#a8381a', 0.32 + flicker * 0.5);
    ctx.beginPath();
    ctx.moveTo(x - 60, 600);
    ctx.lineTo(x - 60, 440);
    ctx.arc(x, 440, 60, Math.PI, 0);
    ctx.lineTo(x + 60, 600);
    ctx.fill();
  }
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 97 + Math.sin(time * 0.02 + i) * 30) % VIEW.width;
    const y = 600 - ((time * (0.6 + (i % 5) * 0.25) + i * 53) % 560);
    ctx.fillStyle = `rgba(255,${150 + (i % 4) * 20},70,${0.5 * (y / 600)})`;
    ctx.fillRect(x, y, 3, 3);
  }
}

function paintTerrace(ctx) {
  const r = createRandom(5);
  ctx.fillStyle = verticalGradient(ctx, 0, 600, [[0, '#070b1c'], [0.7, '#16203d'], [1, '#26304d']]);
  ctx.fillRect(0, 0, VIEW.width, 600);
  for (let i = 0; i < 120; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.55})`;
    ctx.fillRect(r() * VIEW.width, r() * 380, r() < 0.1 ? 3 : 2, r() < 0.1 ? 3 : 2);
  }
  glow(ctx, 300, 150, 160, '#cfe0ff', 0.22);
  ctx.fillStyle = '#e6ecff';
  ctx.beginPath();
  ctx.arc(300, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16203d';
  ctx.beginPath();
  ctx.arc(322, 138, 46, 0, Math.PI * 2);
  ctx.fill();
  for (let layer = 0; layer < 2; layer += 1) {
    ctx.fillStyle = layer === 0 ? '#151a30' : '#0d1122';
    let x = -20;
    while (x < VIEW.width) {
      const w = 50 + r() * 90;
      const h = (layer === 0 ? 90 : 40) + r() * (layer === 0 ? 160 : 110);
      const base = layer === 0 ? 560 : 600;
      ctx.fillRect(x, base - h, w, h);
      ctx.beginPath();
      ctx.moveTo(x - 8, base - h);
      ctx.lineTo(x + w / 2, base - h - 26);
      ctx.lineTo(x + w + 8, base - h);
      ctx.fill();
      if (layer === 0) {
        for (let k = 0; k < 4; k += 1) {
          if (r() < 0.5) {
            ctx.fillStyle = 'rgba(255,190,110,0.35)';
            ctx.fillRect(x + 10 + r() * (w - 20), base - h + 20 + r() * (h - 40), 6, 9);
            ctx.fillStyle = '#151a30';
          }
        }
      }
      x += w + r() * 20;
    }
  }
  ctx.fillStyle = verticalGradient(ctx, 600, VIEW.height, [[0, '#3a3a48'], [1, '#1b1b25']]);
  ctx.fillRect(0, 600, VIEW.width, VIEW.height - 600);
  floorLines(ctx, 600, 'rgba(0,0,0,0.45)', 6, 8);
  ctx.fillStyle = '#2a2a36';
  ctx.fillRect(0, 586, VIEW.width, 16);
  vignette(ctx);
}

function animateTerrace(ctx, time) {
  const colors = ['#ff8a5c', '#ffd36e', '#ff6ad5', '#7fe0c9'];
  for (let row = 0; row < 2; row += 1) {
    // Hung low enough that the fight camera never puts them behind the HUD's names and bars.
    const y0 = row === 0 ? 310 : 390;
    ctx.strokeStyle = 'rgba(30,24,30,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 20) {
      const sag = Math.sin((x / VIEW.width) * Math.PI * (row + 2)) * 30;
      if (x === 0) ctx.moveTo(x, y0 + sag);
      else ctx.lineTo(x, y0 + sag);
    }
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const x = 50 + i * 106 + row * 50;
      const sag = Math.sin((x / VIEW.width) * Math.PI * (row + 2)) * 30;
      const swing = Math.sin(time * 0.05 + i + row) * 4;
      const c = colors[(i + row) % colors.length];
      glow(ctx, x + swing, y0 + sag + 18, 30, c, 0.3);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x + swing, y0 + sag + 18, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Paint stage `index`: the cached backdrop, then this frame's moving parts. */
export function drawStage(ctx, index, time) {
  const stage = STAGES[index] ?? STAGES[0];
  let canvas = cache.get(stage.id);
  if (!canvas) {
    // Painted at twice the size so it stays sharp under the fight camera's zoom.
    canvas = document.createElement('canvas');
    canvas.width = VIEW.width * 2;
    canvas.height = VIEW.height * 2;
    const paintCtx = canvas.getContext('2d');
    paintCtx.scale(2, 2);
    stage.paint(paintCtx);
    cache.set(stage.id, canvas);
  }
  ctx.drawImage(canvas, 0, 0, VIEW.width, VIEW.height);
  stage.animate(ctx, time);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, GROUND_Y + 2, VIEW.width, 2);
}
