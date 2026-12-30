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
/** Weg des Lidknochens im Spiel je Kopfhöhe (`OPEN` in parts/fineface.ts): Danach richtet sich, wie fest das Lid an ihm hängt */ const OPEN = 0.11;
/**
 * Lebendiges Auge: Weiß, Iris an `x_gaze`, Oberlid und Wimpernkante an `x_lid`. Es blinzelt und blickt umher; der Bauplan der Figur braucht dafür `faceBones` oder `lively` (parts/character.ts).
 * `w`, `h` = halbe Breite und Höhe · `slant` hebt den äußeren Winkel · `peak` schiebt den höchsten Punkt nach außen (+) oder innen (−) · `round` 2 = rund, 3 = kantig · `droop` 0..0.6 = schweres Lid, das über der Iris hängt · `bag` 0..1 = Tränensack · `big` = Größe der Iris · `line` = Dicke der Wimpernkante · `lashes` = Zahl der Wimpern am äußeren Winkel · `cover` = Weg des Lids je Öffnung; mehr, wenn man die Figur von unten sieht
 * `seal` = so weit senkt sich das Lid auch in den Winkeln (Anteil von `h`), sonst bleibt dort bei geschlossenem Auge schräg gesehen ein weißer Spalt. An fertigen Dateien holt `nachbessern.mjs --lider` das nach
 * `n` = Feinheit: 8 statt 10 spart ein Drittel der Punkte, wo eine Datei an ihre Grenze stößt
 * Farben: `iris`, `lash`, `white`, `skin` (Ton des Lids, etwas dunkler als die Haut), dazu `glow` für eine leuchtende Iris, `shine` für leuchtendes Augenweiß, `pupil` und `spark`
 */
