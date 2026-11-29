// Lullock's sound: a soft pad hum that quiets as the session dims, and one
// gentle chime each time a sleep star settles. Everything is synthesized with
// the Web Audio API — no sound files, no network. Sound starts only after
// the player's first gesture, so the page never startles anyone.

import { CONFIG } from './config.js';

// Two detuned sine voices a fifth apart, through a low-pass filter: warm and
// woolly, never bright. A third voice, an octave up and barely there, adds air.
const PAD_FREQUENCIES = [110.0, 164.81, 220.0];
const PAD_GAINS = [0.05, 0.035, 0.012];

export class LullockAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.padGain = null;
    this.started = false;
    this.targetVolume = CONFIG.volumeLevels[0];
    this.currentVolume = CONFIG.volumeLevels[0];
  }

  // Called on the first pointer or key gesture. Safe to call repeatedly.
  ensureStarted() {
    if (this.started) return;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.0;
      this.master.connect(this.context.destination);

      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      filter.connect(this.master);

      this.padGain = this.context.createGain();
      this.padGain.gain.value = 1.0;
      this.padGain.connect(filter);

      for (let i = 0; i < PAD_FREQUENCIES.length; i++) {
        const voice = this.context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = PAD_FREQUENCIES[i];
        // A slow, barely-there shimmer so the pad never sounds flat.
        const shimmer = this.context.createOscillator();
        shimmer.type = 'sine';
        shimmer.frequency.value = 0.07 + i * 0.03;
        const shimmerGain = this.context.createGain();
        shimmerGain.gain.value = 2.2;
        shimmer.connect(shimmerGain);
        shimmerGain.connect(voice.frequency);
        const voiceGain = this.context.createGain();
        voiceGain.gain.value = PAD_GAINS[i];
        voice.connect(voiceGain);
        voiceGain.connect(this.padGain);
        voice.start();
        shimmer.start();
      }

      // The hum fades in over six slow seconds, never a sudden sound.
      this.master.gain.linearRampToValueAtTime(0.5, this.context.currentTime + 6);
      this.started = true;
    } catch {
      // No audio on this machine: the game plays silently, which is fine.
      this.context = null;
    }
  }

  // The session's quieting: set the level the hum glides toward.
  setVolumeLevel(level) {
    this.targetVolume = level;
  }

  // One soft chime when a star settles: a high sine struck once, decaying
  // over three seconds, quieter with each star as the room dims.
  chime(settledCount) {
    if (!this.context || !this.master) return;
    try {
      const now = this.context.currentTime;
      const voice = this.context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = settledCount === 1 ? 523.25 : settledCount === 2 ? 493.88 : 440.0;
      const gain = this.context.createGain();
      const peak = 0.12 / settledCount;
      gain.gain.setValueAtTime(0.0, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.0);
      voice.connect(gain);
      gain.connect(this.master);
      voice.start(now);
      voice.stop(now + 3.2);
    } catch {
      // A failed chime is never worth interrupting the session.
    }
  }

  // Called every frame: glide the hum's volume toward its target level.
  update(dt) {
    if (!this.context || !this.master) return;
    const step = 1 - Math.exp(-CONFIG.dimEase * dt);
    this.currentVolume += (this.targetVolume - this.currentVolume) * step;
    this.master.gain.setTargetAtTime(0.5 * this.currentVolume, this.context.currentTime, 0.4);
  }
}
