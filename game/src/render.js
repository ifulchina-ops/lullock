// The drawing: one canvas, painted fresh every frame. A deep indigo sky with
// quiet stars, a warm cream moon with a crescent gap, a faint ring holding
// the sleep stars, and — at the end — a breathing circle. Everything is
// drawn with canvas paths: no images, no fonts to load, nothing over the
// network. The light level scales every colour, so the scene reads as one
// room slowly dimming.

import { PALETTE } from './config.js';

// A fixed field of small background stars, scattered once and kept steady so
// the sky feels like one place, not a flicker.
function makeSkyStars(count, width, height) {
  const stars = [];
  let seed = 20261129;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      x: next() * width,
      y: next() * height * 0.75,
      r: 0.6 + next() * 1.3,
      twinkle: next() * Math.PI * 2,
    });
  }
  return stars;
}

function mix(color, light) {
  return color.map((c) => Math.round(c * light));
}

function rgb(color) {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.skyStars = [];
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(320, rect.width);
    this.height = Math.max(240, rect.height);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.skyStars = makeSkyStars(90, this.width, this.height);
  }

  // The whole scene, in order: sky, stars, ring, moon, breathing cue, words.
  draw(session, time) {
    const { ctx } = this;
    const { width, height } = this;
    const light = session.dimmer.light;
    const cx = width / 2;
    const cy = height / 2 - height * 0.04;
    const moonR = Math.min(width, height) * 0.21;

    // Sky: a vertical gradient that darkens with the light level.
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, rgb(mix(PALETTE.skyTop, light)));
    sky.addColorStop(1, rgb(mix(PALETTE.skyBottom, light)));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Background stars, twinkling almost imperceptibly.
    for (const star of this.skyStars) {
      const alpha = (0.25 + 0.2 * Math.sin(time * 0.4 + star.twinkle)) * light;
      ctx.globalAlpha = Math.max(0.05, alpha);
      ctx.fillStyle = '#e8e4d4';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The faint ring the sleep stars rest on.
    const ringR = moonR * 1.55;
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // The sleep stars: settled ones glow softly inside the moon's edge,
    // waiting ones sit on the ring, the nearest one breathing a hint.
    const puzzle = session.puzzle;
    for (let i = 0; i < puzzle.starAngles.length; i++) {
      const angle = puzzle.starAngles[i];
      const x = cx + Math.cos(angle) * ringR;
      const y = cy + Math.sin(angle) * ringR;
      if (puzzle.settled[i]) {
        // A gathered star becomes a small glow where the crescent was.
        const gx = cx + Math.cos(angle) * moonR * 0.62;
        const gy = cy + Math.sin(angle) * moonR * 0.62;
        const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, moonR * 0.22);
        glow.addColorStop(0, PALETTE.starSettled);
        glow.addColorStop(1, 'rgba(246, 217, 138, 0)');
        ctx.globalAlpha = 0.9 * light;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(gx, gy, moonR * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        continue;
      }
      const near = i === puzzle.nearestStar && !puzzle.complete;
      const pulse = near ? 0.75 + 0.25 * Math.sin(time * 1.2) : 0.8;
      this.drawStar(x, y, moonR * 0.11, PALETTE.star, pulse * light, near);
    }

    // The moon: a warm disc with a crescent gap cut where the puzzle turns.
    this.drawMoon(cx, cy, moonR, puzzle.angle, light);

    // The breathing cue replaces the puzzle's words once the moon is whole.
    if (session.breath.active) {
      this.drawBreath(cx, cy, moonR, session.breath, light, time);
    } else {
      this.drawWords(width, height, session, light);
    }
  }

  drawStar(x, y, r, color, alpha, halo) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = Math.max(0.08, Math.min(1, alpha));
    if (halo) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      glow.addColorStop(0, 'rgba(246, 217, 138, 0.5)');
      glow.addColorStop(1, 'rgba(246, 217, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // A four-point star: two crossing diamonds, soft at the tips.
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 - Math.PI / 2;
      const radius = i % 2 === 0 ? r : r * 0.38;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawMoon(cx, cy, r, angle, light) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, light);
    // The moon's soft halo.
    const halo = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.7);
    halo.addColorStop(0, 'rgba(242, 231, 201, 0.16)');
    halo.addColorStop(1, 'rgba(242, 231, 201, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.7, 0, Math.PI * 2);
    ctx.fill();
    // The disc with its crescent gap: one path, disc minus wedge, filled
    // with the even-odd rule — no compositing, so the sky behind stays whole.
    const gap = 0.5;
    const moonPath = () => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r * 0.98, angle - gap / 2, angle + gap / 2);
      ctx.closePath();
    };
    ctx.fillStyle = PALETTE.moon;
    moonPath();
    ctx.fill('evenodd');
    // A soft inner shadow so the moon keeps its roundness as it dims.
    const shade = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r);
    shade.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
    shade.addColorStop(1, 'rgba(120, 100, 60, 0.18)');
    ctx.fillStyle = shade;
    moonPath();
    ctx.fill('evenodd');
    ctx.restore();
  }

  drawBreath(cx, cy, moonR, breath, light, time) {
    const { ctx } = this;
    const minR = moonR * 0.45;
    const maxR = moonR * 1.25;
    const r = minR + (maxR - minR) * breath.swell;
    ctx.save();
    ctx.globalAlpha = Math.max(0.12, light) * 0.9;
    ctx.strokeStyle = PALETTE.breathRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = Math.max(0.08, light) * 0.35;
    ctx.fillStyle = PALETTE.breathRing;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // The cue's word sits under the moon, calm and unhurried.
    const word = breath.word;
    const wordAlpha = breath.done ? breath.goodnight : Math.max(0.15, light);
    ctx.save();
    ctx.globalAlpha = wordAlpha;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `300 ${Math.round(moonR * 0.22)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word, cx, cy + moonR * 1.85);
    if (breath.done && breath.goodnight > 0.05) {
      ctx.globalAlpha = breath.goodnight * 0.85;
      ctx.font = `300 ${Math.round(moonR * 0.15)}px Georgia, serif`;
      ctx.fillText('the moon is whole — rest now', cx, cy + moonR * 2.15);
    }
    ctx.restore();
  }

  drawWords(width, height, session, light) {
    const { ctx } = this;
    const cx = width / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // The title, small and out of the way at the top.
    ctx.globalAlpha = Math.max(0.2, light * 0.9);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `300 ${Math.round(Math.min(width, height) * 0.038)}px Georgia, serif`;
    ctx.fillText('Lullock', cx, height * 0.09);
    // The hint: one line, changing as the session goes.
    const puzzle = session.puzzle;
    let hint = 'turn the moon slowly — drag, or use ← →';
    if (puzzle.settledCount === 1) hint = 'one star rests — two more sleep on the ring';
    if (puzzle.settledCount === 2) hint = 'two stars rest — one more, gently';
    if (puzzle.complete) hint = 'the moon is whole';
    ctx.globalAlpha = Math.max(0.18, light * 0.75);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `300 ${Math.round(Math.min(width, height) * 0.026)}px Georgia, serif`;
    ctx.fillText(hint, cx, height * 0.9);
    ctx.restore();
  }
}
