// The closing breathing cue: once the moon is whole, the puzzle rests and a
// soft circle breathes — in for five slow seconds, out for six — four times.
// Then a single goodnight line fades in, and the session is done. The cue is
// the whole ending: no button, no score, nothing to win.

import { CONFIG } from './config.js';

export class BreathingCue {
  constructor() {
    this.active = false;
    this.phase = 'in';
    this.phaseTime = 0;
    this.breath = 0;
    this.done = false;
    // 0 while the last breath runs, rising to 1 as goodnight fades in.
    this.goodnight = 0;
  }

  start() {
    this.active = true;
    this.phase = 'in';
    this.phaseTime = 0;
    this.breath = 0;
    this.done = false;
    this.goodnight = 0;
  }

  // The breath circle's size, 0 at its smallest to 1 at its fullest.
  get swell() {
    if (!this.active) return 0;
    const duration = this.phase === 'in' ? CONFIG.breatheInSeconds : CONFIG.breatheOutSeconds;
    const t = Math.min(1, this.phaseTime / duration);
    // Ease in and out so the circle never jumps at a phase change.
    const eased = t * t * (3 - 2 * t);
    return this.phase === 'in' ? eased : 1 - eased;
  }

  // The word the cue shows right now: breathe in, breathe out, or goodnight.
  get word() {
    if (this.done) return 'goodnight';
    if (!this.active) return '';
    return this.phase === 'in' ? 'breathe in' : 'breathe out';
  }

  // Every frame: advance the breath, and fade goodnight in after the last one.
  update(dt) {
    if (!this.active) return;
    if (this.done) {
      this.goodnight = Math.min(1, this.goodnight + dt / CONFIG.goodnightFadeSeconds);
      return;
    }
    this.phaseTime += dt;
    const duration = this.phase === 'in' ? CONFIG.breatheInSeconds : CONFIG.breatheOutSeconds;
    if (this.phaseTime >= duration) {
      this.phaseTime = 0;
      if (this.phase === 'in') {
        this.phase = 'out';
      } else {
        this.phase = 'in';
        this.breath++;
        if (this.breath >= CONFIG.breaths) {
          this.done = true;
          this.phase = 'in';
        }
      }
    }
  }
}
