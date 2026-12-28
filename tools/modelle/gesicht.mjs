/** Gesichtszüge als Vielecke in x/y des Modells (m), für `draw` in nachbessern.mjs. `side` +1 = linkes Auge der Figur (+x). */
const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** Ein Auge von unten nach oben: Lidstrich, Augapfel, Iris, Pupille, Glanzlicht. `w`, `h` = halbe Breite und Höhe, `slant` hebt den äußeren Winkel */
export function eye(side, x, y, { w, h, slant = 0.15, iris, glow, lash, white }) {
  const at = (u, v) => [x + side * u * w, y + v * h + slant * u * w], top = (u) => (1 - Math.abs(u) ** 2.2) * (1 + 0.12 * u), low = (u) => -(1 - Math.abs(u) ** 2) * 0.72;
  const open = [...steps(8, (t) => at(-1 + 2 * t, top(-1 + 2 * t))), ...steps(6, (t) => at(1 - 2 * t, low(1 - 2 * t))).slice(1, -1)];
  const lid = [...steps(8, (t) => { const u = -1.06 + 2.32 * t; return at(u, (u > 1 ? 0.25 : top(Math.max(-1, u))) + 0.42 * Math.min(1, 0.35 + t)); }), ...steps(6, (t) => at(1.06 - 2.1 * t, low(Math.min(1, 1.06 - 2.1 * t)) - 0.13))];
  const disc = (r, dx = 0, dy = 0) => steps(12, (t) => t * Math.PI * 2).slice(0, -1).map((a) => { const u = dx + (Math.cos(a) * r) / w, v = dy + (Math.sin(a) * r) / h; return at(u, Math.min(top(u) - 0.02, Math.max(low(u) + 0.02, v))); });
  return [{ pts: lid, tone: lash, lift: 0.0002 }, { pts: open, tone: white, lift: 0.0009 }, { pts: disc(h * 1.02, -0.04, 0.14), tone: iris, glow, lift: 0.0016 }, { pts: disc(h * 0.5, -0.04, 0.14), tone: '1b1033', lift: 0.0023 }, { pts: disc(h * 0.27, 0.12, 0.46), tone: 'fdfbff', glow: 0.4, lift: 0.003 }].map((f) => ({ ...f, group: `eye${side}` }));
}
/** Braue: Bogen von innen nach außen, der ausläuft */
export function brow(side, x, y, { w, r, arch = 0.35, tone }) {
  const mid = (u) => [x + side * u * w, y + (arch * (1 - (u - 0.25) ** 2) - arch * 0.5) * w], wide = (u) => r * (1 - 0.8 * ((u + 1) / 2) ** 2);
  return { pts: [...steps(6, (t) => { const u = -1 + 2 * t, p = mid(u); return [p[0], p[1] + wide(u)]; }), ...steps(6, (t) => { const u = 1 - 2 * t, p = mid(u); return [p[0], p[1] - wide(u)]; })], tone, lift: 0.0002, group: `brow${side}` };
}
/** Geschlossener Mund: Oberlippe mit Bogen, Unterlippe, dunkle Fuge */
export function mouth(x, y, { w, h, smile = 0.1, upper, lower, seam }) {
  const line = (u) => y + smile * w * u * u, rise = (u) => (1 - Math.abs(u) ** 1.7) * (0.75 + 0.35 * Math.min(1, Math.abs(u) / 0.3)), at = (u, dy) => [x + u * w, line(u) + dy], along = (n, f) => steps(n, (t) => f(-1 + 2 * t));
  return [{ pts: [...along(10, (u) => at(u, rise(u) * h * 0.62)), ...along(6, (u) => at(-u, 0)).slice(1, -1)], tone: upper, lift: 0.0002 }, { pts: [...along(6, (u) => at(u, 0)), ...along(8, (u) => at(-u, -h * (1 - u ** 2) ** 0.8)).slice(1, -1)], tone: lower, lift: 0.0002 }, { pts: [...along(8, (u) => at(u * 1.04, 0.0009 * (1.2 - u * u))), ...along(8, (u) => at(-u * 1.04, -0.0009 * (1.2 - u * u)))], tone: seam, lift: 0.001 }].map((f) => ({ ...f, group: 'mouth' }));
}
/** Sehschlitz eines Helms: dunkle Fassung mit leuchtendem Kern. `from`, `to` = Abstand von der Mitte, `slant` hebt das äußere Ende */
export function slit(side, x, y, { from, to, h, slant = 0.03, tone, glow, frame }) {
  const at = (r, v) => [x + side * r, y + v + slant * (r - from)], bar = (g) => [at(from + 0.006 - g, -h - g), at(to - 0.004, -h * 0.8 - g), at(to + g, 0), at(to - 0.004, h * 0.75 + g), at(from - g, h * 0.55 + g)];
  return [{ pts: bar(0.0032), tone: frame, lift: 0.0002 }, { pts: bar(0), tone, glow, lift: 0.001 }].map((f) => ({ ...f, group: `slit${side}`, plane: true }));
}
/** Augenlicht in einer dunklen Höhle: rundes Vieleck mit hellem Kern */
export function light(side, x, y, r, { tone, core, glow }) {
  const disc = (k) => steps(10, (t) => t * Math.PI * 2).slice(0, -1).map((a) => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]);
  return [{ pts: disc(1), tone, glow, lift: 0.0002 }, { pts: disc(0.45), tone: core, glow, lift: 0.001 }].map((f) => ({ ...f, group: `light${side}` }));
}
