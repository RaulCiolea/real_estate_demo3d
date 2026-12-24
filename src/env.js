// One number drives the whole light: 0 = midday, 0.58 = sunset, 1 = night. The three stops are the baked states,
// everything between them is a blend used while the light is changing.
import * as THREE from 'three';
import { aptDirToCity } from './city.js';
export const STOPS = [0, 0.58, 1];
// Sun over Bucharest in mid October, in the apartment's axes (x right, y up, z towards the balcony); same vectors as the light maps.
const DAY = aptDirToCity(new THREE.Vector3(-0.18, 0.508, 0.842).normalize());
const SET = aptDirToCity(new THREE.Vector3(-0.69, 0.174, 0.703).normalize());
const K = {
  //        interior: sun colour and strength, sky tint and strength, lamps, exposure indoors and on the balcony
  t: [0, 0.58, 1],
  sun: [[1.0, 0.95, 0.87], [1.0, 0.56, 0.27], [1.0, 0.40, 0.18]], sunI: [3.4, 2.5, 0],
  sky: [[0.93, 0.97, 1.03], [1.03, 0.80, 0.74], [0.20, 0.28, 0.52]], skyI: [3.1, 1.0, 0.075], lamp: [0.62, 1.15, 1.25],
  exIn: [5.6, 3.5, 3.4], exBal: [1.35, 1.70, 3.9], exFar: [0.38, 0.46, 0.9], wbBal: [[1.07, 1, 0.90], [1.08, 1, 0.87], [1.10, 1, 0.88]],
  //        city: share of the night, street lamps, haze, exposure, white balance, extra exposure when seen from indoors
  night: [0, 0.30, 1], street: [0, 0.18, 1], haze: [1 / 5200, 1 / 4200, 1 / 5200], exOut: [0.43, 0.56, 2.7], wb: [[1.07, 1, 0.90], [1.08, 1, 0.87], [1, 1, 1]], view: [1.5, 1.35, 1.0], wbIn: [[0.955, 1, 1.09], [0.955, 1, 1.09], [1.04, 1, 0.94]],
};
// the eye gets used to a darker room: exposure on top of the general one, at midday, sunset and night
const EYE = { hall: [1.57, 1.15, 1.0], bedroom1: [1.52, 1.12, 1.0], bedroom2: [1.54, 1.08, 1.0], bathroom1: [0.77, 0.80, 0.78], bathroom2: [0.70, 0.74, 0.72] };
export const eye = (room, n) => { const q = EYE[room]; if (!q) return 1; const i = n < K.t[1] ? 0 : 1, t = Math.min(1, Math.max(0, (n - K.t[i]) / (K.t[i + 1] - K.t[i]))); return q[i] + (q[i + 1] - q[i]) * t; };
const mix = (a, b, t) => a + (b - a) * t, geo = (a, b, t) => Math.exp(mix(Math.log(a), Math.log(b), t));
export const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function envAt(n) {
  const i = n < K.t[1] ? 0 : 1, t = Math.min(1, Math.max(0, (n - K.t[i]) / (K.t[i + 1] - K.t[i])));
  const v = (k) => mix(K[k][i], K[k][i + 1], t), g = (k) => geo(K[k][i], K[k][i + 1], t), c = (k) => K[k][i].map((x, j) => mix(x, K[k][i + 1][j], t));
  const col = (k) => new THREE.Color().fromArray(c(k)), day = 1 - ss(0.10, 0.50, n), set = ss(0.10, 0.50, n) * (1 - ss(0.60, 0.80, n));
  const m = i ? ss(0.60, 0.94, n) : ss(0.08, 0.52, n), dir = DAY.clone().lerp(SET, i ? 1 : ss(0.05, 0.55, n)).normalize();
  return {
    n, day, set, sunColor: col('sun'), sunI: i ? K.sunI[1] : v('sunI'), skyColor: col('sky'), skyI: g('skyI'), lamp: v('lamp'), exIn: g('exIn'), exBal: g('exBal'), exFar: g('exFar'), exOut: g('exOut'), wb: c('wb'), wbIn: c('wbIn'), wbBal: c('wbBal'), view: v('view'), nightShare: v('night'),
    city: { a: i ? 'set' : 'noon', b: i ? 'night' : 'set', mix: m, sun: i ? 1 - ss(0.58, 0.80, n) : 1, night: i ? mix(0.30, 1, ss(0.60, 0.92, n)) : 0.30 * ss(0.30, 0.58, n), lamp: i ? mix(0.18, 1, ss(0.62, 0.95, n)) : 0.18 * ss(0.36, 0.58, n), haze: v('haze'), dir },
  };
}
