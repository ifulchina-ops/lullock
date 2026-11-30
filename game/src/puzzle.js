// The puzzle: one slow rotating moon with a crescent gap, and three sleep
// stars resting on a ring around it. The player turns the moon — drag, arrow
// keys, or the mouse wheel — until the crescent rests on a star. The star
// settles into the moon, the room dims a step, and the next star waits.
// There is no score, no timer, no fail state: a star never punishes a miss,
// and turning the wrong way simply turns back.
//
// Two things make the settle feel good instead of fiddly. First, a magnet:
// once the player lets go near a waiting star, the moon is gently drawn the
// last little way in, so a near miss still lands. Second, a gather: the
// settled star travels from the ring into the moon over just under a second,
// with a soft ring pulse, instead of teleporting.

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
    // A star mid-gather: { index, t } with t running 0 to 1.
    this.gather = null;
    // 1 just after a settle, decaying to 0: drives the ring pulse.
    this.settlePulse = 0;
    // True once the session is done: the moon drifts on its own.
    this.idle = false;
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

  // Which way the nearest waiting star lies: -1 anticlockwise, 1 clockwise,
  // 0 when there is none or the crescent already rests on it.
  directionToNearest() {
    if (this.complete) return 0;
    const diff = wrapAngle(this.starAngles[this.nearestStar] - this.angle);
    if (Math.abs(diff) < CONFIG.settleTolerance) return 0;
    return diff > 0 ? 1 : -1;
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
        this.gather = { index: i, t: 0 };
        this.settlePulse = 1;
        if (this.onSettle) this.onSettle(this.settledCount);
        return;
      }
    }
  }

  // Back to the bright opening: the moon, the stars, and the drift all reset.
  reset() {
    this.angle = -Math.PI / 2;
    this.targetAngle = this.angle;
    this.settled = this.starAngles.map(() => false);
    this.settledCount = 0;
    this.dragging = false;
    this.nearestStar = 0;
    this.gather = null;
    this.settlePulse = 0;
    this.idle = false;
  }

  // Every frame: ease the moon toward its target, capped at a slow turn.
  update(dt) {
    // Idle drift after goodnight: the moon turns on its own, barely.
    if (this.idle) {
      this.targetAngle = wrapAngle(this.targetAngle + CONFIG.idleDriftSpeed * dt);
    }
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
    // The magnet: hands off the moon, near a waiting star, it is drawn in.
    // Only while the player is not dragging, and only inside the magnet
    // radius — the pull is a small fraction of the remaining angle each
    // frame, so it guides without ever yanking.
    if (!this.dragging && !this.complete) {
      const starAngle = this.starAngles[this.nearestStar];
      const d = Math.abs(wrapAngle(starAngle - this.angle));
      if (d < CONFIG.magnetRadius && d > CONFIG.settleTolerance) {
        const closeness = 1 - d / CONFIG.magnetRadius;
        const pull = Math.min(1, CONFIG.magnetPull * closeness * dt);
        this.targetAngle = wrapAngle(
          this.targetAngle + wrapAngle(starAngle - this.targetAngle) * pull,
        );
      }
    }
    // The gather and the ring pulse run on their own clocks.
    if (this.gather) {
      this.gather.t += dt / CONFIG.gatherSeconds;
      if (this.gather.t >= 1) this.gather = null;
    }
    if (this.settlePulse > 0) {
      this.settlePulse = Math.max(0, this.settlePulse - dt / 1.2);
    }
    // While dragging, a gentle live check: passing exactly over a star with
    // the moon barely moving still gathers it, so slow play is rewarded.
    // The gap is measured fresh here, after this frame's ease step.
    if (this.dragging) {
      const gap = Math.abs(wrapAngle(this.targetAngle - this.angle));
      if (gap < 0.01) this.trySettle();
    }
  }
}
