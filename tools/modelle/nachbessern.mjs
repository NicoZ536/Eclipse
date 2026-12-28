/**
 * Bessert fertige Figuren- und Stückdateien nach, ohne die Rohvorlage: Farbflecken, falsch angebundene Kleinteile, Überstände. Spiel- und Nahdatei immer zusammen.
 *   node tools/modelle/nachbessern.mjs [name …]            wendet nachbesserungen.mjs an; was schon stimmt, bleibt, wie es ist. Nach jedem neuen Umwandeln einer Figur wieder aufrufen
 *   node tools/modelle/nachbessern.mjs --inseln <name …>   nennt Farbinseln der Spieldatei: Farbe, umgebende Farbe, Fläche, Ort und Knochen
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ShapeUtils, Vector2, Vector3 } from 'three';
import { FIXES } from './nachbesserungen.mjs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), list = args.includes('--inseln'), names = args.filter((a) => !a.startsWith('--'));
process.chdir(ROOT);
const hex = (c) => c.map((x) => Math.round(Math.min(1, Math.max(0, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)) * 255).toString(16).padStart(2, '0')).join('');
const far = (a, b) => Math.hypot(...[0, 2, 4].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));

/** Zusammenhängende Dreiecke gleicher Farbe */
function islands(d) {
  const T = d.lists[0], n = T.length / 3, tone = d.looks.map((l) => hex(l.c)), of = (t) => tone[d.look[T[t * 3]]], up = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, edges = new Map(), next = [];
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const a = d.place[T[t * 3 + k]], b = d.place[T[t * 3 + ((k + 1) % 3)]], key = a < b ? `${a},${b}` : `${b},${a}`, o = edges.get(key); if (o === undefined) edges.set(key, t); else if (of(o) === of(t)) up[root(t)] = root(o); else next.push([o, t]); }
  const all = new Map(), P = d.position;
  for (let t = 0; t < n; t++) {
    const r = root(t); let g = all.get(r); if (!g) all.set(r, (g = { tone: of(t), tris: [], area: 0, at: [0, 0, 0], round: new Map() })); const [a, b, c] = [0, 1, 2].map((k) => T[t * 3 + k] * 3), u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), s = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
    g.tris.push(t); g.area += s; for (let k = 0; k < 3; k++) g.at[k] += ((P[a + k] + P[b + k] + P[c + k]) / 3) * s;
  }
  for (const [a, b] of next) for (const [x, y] of [[a, b], [b, a]]) { const g = all.get(root(x)), o = of(y); g.round.set(o, (g.round.get(o) ?? 0) + 1); }
  for (const g of all.values()) g.at = g.at.map((x) => x / (g.area || 1));
  return [...all.values()];
}
const inBox = (p, b) => !b || b.every(([lo, hi], k) => p[k] >= lo && p[k] <= hi);