export function liveEye(side, x, y, { w, h, slant = 0.12, peak = 0.12, round = 2.2, droop = 0, bag = 0, big = 1, line = 1, lashes = 0, cover = 1.08, seal = 0.2, iris, glow, lash, white, skin, pupil = '1a1220', spark = 'fdfaf4', n = 10, shine }) {
  const at = (u, v) => [x + side * u * w, y + v * h + slant * u * w], full = (u) => (1 - Math.abs(u) ** round) * (1 + peak * u), top = (u) => full(u) * (1 - droop * 0.8), low = (u) => -(1 - Math.abs(u) ** 2) * 0.72, clip = (u, v) => Math.min(full(u) - 0.02, Math.max(low(u) + 0.02, v));
  const lidded = (u, part = 1) => (head) => { const k = Math.min(1, (((top(u) - low(u)) * cover + seal * (1 - Math.abs(u) ** 8)) * h) / (OPEN * head)) * part; return { x_lid: k, head: 1 - k }; }, gaze = () => ({ x_gaze: 1 }), fixed = () => () => ({ head: 1 });
  const disc = (r, dx = 0, dy = 0) => steps(n + 4, (t) => t * Math.PI * 2).slice(0, -1).map((a) => { const u = dx + (Math.cos(a) * r) / w, v = dy + (Math.sin(a) * r) / h; return at(u, clip(Math.max(-0.98, Math.min(0.98, u)), v)); });
  const us = steps(n, (t) => -1 + 2 * t), fold = (u) => full(u) + 0.1 + 0.5 * (1 - Math.abs(u) ** 2.5), falls = n < 10 ? [0, 0.45, 1] : [0, 0.3, 0.65, 1], levels = n < 10 ? [0, 0.35, 0.7, 1] : [0, 0.25, 0.5, 0.75, 1];
  const band = (wide, over, under) => levels.map((v) => us.map((u) => at(u * wide, low(u) - under + v * (full(u) + over - low(u) + under)))), R = h * 1.02 * big; // mehrere Linien, damit die Fläche der Rundung folgt
  return [
    ...(bag ? [{ rows: [us.map((u) => at(u * 0.9, low(u) - 0.1 - bag * 0.55 * (1 - u * u))), us.map((u) => at(u * 0.95, low(u) - 0.05))], tone: skin, lift: [0.0002, 0.0004], stipple: true, us, fine: true }] : []),
    { rows: band(1.05, 0.04, 0.14), us, tone: lash, lift: levels.map(() => 0.0003) }, { rows: band(1, 0, 0), us, tone: white, glow: shine, lift: levels.map(() => 0.001), part: 'white' }, { pts: disc(R, -0.02, 0.12), tone: iris, glow, lift: 0.0018, bind: gaze, sheet: 'gaze' }, { pts: disc(R * 0.5, -0.02, 0.12), tone: pupil, lift: 0.0026, bind: gaze, sheet: 'gaze' }, { pts: disc(R * 0.26, 0.13, 0.44), tone: spark, glow: 0.4, lift: 0.0033, bind: gaze, sheet: 'gaze', fine: true },
    { rows: falls.map((v) => us.map((u) => at(u * (1.04 + 0.04 * v), top(u) + v * (fold(u) - top(u))))), tone: skin, lift: falls.length < 4 ? [0.0042, 0.0039, 0.003] : [0.0042, 0.0041, 0.0037, 0.003], stipple: true, bind: falls.map((v) => (u) => lidded(u, (1 - v) ** 0.8)), us, sheet: 'lid', share: falls.map((v) => (1 - v) ** 0.8), fine: true },
    { rows: [us.map((u) => at(u * 1.04, top(u) - 0.05)), us.map((u) => at(u * 1.08, top(u) + 0.06 + line * (0.1 + 0.08 * (u + 1)) * (1 - 0.5 * Math.max(0, -u))))], tone: lash, lift: [0.005, 0.0052], bind: [lidded, lidded], us, sheet: 'lid', fine: true },
    ...steps(Math.max(1, lashes), (t) => t).slice(1).map((t) => { const u = 0.45 + 0.55 * t, [px, py] = at(u, top(u) + 0.1), l = h * (0.35 + 0.45 * t); return { pts: [[px - side * w * 0.07, py], [px + side * w * 0.07, py - h * 0.05], [px + side * l * (0.5 + 0.7 * t), py + l * 0.75]], tone: lash, lift: 0.0056, bind: () => lidded(u), sheet: 'lid', fine: true }; }).slice(0, lashes),
  ].map((f) => ({ ...f, ...(f.rows && !f.bind ? { bind: f.rows.map(() => fixed) } : {}), group: `eye${side}`, live: true }));
}
/** Ebnet vor dem Zeichnen beide Knopfaugen der Vorlage ein (`level` in nachbessern.mjs); `rx`, `ry` = Halbmesser der Knöpfe samt Rand, `dome` = Wölbung, `most` = so weit stehen sie höchstens vor (m) */
export const sockets = (x, y, gap, rx, ry, o = {}) => [1, -1].map((g) => ({ level: [x + g * gap, y, rx, ry], ...o }));
/** Beide lebendigen Augen: Mitte zwischen ihnen, Abstand der Augenmitte davon; `left`, `right` (Seiten der Figur) weichen ab, `dx`, `dy` verschieben */
export const eyes = (x, y, gap, o, { left = {}, right = {} } = {}) => [1, -1].flatMap((g) => { const own = { ...o, ...(g > 0 ? left : right) }; return liveEye(g, x + g * gap + (own.dx ?? 0), y + (own.dy ?? 0), own); });
/**
 * Lebendiger Mund: Er lächelt an `x_mouthL/R` und spricht an `x_jaw`; Zähne an `x_teeth`. `x`, `y` = Mitte der Lippenlinie, `w` = halbe Breite.
 * `smile` hebt (+) oder senkt (−) die Winkel · `skew` hebt den linken Winkel gegen den rechten · `up`, `low` = Fülle der Lippen in der Mitte · `bow` 0..1 = Amorbogen · `open` = in Ruhe geöffnet · `line` = Dicke der Lippenlinie · `bite` = Lage der Zähne vor der Mundhöhle (m), mehr bei weit offenem Mund · `reach` = Breite der Zahnreihe, 1 = bis in die Winkel (gleiche Spalten wie die Mundhöhle, auf unebener Haut nötig) · `steep` = so steil darf die Haut nach unten höchstens vortreten (m je m); was mehr vorspringt (Bart), weicht
 * Farben: `lip`, `lipLow`, `rim` (Linie), `teeth`, `cave` (Mundhöhle). Unter einem Bart `up`/`low` klein halten.
 */
