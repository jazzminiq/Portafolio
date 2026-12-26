// One timeline for both DOM typography and the Three.js camera. Integer values
// are resting spreads. The fractions in between run equally in either direction.
export interface Frame {
  cover: number;
  position: number;
  invalidate?: () => void;
}

export const unit = (n: number) => Math.min(1, Math.max(0, n));
export function ramp(a: number, b: number, n: number) {
  const t = unit((n - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export const passage = (p: number) => unit((p - 0.14) / 0.72);
export const envelope = (f: number) =>
  ramp(0, 0.23, f) * (1 - ramp(0.73, 1, f));

// Constant speed between two short, parabolic acceleration ramps. Avoid
// speeding up precisely in the middle, where the reader sees the most detail.
export function travel(t: number) {
  const a = 0.18;
  if (t < a) return (t * t) / (2 * a * (1 - a));
  if (t > 1 - a) return 1 - (1 - t) ** 2 / (2 * a * (1 - a));
  return (t - a * 0.5) / (1 - a);
}

// Index shared by the fallback plates and the WebGL stage.
const models = ["volume", "atlas", null, "lock", "volume", null] as const;
export function modelAt(position: number) {
  const index = Math.floor(position);
  const f = passage(position - index);
  return f > 0 && f < 1 ? models[index - 1] : null;
}