/** Farbflecken: Dreiecke der Farbe `from` im Kasten `box` nehmen die Farbe `to` an (höchstens Inseln von `most` m²), mit `dots` auch deren Punktierung oder Schraffur */
function recolour(d, { from, to, box, most = Infinity, near = 14, dots = false }) {
  let done = 0; const place = Array.from(d.place), position = Array.from(d.position), look = Array.from(d.look), looks = d.looks.map((l) => ({ ...l })), T = d.lists.map((l) => Uint32Array.from(l)), tone = looks.map((l) => hex(l.c)), copy = new Map(), P = d.position, froms = [from].flat();
  const hit = (c) => froms.some((f) => far(c, f) <= near), target = looks[tone.map((c, i) => [far(c, to), i]).sort((a, b) => a[0] - b[0])[0][1]], own = new Map();
  const twin = (l) => { let i = own.get(l); if (i === undefined) { own.set(l, (i = looks.length)); looks.push({ ...looks[l], c: target.c, metal: target.metal, glow: target.glow, noise: target.noise, tint: target.tint }); for (const k of ['metal', 'glow', 'noise', 'tint']) if (looks[i][k] === undefined) delete looks[i][k]; if (dots) { if (target.stipple) looks[i].stipple = true; else delete looks[i].stipple; } } return i; };
  const small = new Set(); if (most < Infinity) for (const g of islands(d)) if (g.area <= most) for (const t of g.tris) small.add([0, 1, 2].map((k) => d.lists[0][t * 3 + k]).join());
  const spots = small.size ? new Set([...small].flatMap((k) => k.split(',').map((v) => d.place[+v]))) : null;
  for (const l of T) for (let t = 0; t < l.length; t += 3) {
    const v = [l[t], l[t + 1], l[t + 2]], mid = [0, 1, 2].map((k) => (P[v[0] * 3 + k] + P[v[1] * 3 + k] + P[v[2] * 3 + k]) / 3); if (!hit(tone[d.look[v[0]]]) || !inBox(mid, box)) continue;
    if (spots && !v.every((q) => spots.has(d.place[q]))) continue; done++;
    for (let k = 0; k < 3; k++) { const q = v[k]; let i = copy.get(q); if (i === undefined) { copy.set(q, (i = look.length)); place.push(d.place[q]); position.push(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); look.push(twin(d.look[q])); } l[t + k] = i; }
  }
  if (!done) return 0; const from4 = [...Array.from({ length: d.n }, (_, i) => i), ...copy.keys()], pick = (a, n) => { const o = new a.constructor(from4.length * n); from4.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[v * n + k]; }); return o; };
  Object.assign(d, { shade: pick(d.shade, 1), thick: pick(d.thick, 1), skinIndex: pick(d.skinIndex, 4), skinWeight: pick(d.skinWeight, 4), place: Uint32Array.from(place), position: Float32Array.from(position), look: Uint16Array.from(look), looks, lists: T, n: from4.length });
  return done;
}
/** Kleinteil: Alle Orte im Kasten (wahlweise nur der Farbe `tone` oder nur lose Teile bis `loose` Dreiecke) hängen danach an `to`: { Knochen: Anteil } */
function rebind(d, { box, tone, loose, to }) {
  const names = Object.keys(to); let done = 0; for (const n of names) if (!d.bones.includes(n)) throw new Error(`Knochen ${n} fehlt`);
  const spots = new Set(); if (loose) for (const T of d.lists) for (const t of pieces(d, T, loose, box).flat()) for (let k = 0; k < 3; k++) spots.add(d.place[T[t + k]]);
  if (!loose) for (let v = 0; v < d.n; v++) if (inBox([d.position[v * 3], d.position[v * 3 + 1], d.position[v * 3 + 2]], box) && (!tone || far(hex(d.looks[d.look[v]].c), tone) < 14)) spots.add(d.place[v]);
  for (let v = 0; v < d.n; v++) { if (!spots.has(d.place[v])) continue; for (let k = 0; k < 4; k++) { const id = names[k] ? d.bones.indexOf(names[k]) : 0, w = names[k] ? to[names[k]] : 0; if (Math.abs(d.skinWeight[v * 4 + k] - w) > 0.01 || (w && d.skinIndex[v * 4 + k] !== id)) done++; d.skinIndex[v * 4 + k] = id; d.skinWeight[v * 4 + k] = w; } }
  return done;
}

