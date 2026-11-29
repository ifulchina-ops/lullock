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

  // Every frame: glide light and volume toward their targets.
  update(dt) {
    const step = 1 - Math.exp(-CONFIG.dimEase * dt);
    this.light += (this.targetLight - this.light) * step;
    this.volume += (this.targetVolume - this.volume) * step;
  }
}
