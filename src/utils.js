/**
 * Shared math, color, and deterministic PRNG utilities.
 */
window.Valley = window.Valley || {};

window.Valley.utils = {
  clamp: (v, min, max) => (v < min ? min : v > max ? max : v),
  lerp: (a, b, t) => a + (b - a) * t,
  smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  },
  easeOutCubic: (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3),
  easeOutBack(t) {
    const x = Math.max(0, Math.min(1, t));
    return 1 + 2.45 * Math.pow(x - 1, 3) + 1.45 * Math.pow(x - 1, 2);
  },
  bell(p, center, width) {
    const d = (p - center) / width;
    return Math.exp(-d * d);
  },
  lerpRGB: (a, b, t) => [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ],
  rgb: (c, alpha) =>
    typeof alpha === "number"
      ? `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`
      : `rgb(${c[0]},${c[1]},${c[2]})`,
  mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
};
