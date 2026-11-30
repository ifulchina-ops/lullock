// Lullock tuning: every number that sets the session's pace and mood.
// Nothing here hurries: the moon turns slowly, the dimming is gradual, and
// the breathing cue runs on slow breaths.

export const CONFIG = {
  // The puzzle: three sleep stars rest on the ring; the crescent must visit each.
  starCount: 3,
  // How close the crescent must be to a star, in radians, before it settles.
  settleTolerance: 0.09,
  // The moon's fastest turn, radians per second — deliberately slow.
  maxTurnSpeed: 0.55,
  // Dragging maps sideways pixels to radians; small, so a long drag is a slow turn.
  dragToAngle: 0.004,
  // Keyboard turning: radians per second while a key is held.
  keyTurnSpeed: 0.35,
  // The moon eases toward the drag target instead of snapping to it.
  turnEase: 0.08,
  // The magnet: once the player lets go near a waiting star, the moon is
  // gently drawn the last little way in. Radius in radians; pull per second,
  // stronger the closer the crescent already is. It only runs hands-off, so
  // it never fights a drag or a held key. The radius must stay wider than
  // settleTolerance, or the magnet could never reach a star at all.
  magnetRadius: 0.3,
  magnetPull: 0.9,
  // How long a settled star takes to gather from the ring into the moon.
  gatherSeconds: 0.9,
  // Dimming: the scene's light and the hum's volume at each settled count.
  // Index 0 is the bright opening, index 3 the dim end before breathing.
  lightLevels: [1.0, 0.82, 0.64, 0.48],
  volumeLevels: [1.0, 0.72, 0.5, 0.32],
  // How quickly light and volume glide to their new level, per second.
  dimEase: 0.35,
  // The pad's low-pass cutoff follows the dim: a bright room hums at
  // 620 Hz, the dimmest room at 348 Hz — the hum gets woollier as the
  // room darkens, the way a real room sounds with the lights low.
  filterCutoffBright: 620,
  filterCutoffDim: 348,
  // The breathing cue: four slow breaths, in for 5s, out for 6s.
  breaths: 4,
  breatheInSeconds: 5,
  breatheOutSeconds: 6,
  // The goodnight line fades in over this many seconds after the last breath.
  goodnightFadeSeconds: 4,
  // After goodnight the moon drifts on its own, barely moving.
  idleDriftSpeed: 0.03,
};

// The palette stays low-contrast and readable as it darkens: deep indigo sky,
// a warm cream moon, and soft gold stars.
export const PALETTE = {
  skyTop: [24, 30, 58],
  skyBottom: [52, 58, 96],
  moon: '#f2e7c9',
  moonShadow: '#d9cba4',
  star: '#f6d98a',
  starSettled: '#ffe9b0',
  ring: 'rgba(207, 214, 234, 0.28)',
  guide: 'rgba(246, 217, 138, 0.35)',
  text: '#e8e4d4',
  textDim: '#b9bdd1',
  breathRing: 'rgba(232, 228, 212, 0.55)',
};
