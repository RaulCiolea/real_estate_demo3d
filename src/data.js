// Rooms of the apartment: areas from the floor plan, where a visitor stands on arrival, what they look at,
// the point that carries its name while walking (tag) and where its number lies on the floor of the 3D plan (mid), and which reference images show the room. Plan axes: x to the right, z towards the terrace, metres.
export const ROOMS = [
  { id: 'living', area: '26,32', shared: true, p: [-2.45, -0.95], t: [-2.5, 1.16, 3.0], tag: [-2.45, 1.25, 0.2], mid: [-1.8, -0.95], ph: ['living_1', 'living_2'] },
  { id: 'kitchen', area: '26,32', shared: true, p: [-3.45, 1.80], t: [-6.4, 1.22, 2.66], tall: [-6.3, 1.15, 2.74], tag: [-4.5, 1.35, 2.35], mid: [-5.1, 1.85], ph: ['kitchen_1', 'kitchen_2'] },
  { id: 'bedroom1', area: '17,90', p: [3.45, -2.2], t: [4.3, 0.98, 1.6], tag: [2.75, 1.3, -1.95], mid: [3.95, -1.7], ph: ['bedroom1_1'] },
  { id: 'bedroom2', area: '12,75', p: [0.02, -0.85], t: [0.88, 1.05, 3.2], tag: [0.05, 1.3, -1.1], mid: [0.25, -0.35], ph: ['bedroom2_1'] },
  { id: 'bathroom1', area: '5,50', p: [1.08, -3.18], t: [1.42, 0.90, -5.4], tall: [1.0, 0.95, -5.6], tag: [0.94, 1.3, -3.1], mid: [1.0, -5.1], ph: ['bathroom1_1'] },
  { id: 'bathroom2', area: '4,89', p: [-0.85, -3.4], t: [-1.75, 1.0, -5.6], tall: [-1.12, 0.95, -5.5], tag: [-1.5, 1.3, -3.1], mid: [-1.2, -5.1], ph: ['bathroom2_1'] },
  { id: 'hall', area: '4,95', p: [-2.55, -2.30], t: [2.3, 1.12, -1.95], tag: [-1.3, 1.3, -2.1], mid: [-0.3, -3.3], ph: ['hall_1'] },
  { id: 'balcony1', area: '12,63', p: [-3.72, 4.92], t: [1.6, 1.12, 5.3], tag: [-2.8, 1.3, 4.3], mid: [-2.85, 4.85], ph: ['balcony1_1'] },
  { id: 'balcony2', area: '3,51', p: [3.06, 3.32], t: [4.5, 1.05, 6.4], tag: [3.5, 1.3, 2.9], mid: [3.95, 3.9], ph: [] },
];
export const byId = Object.fromEntries(ROOMS.map((q) => [q.id, q]));
// rooms whose reflections matter while standing in a given one
export const NEAR = { living: ['kitchen', 'hall', 'balcony1'], kitchen: ['living'], hall: ['living', 'bathroom1', 'bathroom2', 'bedroom1', 'bedroom2'], bedroom1: ['balcony2', 'hall'], bedroom2: ['hall', 'balcony1'], bathroom1: ['hall'], bathroom2: ['hall'], balcony1: ['living', 'bedroom2'], balcony2: ['bedroom1'] };
// Cameras fitted to the reference images, in pixels of the 1400 x 1050 picture: position, direction, focal length, principal point,
// near plane (cuts away what stands between the camera and the room), part of the picture that is shown, how the doors stand, what is left out because it stands in front of the lens, and whether the lens is inside a wall.
export const SHOTS = {
  living_1: { p: [-2.63, 1.18, -3.1], d: [0, 0, 1], f: 1085, c: [682, 502], near: 2.1, crop: [0, 0, 1400, 1050] },
  living_2: { p: [-0.24, 1.093, 1.68], d: [-1, 0, 0], f: 842, c: [745, 537], near: 0.56, crop: [0, 0, 1400, 930], hide: ['sofaback', 'sofapil'] },
  kitchen_1: { p: [-0.02, 1.13, 1.79], d: [-1, 0, 0], f: 1403.5, c: [817, 595], near: 0.80, crop: [0, 0, 1400, 1050], hide: ['sofaback', 'sofapil'] },
  bedroom1_1: { p: [2.757, 1.25, -2.388], d: [0.329, 0, 0.944], f: 713, c: [700, 520], near: 0.05, crop: [0, 0, 1250, 1050], doors: { door_bedroom1: 0 }, hide: ['door_bedroom1'] },
  bedroom2_1: { p: [0.35, 1.065, -2.85], d: [0, 0, 1], f: 1088, c: [810, 580], near: 1.72, crop: [185, 0, 1180, 1050] },
  hall_1: { p: [-4.64, 1.20, -1.90], d: [1, 0, 0], f: 711, c: [712, 515], near: 1.75, crop: [262, 0, 1320, 1000], doors: { door_bathroom1: 0, door_bathroom2: 0, door_bedroom1: 1 } },
  bathroom1_1: { p: [1.07, 1.094, -2.36], d: [0, 0, -1], f: 735, c: [685, 515], near: 0.93, crop: [167, 0, 1233, 1050], doors: { door_bathroom1: 1 } },
  bathroom2_1: { p: [-0.777, 1.285, -3.027], d: [-0.349, 0, -0.937], f: 705, c: [700, 522], near: 0.05, crop: [200, 0, 1110, 1050], doors: { door_bathroom2: 1 }, inWall: true },
  balcony1_1: { p: [-3.87, 1.349, 5.139], d: [1, 0, 0], f: 595, c: [722, 519], near: 0.05, crop: [0, 0, 1400, 1050] },
};
SHOTS.kitchen_2 = SHOTS.living_2; // the same picture, filed under both rooms