/** Offene Schnittkanten (`fill`, im Kasten `box`): Jeder Rand wird in jeder Netzstufe zu einer Fläche geschlossen, in der Farbe seiner Nachbarn oder in `tone` */
function fill(d, { box, tone, most = Infinity }) {
  let done = 0; const at = new Map(), place = Array.from(d.place), position = Array.from(d.position), look = Array.from(d.look), from = Array.from({ length: d.n }, (_, i) => i), key = (q, l) => `${q},${l}`;
  for (let v = 0; v < d.n; v++) at.set(key(place[v], look[v]), v);
  const spot = new Map(); for (let v = 0; v < d.n; v++) spot.set(place[v], v);
  const P = (q) => new Vector3().fromArray(position, spot.get(q) * 3), corner = (q, l) => { let v = at.get(key(q, l)); if (v === undefined) { v = place.length; at.set(key(q, l), v); const o = spot.get(q); place.push(q); position.push(...position.slice(o * 3, o * 3 + 3)); look.push(l); from.push(o); } return v; };
  const lists = d.lists.map((list) => {
    const T = Array.from(list), edge = new Map(); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) edge.set(key(place[T[t + k]], place[T[t + ((k + 1) % 3)]]), look[T[t]]);
    const next = new Map(); for (const [e, l] of edge) { const [a, b] = e.split(',').map(Number); if (a !== b && !edge.has(key(b, a))) { if (!next.has(b)) next.set(b, []); next.get(b).push([a, l]); } }
    for (const start of [...next.keys()]) while (next.get(start)?.length) { // gegen den Umlauf der Nachbarn, damit die neue Fläche nach außen zeigt
      const ring = [], seen = new Map(), beside = new Map(); let q = start;
      const close = (loop) => { // ein Rand, der sich selbst berührt, zerfällt in einfache Ringe
        if (loop.length < 3) return; const pts = loop.map(P), mid = pts.reduce((s, p) => s.add(p), new Vector3()).divideScalar(pts.length), len = pts.reduce((s, p, i) => s + p.distanceTo(pts[(i + 1) % pts.length]), 0); if (len > most || !inBox(mid.toArray(), box)) return;
        const n = new Vector3(); pts.forEach((p, i) => { const r = pts[(i + 1) % pts.length]; n.add(new Vector3().crossVectors(p.clone().sub(mid), r.clone().sub(mid))); }); if (n.length() < 1e-9) n.set(0, 1, 0); n.normalize();
        const u = new Vector3(Math.abs(n.x) > 0.9 ? 0 : 1, Math.abs(n.x) > 0.9 ? 1 : 0, 0).cross(n).normalize(), w = new Vector3().crossVectors(n, u);
        const own = tone === undefined ? -1 : d.looks.map((x, i) => [far(hex(x.c), tone), i]).sort((a, b) => a[0] - b[0])[0][1];
        for (const f of ShapeUtils.triangulateShape(pts.map((p) => new Vector2(p.dot(u), p.dot(w))), [])) { const g = new Vector3().crossVectors(pts[f[1]].clone().sub(pts[f[0]]), pts[f[2]].clone().sub(pts[f[0]])); const c = f.map((i) => beside.get(loop[i])), l = own >= 0 ? own : c[1] === c[2] ? c[1] : c[0]; T.push(...(g.dot(n) < 0 ? [f[0], f[2], f[1]] : f).map((i) => corner(loop[i], l))); done++; }
      };
      for (;;) { if (seen.has(q)) { const i = seen.get(q); close(ring.slice(i)); for (const r of ring.splice(i)) seen.delete(r); } const out = next.get(q); if (!out?.length) break; seen.set(q, ring.length); ring.push(q); const [to, l] = out.pop(); beside.set(q, l); q = to; }
    }
    return Uint32Array.from(T);
  });
  if (!done) return 0; const pick = (a, n) => { const o = new a.constructor(from.length * n); from.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[v * n + k]; }); return o; };
  Object.assign(d, { shade: pick(d.shade, 1), thick: pick(d.thick, 1), skinIndex: pick(d.skinIndex, 4), skinWeight: pick(d.skinWeight, 4), place: Uint32Array.from(place), position: Float32Array.from(position), look: Uint16Array.from(look), lists, n: from.length });
  return done;
}

/** Zusammenhängende Teile einer Netzstufe mit höchstens `most` Dreiecken und der Mitte im Kasten: Liste ihrer Dreiecke */
function pieces(d, T, most, box) {
  const up = new Map(), root = (i) => { while (up.has(i)) i = up.get(i); return i; }, parts = new Map();
  for (let t = 0; t < T.length; t += 3) for (let k = 1; k < 3; k++) { const a = root(d.place[T[t]]), b = root(d.place[T[t + k]]); if (a !== b) up.set(a, b); }
  for (let t = 0; t < T.length; t += 3) { const r = root(d.place[T[t]]); if (!parts.has(r)) parts.set(r, []); parts.get(r).push(t); }
  return [...parts.values()].filter((tris) => tris.length <= most && inBox([0, 1, 2].map((k) => tris.reduce((s, t) => s + d.position[T[t] * 3 + k], 0) / tris.length), box));
}
/** Lose Splitter (`drop` = höchste Zahl der Dreiecke), deren Mitte im Kasten liegt, fallen in allen Netzstufen weg */
function drop(d, { drop: most, box }) {
  let done = 0;
  d.lists = d.lists.map((T) => { const gone = new Set(pieces(d, T, most, box).flat()); done += gone.size; return T.filter((_, i) => !gone.has(i - (i % 3))); });
  return done;
}

/** Überstand an einer Hülse um die Hochachse (Beinschutz, Ärmel): Orte im Kasten rücken bis auf den Halbmesser `shorten` heran */
function shorten(d, { shorten: r, box }) {
  let done = 0; const P = d.position;
  for (let v = 0; v < d.n; v++) { const i = v * 3, l = Math.hypot(P[i], P[i + 2]); if (l <= r + 0.001 || !inBox([P[i], P[i + 1], P[i + 2]], box)) continue; P[i] *= r / l; P[i + 2] *= r / l; done++; }
  return done;
}

