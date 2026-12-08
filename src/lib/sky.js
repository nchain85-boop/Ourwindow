// Sky colours for each partner's "window", driven by their local time (via time.js helpers).
import { getZonedParts } from './time.js';

// [top, bottom] sky colours at each local hour; interpolated by minute.
const SKY = [
  ['#15132e', '#2c2552'], ['#14122c', '#29224d'], ['#14122c', '#2a234f'], ['#16143a', '#2f2858'],
  ['#1d1a44', '#3d3266'], ['#2d2a5c', '#8a6a9a'], ['#6f6aa6', '#f2a98e'], ['#a8b8e0', '#fbcfae'],
  ['#9ccbec', '#f9e2c8'], ['#8ec6ec', '#e7f2f6'], ['#86c2ec', '#e6f3f8'], ['#82c0ec', '#e4f3f9'],
  ['#80bfec', '#e4f3f9'], ['#82c0ea', '#e6f2f6'], ['#8cc3e6', '#f1eedf'], ['#9cc6e0', '#f8e4c4'],
  ['#b4bfd6', '#f9cf9c'], ['#c99bb0', '#f7a57e'], ['#9a6f9e', '#f18a78'], ['#56457f', '#e3868f'],
  ['#2f2a5e', '#8a5f8a'], ['#211d47', '#4a3a6c'], ['#1a173d', '#352b5a'], ['#16143a', '#2e2756'],
];

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const [A, B] = [hex(a), hex(b)];
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(' ')})`;
};

export function skyFor(date, tz) {
  const { hour, minute } = getZonedParts(date, tz);
  const t = minute / 60;
  const [a, b] = [SKY[hour], SKY[(hour + 1) % 24]];
  const h = hour + t;
  const isDay = h >= 6 && h < 19;
  // Sun/moon travel along an arc across the window.
  const p = isDay ? (h - 6) / 13 : ((h < 6 ? h + 24 : h) - 19) / 11;
  return {
    top: mix(a[0], b[0], t),
    bottom: mix(a[1], b[1], t),
    isDay,
    night: h < 5 || h >= 20.5,
    // dark text reads better on bright daytime skies
    bright: h >= 7.5 && h < 16.5,
    orb: { x: 12 + p * 76, y: 62 - Math.sin(Math.PI * p) * 44 },
  };
}
