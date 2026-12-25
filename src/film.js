// The guided film: one camera move from the tower into the apartment, through the rooms and out over the city.
// Keys in frame 'a' use the apartment's axes (heights above its floor), keys in frame 'c' the city's axes.
import { TERRACE_OUTSIDE } from './options.js';
export const MARKS = [
  { id: 'tower', t: 0 }, { id: 'floor', t: 5.4 }, { id: 'welcome', t: 13.4 }, { id: 'living', t: 17.8, wait: [23.5, 29.0], next: 'kitchen' }, { id: 'kitchen', t: 32.5, wait: [38.5, 44.0], next: 'bedroom1' },
  { id: 'bedroom1', t: 54.0, wait: [58.5, 64.0], next: 'balcony2' }, { id: 'balcony2', t: 67.6 }, { id: 'city', t: 72.6, wait: [78.0, 84.0], next: 'tower' }, { id: 'end', t: 92.5 },
];
export const END = 99;
// k: 0 on a phone held upright, 1 on a wide screen
export const keys = (floorHeight, k) => {
  const y = floorHeight + 1.55, up = 1 - k, n = 0.58; // the film runs at sunset until it leaves the bedroom
  const a = (t, p, look, fov, o = {}) => ({ t, f: 'a', p, look, fov, n, ...o }), c = (t, p, look, fov, o = {}) => ({ t, f: 'c', p, look, fov, n, ...o });
  return [
    // the tower
    c(2.4, [54, 24, 116 + up * 60], [33, 46, -78], 34),
    c(5.6, [24, y * 0.66, 74 + up * 46], [33, y * 0.86, -76], 40),
    c(9.2, [26, y + 5, 12 + up * 16], [37, y - 0.5, -72], 40),
    ...(TERRACE_OUTSIDE ? [ // over the terrace and through its door
      a(12.4, [-2.9, 2.3, 24], [-2.4, 1.5, 3], 44),
      a(14.6, [-2.58, 1.72, 7.6], [-2.4, 1.4, 1], 54),
      a(16.8, [-2.50, 1.56, 3.7], [-2.1, 1.30, -1], 60)
    ] : [ // to the window, and from there into the living room
      a(12.4, [-2.5, 2.5, 24], [-1.9, 1.7, 3], 44),
      a(15.0, [-1.92, 1.90, 6.3], [-1.80, 1.86, 1], 48, { go: 0.45 }),
      a(15.0, [-2.36, 1.60, 3.05], [-2.0, 1.36, -1], 60, { cut: 1, go: 1 })
    ]),
    a(19.8, [-2.92, 1.50, 2.12], [-1.2, 1.06, -0.2], 60),
    a(23.2, [-3.22, 1.47, 1.34], [-0.9, 0.95, 1.5], 60),
    a(27.4, [-3.30, 1.47, 1.00], [-2.1, 1.12, 3.6], 60),
    // kitchen
    a(31.2, [-3.36, 1.48, 1.58], [-5.4, 1.10, 2.7], 60),
    a(34.8, [-4.20, 1.50, 2.02], [-6.0, 0.98, 3.05], 62),
    a(38.6, [-4.95, 1.52, 2.10], [-6.35, 0.86, 2.62], 58),
    a(42.4, [-4.75, 1.52, 2.20], [-6.0, 0.96, 3.2], 60),
    // through the living room and the hall
    a(45.9, [-3.55, 1.52, 1.45], [-1.5, 1.20, -0.7], 62),
    a(47.6, [-3.60, 1.53, 0.12], [-1.2, 1.28, -1.6], 62),
    a(49.4, [-2.58, 1.53, -1.12], [-0.5, 1.36, -2.30], 60),
    a(51.4, [-1.0, 1.53, -1.98], [2.3, 1.32, -2.02], 60),
    a(53.4, [1.35, 1.52, -2.06], [3.9, 1.24, -1.80], 60),
    // master suite
    a(56.0, [2.98, 1.50, -2.04], [4.65, 1.02, -0.5], 60),
    a(59.6, [3.62, 1.48, -1.62], [4.50, 0.92, 0.9], 60),
    a(63.4, [3.20, 1.48, 0.22], [4.1, 1.10, 2.6], 60),
    a(65.9, [3.74, 1.51, 1.72], [3.84, 1.32, 6], 60), // between the curtains
    // out over the city, while the evening turns to night
    a(68.3, [3.86, 1.62, 3.60], [3.4, 1.05, 9], 58),
    a(70.6, [3.2, 4.2, 10.5], [-1.0, -5.0, 40], 54, { n: 0.62 }),
    c(74.6, [8, y + 34, 40], [-40, 6, 190], 50, { n: 0.72 }),
    c(79.6, [96, y + 60, 92], [22, 26, -70], 46, { n: 0.86 }),
    c(84.6, [128, y + 42, 66], [30, 34, -78], 42, { n: 0.95 }),
    c(91.0, [84, 40, 122 + up * 60], [33, 45, -78], 37, { n: 1 }),
    c(END, [60, 27, 132 + up * 66], [33, 45, -78], 35, { n: 1, rest: 1 }),
  ];
};
