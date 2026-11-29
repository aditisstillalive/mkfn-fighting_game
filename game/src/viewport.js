// The canvas and its letterbox: sizes the backing store to the window (sharp on high-DPI screens),
// maps mouse positions back to the logical 1280x800 view, and opens and closes each painted frame
// with the scale-to-fit transform and a clip to the view.
import { VIEW } from './config.js';

export function createViewport(canvas) {
  const ctx = canvas.getContext('2d');
  let layout = { scale: 1, ox: 0, oy: 0, dpr: 1 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    layout = { scale, ox: (canvas.width - VIEW.width * scale) / 2, oy: (canvas.height - VIEW.height * scale) / 2, dpr };
  }

  /** A mouse event's position in logical view coordinates. */
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * layout.dpr - layout.ox) / layout.scale,
      y: ((event.clientY - rect.top) * layout.dpr - layout.oy) / layout.scale,
    };
  }

  /** Clear the letterbox and return a context that draws in view coordinates, clipped to the view. */
  function beginFrame() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#07050a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(layout.scale, 0, 0, layout.scale, layout.ox, layout.oy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, VIEW.height);
    ctx.clip();
    return ctx;
  }

  function endFrame() {
    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { canvas, toLogical, beginFrame, endFrame };
}
