// The puzzle: one slow rotating moon with a crescent gap, and three sleep
// stars resting on a ring around it. The player turns the moon — drag, arrow
// keys, or the mouse wheel — until the crescent rests on a star. The star
// settles into the moon, the room dims a step, and the next star waits.
// There is no score, no timer, no fail state: a star never punishes a miss,
// and turning the wrong way simply turns back.

import { CONFIG } from './config.js';

// Keep an angle inside (-PI, PI] so alignment math stays simple.
function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle <= -Math.PI) angle += Math.PI * 2;
  return angle;
}

export class MoonPuzzle {
  constructor() {
    // The crescent's angle on the ring, and the angle it is easing toward.
    this.angle = -Math.PI / 2;
    this.targetAngle = this.angle;
    // The stars sit at three fixed angles around the ring.
    this.starAngles = [Math.PI * 0.15, Math.PI * 0.85, Math.PI * 1.55];
    // settled[i] is true once star i has been gathered into the moon.
    this.settled = this.starAngles.map(() => false);
    this.settledCount = 0;
    // True while the player is dragging; settling only happens on release,
    // so a star is never snatched mid-turn.
    this.dragging = false;
    // The star the crescent is currently nearest, for the hint glow.
    this.nearestStar = 0;
    // Set by the settle callback so the session can dim and chime.
    this.onSettle = null;
  }

  get complete() {
    return this.settledCount >= CONFIG.starCount;
  }

  // The angle of the next star still waiting, or null once all are gathered.
  nextStarAngle() {
    for (let i = 0; i < this.starAngles.length; i++) {
      if (!this.settled[i]) return this.starAngles[i];
    }
    return null;
  }

  // A drag moves the moon sideways; the turn is capped so it stays slow.
  dragBy(pixels) {
    this.targetAngle = wrapAngle(this.targetAngle + pixels * CONFIG.dragToAngle);
  }

  // Holding a key turns the moon at a gentle fixed pace.
  turnByKeys(dt, direction) {
    this.targetAngle = wrapAngle(this.targetAngle + direction * CONFIG.keyTurnSpeed * dt);
  }

  // A wheel notch nudges the moon a little, never a spin.
  nudge(direction) {
    this.targetAngle = wrapAngle(this.targetAngle + direction * 0.12);
  }

  beginDrag() {
    this.dragging = true;
  }

  endDrag() {
    this.dragging = false;
    this.trySettle();
  }

  // The crescent's distance to a star's angle, in radians.
  distanceToStar(i) {
    return Math.abs(wrapAngle(this.starAngles[i] - this.angle));
  }

  // On release, if the crescent rests on a waiting star, the star settles.
  trySettle() {
    for (let i = 0; i < this.starAngles.length; i++) {
      if (this.settled[i]) continue;
      if (this.distanceToStar(i) <= CONFIG.settleTolerance) {
        this.settled[i] = true;
        this.settledCount++;
        // Ease the crescent exactly onto the star so the gather looks calm.
        this.targetAngle = this.starAngles[i];
        if (this.onSettle) this.onSettle(this.settledCount);
        return;
      }
    }
  }

  // Every frame: ease the moon toward its target, capped at a slow turn.
  update(dt) {
    const diff = wrapAngle(this.targetAngle - this.angle);
    const maxStep = CONFIG.maxTurnSpeed * dt;
    // Ease toward the target (a fraction of the remaining turn each frame)
    // and cap the step so the moon can never spin, however far the target is.
    const eased = diff * Math.min(1, CONFIG.turnEase * 60 * dt);
    const step = Math.max(-maxStep, Math.min(maxStep, eased));
    this.angle = wrapAngle(this.angle + step);
    // Track the nearest waiting star for the hint glow.
    let best = Infinity;
    let bestIndex = 0;
    for (let i = 0; i < this.starAngles.length; i++) {
      if (this.settled[i]) continue;
      const d = this.distanceToStar(i);
      if (d < best) {
        best = d;
        bestIndex = i;
      }
    }
    this.nearestStar = bestIndex;
    // While dragging, a gentle live check: passing exactly over a star with
    // the moon barely moving still gathers it, so slow play is rewarded.
    if (this.dragging && Math.abs(diff) < 0.01) this.trySettle();
  }
}
