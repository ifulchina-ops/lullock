// The dimming: as each sleep star settles, the scene's light and the hum's
// volume glide down one step — gradually, never a sudden jump. The dimmer
// owns the current light level; the renderer and the audio read it.

import { CONFIG } from './config.js';

export class Dimmer {
  constructor() {
    this.light = CONFIG.lightLevels[0];
    this.targetLight = CONFIG.lightLevels[0];
    this.volume = CONFIG.volumeLevels[0];
    this.targetVolume = CONFIG.volumeLevels[0];
  }

  // A star settled: step the light and the volume down one level.
  stepDown(settledCount) {
    const index = Math.min(settledCount, CONFIG.lightLevels.length - 1);
    this.targetLight = CONFIG.lightLevels[index];
    this.targetVolume = CONFIG.volumeLevels[index];
  }

  // The breathing cue wants the room at its dimmest, so hold the last step.
  holdDim() {
    this.targetLight = CONFIG.lightLevels[CONFIG.lightLevels.length - 1];
    this.targetVolume = CONFIG.volumeLevels[CONFIG.volumeLevels.length - 1];
  }

  // Back to the bright opening, for a replay. The hum's own level returns
  // through main.js, which calls audio.setVolumeLevel after this reset.
  reset() {
    this.light = CONFIG.lightLevels[0];
    this.targetLight = CONFIG.lightLevels[0];
    this.volume = CONFIG.volumeLevels[0];
    this.targetVolume = CONFIG.volumeLevels[0];
  }

  // How far the room has dimmed, 0 at the bright opening to 1 at its dimmest.
  get progress() {
    const top = CONFIG.lightLevels[0];
    const bottom = CONFIG.lightLevels[CONFIG.lightLevels.length - 1];
    if (top <= bottom) return 0;
    return Math.min(1, Math.max(0, (top - this.light) / (top - bottom)));
  }

  // Every frame: glide light and volume toward their targets.
  update(dt) {
    const step = 1 - Math.exp(-CONFIG.dimEase * dt);
    this.light += (this.targetLight - this.light) * step;
    this.volume += (this.targetVolume - this.volume) * step;
  }
}