/** Knubbel am Rücken: Orte im Kasten rücken in der Tiefe bis `flat` heran */
function flatten(d, { flat, box }) {
  let done = 0; const P = d.position; for (let v = 0; v < d.n; v++) { const i = v * 3; if (P[i + 2] < flat - 0.001 && inBox([P[i], P[i + 1], P[i + 2]], box)) { P[i + 2] = flat; done++; } }
  return done;
}
/**
 * Gesichtszüge als saubere Flächen: Jede Fläche aus `draw` ({ pts, tone, lift, glow, group }, Vieleck in x/y des Modells) legt sich von vorn auf das Netz der feinsten Stufe, `lift` Meter davor, und hängt am Knochen `bone`.
 * Sie kommt in alle Netzstufen; was schon gezeichnet ist, bleibt.
 */
function draw(d, { draw: shapes, bone = 'head' }) {
  const P = d.position, near = d.lists[0], own = d.bones.indexOf(bone); if (own < 0) throw new Error(`Knochen ${bone} fehlt`);
  const front = (x, y) => { // vorderster Punkt des Netzes
    let best = -Infinity;
    for (let t = 0; t < near.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => near[t + k] * 3), D = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (Math.abs(D) < 1e-12) continue;
      const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / D, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / D;
      if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) best = Math.max(best, u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]);
    }
    if (best === -Infinity) throw new Error(`Kein Netz hinter ${x} ${y}`); return best;
  };
  // Je Gruppe (Auge, Mund) eine glatte Grundfläche zweiter Ordnung (`plane`: eben), die alle Buckel des Netzes darunter knapp überragt: So schneiden sich die Lagen nicht
  const smooth = (points, plane) => {
    const [xs, ys] = [0, 1].map((k) => points.map((p) => p[k])), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, base = (x, y) => { const u = (x - cx) / rx, v = (y - cy) / ry; return plane ? [1, u, v] : [1, u, v, u * u, u * v, v * v]; }, m = plane ? 3 : 6;
    const grid = []; for (let i = 0; i <= 60; i++) for (let j = 0; j <= 30; j++) { const x = x0 + ((x1 - x0) * i) / 60, y = y0 + ((y1 - y0) * j) / 30; grid.push([base(x, y), front(x, y)]); }
    const A = Array.from({ length: m }, (_, r) => Array.from({ length: m + 1 }, (_, c) => grid.reduce((n, [b, z]) => n + b[r] * (c < m ? b[c] : z), 0)));
    for (let i = 0; i < m; i++) { let top = i; for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[top][i])) top = r; [A[i], A[top]] = [A[top], A[i]]; for (let r = 0; r < m; r++) { if (r === i) continue; const f = A[r][i] / A[i][i]; for (let c = i; c <= m; c++) A[r][c] -= f * A[i][c]; } }
    const k = A.map((row, i) => row[m] / row[i]), at = (x, y) => base(x, y).reduce((n, b, i) => n + b * k[i], 0), up = Math.max(0, ...grid.map(([b, z]) => z - b.reduce((n, q, i) => n + q * k[i], 0))); return (x, y) => at(x, y) + up + 0.0004;
  };
  const tones = new Set(d.looks.map((l) => hex(l.c))); shapes = shapes.filter((s) => !tones.has(s.tone)); if (!shapes.length) return 0;
  const place = Array.from(d.place), position = Array.from(d.position), look = Array.from(d.look), looks = d.looks.map((l) => ({ ...l })), lists = d.lists.map((l) => Array.from(l)), added = []; let next = place.reduce((m, q) => Math.max(m, q), 0) + 1;
  const linear = (tone) => [0, 2, 4].map((i) => parseInt(tone.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)), grounds = new Map([...new Set(shapes.map((s) => s.group))].map((g) => [g, smooth(shapes.filter((s) => s.group === g).flatMap((s) => s.pts), shapes.some((s) => s.group === g && s.plane))])), planned = shapes.map(({ pts, lift, group }) => {
    const flat = pts.map(([x, y]) => new Vector2(x, y)); if (ShapeUtils.area(flat) < 0) flat.reverse();
    let faces = ShapeUtils.triangulateShape(flat, []); const nodes = flat.map((p) => [p.x, p.y]), mid = new Map(), half = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let i = mid.get(k); if (i === undefined) { mid.set(k, (i = nodes.length)); nodes.push([(nodes[a][0] + nodes[b][0]) / 2, (nodes[a][1] + nodes[b][1]) / 2]); } return i; };
    const long = Math.max(...faces.flatMap((f) => f.map((a, k) => Math.hypot(nodes[a][0] - nodes[f[(k + 1) % 3]][0], nodes[a][1] - nodes[f[(k + 1) % 3]][1])))); // breite Flächen folgen der Rundung
    if (long > 0.012) faces = faces.flatMap(([a, b, c]) => { const x = half(a, b), y = half(b, c), z = half(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
    return { faces, nodes: nodes.map(([x, y]) => [x, y, grounds.get(group)(x, y) + lift]) };
  });
  shapes.forEach(({ tone, glow }, i) => {
    const { chart, angle } = d.looks[d.look[near[0]]], id = looks.push({ c: linear(tone), noise: 0, chart, angle, ...(glow ? { glow } : {}) }) - 1, first = place.length;
    for (const p of planned[i].nodes) { place.push(next++); position.push(...p); look.push(id); added.push(0); }
    for (const l of lists) for (const f of planned[i].faces) l.push(...f.map((k) => first + k));
  });
  const grow = (a, n, fill) => { const o = new a.constructor((d.n + added.length) * n); o.set(a); for (let i = d.n; i < d.n + added.length; i++) fill(o, i * n); return o; };
  Object.assign(d, { shade: grow(d.shade, 1, (o, i) => { o[i] = Math.round(255 / 1.4); }), thick: grow(d.thick, 1, (o, i) => { o[i] = 255; }) /* so dick wie der Kopf: dünne Stellen trägt die Spielansicht dicker auf */, skinIndex: grow(d.skinIndex, 4, (o, i) => { o[i] = own; }), skinWeight: grow(d.skinWeight, 4, (o, i) => { o[i] = 1; }), place: Uint32Array.from(place), position: Float32Array.from(position), look: Uint16Array.from(look), looks, lists: lists.map((l) => Uint32Array.from(l)), n: d.n + added.length });
  return added.length;
}

await withTools(async (load) => {
  const { decodeModel, THICK_STEP } = await load('/../../src/render/imported/format.ts'), { encodeModel } = await load('schreiben.ts');
  const read = (path) => decodeModel(new Uint8Array(readFileSync(path)).slice().buffer);
  if (list) {
    for (const name of names) { console.log(`# ${name}`); const d = read(`src/render/imported/data/${name}.bin`); for (const g of islands(d).filter((x) => x.area > 0.0002).sort((a, b) => b.area - a.area).slice(0, 70)) console.log(`${g.tone} in ${[...g.round].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => c).join('/')} ${(g.area * 1e4).toFixed(0)} cm² bei ${g.at.map((x) => x.toFixed(2)).join(' ')} ${d.bones[d.skinIndex[d.lists[0][g.tris[0] * 3] * 4]]}`); }
    return;
  }
  for (const name of names.length ? names : Object.keys(FIXES)) for (const dir of ['data', 'close']) {
    const path = `src/render/imported/${dir}/${name}.bin`; if (!existsSync(path)) continue; const d = read(path), notes = []; let sum = 0;
    for (const f of FIXES[name] ?? []) { const n = f.flat ? flatten(d, f) : f.draw ? draw(d, f) : f.shorten ? shorten(d, f) : f.drop ? drop(d, f) : f.fill ? fill(d, f) : f.to && typeof f.to === 'object' ? rebind(d, f) : recolour(d, f); sum += n; notes.push(n); }
    if (!sum) { console.log(`${dir}/${name}: nichts zu tun`); continue; }
    const { n, places, origin, step, place, position, normal, look, shade, thick, hatch, skinIndex, skinWeight, lists, ...head } = d;
    const file = encodeModel({ head, ...(FIXES[name].some((f) => f.draw) ? { step: 0.0003 } : {}), place, position: Float64Array.from(position), look, shade: Float64Array.from(shade, (x) => (x / 255) * 1.4), thick: Float64Array.from(thick, (x) => x * THICK_STEP), skinIndex, skinWeight, near: lists[0], mid: lists[1], far: lists[2] });
    if (dir === 'data' && file.length > 150_000) throw new Error(`${name}: ${file.length} Bytes, mehr als 150 kB`);
    writeFileSync(path, file); console.log(`${dir}/${name}: ${notes.join(', ')} geändert, ${(file.length / 1000).toFixed(1)} kB`);
  }
});
process.exit(0);