export function lips(x, y, { w, smile = 0, skew = 0, up = 0.005, low = 0.007, bow = 0.5, open = 0, line = 0.0011, bite = 0.0009, reach = 0.84, steep, lip, lipLow, rim, teeth = 'eee6d8', cave = '3a161c', n = 14 }) {
  const us = steps(n, (t) => -1 + 2 * t), e = (u) => Math.sqrt(Math.max(0, 1 - u * u)), mid = (u) => y + smile * u * u + skew * u, px = (u) => x + u * w, slit = (u) => open * e(u) ** 1.4, crown = (u) => up * e(u) * (1 - bow * 0.42 * Math.exp(-((u / 0.16) ** 2)) + bow * 0.12 * Math.exp(-(((Math.abs(u) - 0.3) / 0.16) ** 2)));
  const corner = (u) => { const k = Math.min(1, Math.max(0, (Math.abs(u) - 0.3) / 0.7)); return k * k * (3 - 2 * k); }, side = (u) => (u < 0 ? 'x_mouthR' : 'x_mouthL'), other = (u) => (u < 0 ? 'x_mouthL' : 'x_mouthR');
  const above = (u) => () => { const k = corner(u); return { [side(u)]: k + (1 - k) / 2, [other(u)]: (1 - k) / 2 }; }, hung = (bone) => (u) => () => ({ [side(u)]: corner(u), [bone]: 1 - corner(u) }), row = (f, s = 1) => us.map((u) => [px(u * s), f(u)]), /* Zahnreihe: dieselben Spalten wie die Mundhöhle, nur die äußeren rücken ein; so bleibt sie in jeder Miene davor */ bitten = (f, s) => us.map((u) => { const v = Math.max(-s, Math.min(s, u)); return [px(v), f(v)]; });
  return [
    { rows: [row((u) => mid(u) - slit(u) - low * 0.4 * e(u)), row(mid)], tone: cave, lift: [0.0004, 0.0004], bind: [hung('x_jaw'), above], us },
    { rows: [bitten((u) => mid(u) - slit(u) - low * 0.3 * e(u), reach), bitten(mid, Math.min(1, reach + 0.02))], tone: teeth, lift: [bite, bite], bind: [hung('x_teeth'), above], us },
    { rows: [row((u) => mid(u) - slit(u) - low * e(u) ** 0.8), row((u) => mid(u) - slit(u) - low * 0.5 * e(u)), row((u) => mid(u) - slit(u))], tone: lipLow, lift: [0.0012, 0.0024, 0.0016], bind: [hung('x_jaw'), hung('x_jaw'), hung('x_jaw')], us },
    { rows: [row(mid), row((u) => mid(u) + crown(u) * 0.5), row((u) => mid(u) + crown(u))], tone: lip, lift: [0.0018, 0.0022, 0.0012], bind: [above, above, above], us },
    { rows: [row((u) => mid(u) - line * (0.4 + 0.6 * e(u)), 1.05), row((u) => mid(u) + line * 0.7 * (0.4 + 0.6 * e(u)), 1.05)], tone: rim, lift: [0.0029, 0.0029], bind: [above, above], us },
  ].map((f) => ({ ...f, group: 'mouth', sheet: 'lips', live: true, ...(steep === undefined ? {} : { steep }) }));
}
/** Geschlossenes Auge in Ruhe, ohne Bewegung: weicher Lidrand als Sichel, Falte darüber, `lashes` Wimpern nach außen. `sag` = Durchhang, `r` = halbe Dicke */
export function shut(side, x, y, { w, sag, r, lash, skin, lashes = 0 }) {
  const at = (u, d) => [x + side * u * w, y - sag * (1 - u * u) + d], thick = (u) => r * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - u * u))), arc = (f, g) => [...steps(10, (t) => at(-1 + 2 * t, f(-1 + 2 * t))), ...steps(10, (t) => at(1 - 2 * t, g(1 - 2 * t)))];
  return [{ pts: arc((u) => 0.0068 - 0.0035 * u * u + r * 0.35, (u) => 0.0068 - 0.0035 * u * u - r * 0.35), tone: skin, lift: 0.0002 }, { pts: arc(thick, (u) => -thick(u)), tone: lash, lift: 0.0004 },
    ...steps(Math.max(1, lashes), (t) => t).slice(1).map((t) => { const [px, py] = at(0.3 + 0.7 * t, -r * 0.5), l = w * (0.16 + 0.12 * t); return { pts: [[px - w * 0.045, py], [px + w * 0.045, py], [px + side * l * (0.4 + 0.5 * t), py - l * 0.8]], tone: lash, lift: 0.0006, fine: true }; }).slice(0, lashes)].map((f) => ({ ...f, group: `eye${side}` }));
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
