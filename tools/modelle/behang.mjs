/**
 * Hängt Stoff und Haar fertiger Figurendateien nachträglich an die Ketten des Bauplans (`hang` in nachbesserungen.mjs) und rückt die Ketten dafür an das Netz.
 * Beim Umwandeln ging diese Bindung oft verloren: Der Rock hing an den Beinen, Umhang und Haar starr an Brust und Kopf.
 * Das Netz bleibt in Ruhe, wie es ist. Neu sind nur Anteile, Drehpunkte (`fit`) und der Merker `hung` im Kopf der Datei, denn ein zweiter Lauf zöge den Übergang weiter in den Körper.
 *
 *   hang     Ketten nebeneinander, `robe*` meint alle mit diesem Anfang. Eine einzelne Kette trägt Zopf, Bart, Schweif oder Schurz
 *   box      Kasten; tones: nur diese Farben; not: diese nicht; on: nur, was vor allem an diesen Knochen hängt; off: das nicht (Standard: Arme und Füße)
 *   top, low Höhe der Aufhängung und des Saums (Standard: höchster und tiefster Punkt der Auswahl, Bahnen enden über dem Boden)
 *   hold     Übergang aus den alten Anteilen unter der Aufhängung (m); blend: Runden, in denen der Rand der Auswahl ausläuft
 *   axis     Mitte [x, z], um die Bahnen nebeneinander liegen (Standard: Elternknochen); az: eigene Winkel der Ketten (Grad, 0 = vorn, 90 = links)
 *   shoes    Farben, die nur an den Füßen nicht dazugehören (Schuhe unter einem langen Saum); spare: Kästen, die frei bleiben
 *   shell    Bahnen: Was näher an der Mitte liegt als dieser Anteil des Stoffs dort, ist Bein oder Hose und bleibt (Standard 0,6)
 *   path     Verlauf einer einzelnen Kette [[x, y, z], …] statt der Mitte ihrer Scheiben; along: Achse, der sie folgt ('y' oder 'z')
 *   share    höchster Anteil der Ketten: Was fast fest sitzt (kurzer Bart), schwingt damit nur wenig
 */
const ARMS = ['armL', 'foreL', 'handL', 'armR', 'foreR', 'handR'], FEET = ['footL', 'toeL', 'footR', 'toeR'];
/** Tiefer endet keine Bahn (m): Unter dem Boden müsste sich ihr letztes Glied immer umlegen */ const FLOOR = 0.06;
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const angleBetween = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const round = (x) => Math.round(x * 1e5) / 1e5;
/** Wert an der Stelle `share` (0..1) der sortierten Liste */
const quantile = (list, share) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))];

/** Orte des Netzes, verschweißt: Teile, die sich an derselben Stelle treffen, gelten als ein Knoten */
function weld(d) {
  const node = new Int32Array(d.n), known = new Map(), first = [];
  for (let v = 0; v < d.n; v++) {
    const key = [0, 1, 2].map((k) => Math.round(d.position[v * 3 + k] / 0.0009)).join();
    if (!known.has(key)) { known.set(key, first.length); first.push(v); }
    node[v] = known.get(key);
  }
  const near = first.map(() => new Set());
  for (const T of d.lists) for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = node[T[t + k]], b = node[T[t + ((k + 1) % 3)]]; if (a !== b) { near[a].add(b); near[b].add(a); } }
  return { node, first, near };
}

/** Auswahl: welche Punkte zu Stoff oder Haar gehören */
function chosen(d, f, tools) {
  const off = f.off ?? (f.on ? [] : f.shoes ? ARMS : [...ARMS, ...FEET]), near = (tone, list) => list.some((c) => tools.far(tone, c) < 14), tones = d.looks.map((l) => tools.hex(l.c));
  return Uint8Array.from({ length: d.n }, (_, v) => {
    const at = [0, 1, 2].map((k) => d.position[v * 3 + k]), tone = tones[d.look[v]];
    return +(tools.inBox(at, f.box) && (!f.tones || near(tone, f.tones)) && !(f.not && near(tone, f.not)) && (!f.on || tools.holds(d, v, f.on)) && !(off.length && tools.holds(d, v, off)) && !(f.shoes && near(tone, f.shoes) && tools.holds(d, v, FEET)) && !f.spare?.some((b) => tools.inBox(at, b)));
  });
}

/** Gelenke jeder Bahn auf der Außenseite des Stoffs: je Winkel und Höhe der Abstand von der Mitte */
function sheetJoints(spots, chains, f, angles, top, low, axis) {
  const gap = angles.length > 1 ? Math.min(0.6, Math.max(0.2, ...angles.map((a, i) => (i ? Math.abs(angleBetween(a, angles[i - 1])) * 0.6 : 0)))) : 0.5;
  return chains.map((c, i) => {
    const step = (top - low) / c.count, reach = Array.from({ length: c.count + 1 }, (_, j) => {
      const y = top - step * j, l = spots.filter((s) => Math.abs(s.y - y) < step * 0.4 && Math.abs(angleBetween(s.a, angles[i])) < gap).map((s) => s.r);
      return l.length > 2 ? quantile(l, 0.8) : null;
    });
    if (reach.every((r) => r === null)) return null;
    for (let j = 1; j < reach.length; j++) reach[j] ??= reach[j - 1]; // Bahn endet höher: gerade weiter
    for (let j = reach.length - 2; j >= 0; j--) reach[j] ??= reach[j + 1];
    return reach.map((r, j) => [axis[0] + Math.sin(angles[i]) * r, top - step * j, axis[1] + Math.cos(angles[i]) * r]);
  });
}
/** Gelenke einer einzelnen Kette: Mitte der Scheiben von der Aufhängung bis zur Spitze */
function strandJoints(points, count, along, top, low) {
  const k = along === 'z' ? 2 : along === 'x' ? 0 : 1, step = (top - low) / count, all = Array.from({ length: count + 1 }, (_, j) => {
    const at = top - step * j, l = points.filter((p) => Math.abs(p[k] - at) < Math.abs(step) * 0.35); if (!l.length) return null;
    const mid = [0, 1, 2].map((i) => l.reduce((s, p) => s + p[i], 0) / l.length); mid[k] = at; return mid;
  });
  for (let j = 1; j < all.length; j++) all[j] ??= all[j - 1].map((x, i) => (i === k ? top - step * j : x));
  return all;
}
/** Stelle auf einer Kette in Gliedern (0 = Aufhängung) */
function placeOn(joints, p) {
  let best = 0, far = Infinity;
  for (let j = 0; j + 1 < joints.length; j++) {
    const a = joints[j], b = joints[j + 1], way = [0, 1, 2].map((k) => b[k] - a[k]), len = way.reduce((s, x) => s + x * x, 0) || 1, raw = way.reduce((s, x, k) => s + x * (p[k] - a[k]), 0) / len, t = Math.min(1, Math.max(0, raw));
    const off = Math.hypot(...way.map((x, k) => p[k] - a[k] - x * t)); if (off < far - 1e-9) { far = off; best = j + (j === 0 && raw < 0 ? raw : t); }
  }
  return best;
}

/** `rig`: Skelett des Bauplans; `known`: Gelenke aus der Spieldatei, die Nahdatei bekommt dieselben */
export function hang(d, f, rig, known, tools) {
  const id = f.hang.join(); if (d.hung?.includes(id)) return 0;
  const chains = rig.chains.filter((c) => f.hang.some((h) => (h.endsWith('*') ? c.name.startsWith(h.slice(0, -1)) : c.name === h))); if (!chains.length) throw new Error(`Keine Kette heißt ${id}`);
  const own = chosen(d, f, tools), P = (v) => [d.position[v * 3], d.position[v * 3 + 1], d.position[v * 3 + 2]], mine = []; for (let v = 0; v < d.n; v++) if (own[v]) mine.push(P(v)); if (mine.length < 8) throw new Error(`${id}: Auswahl trifft nichts (${mine.length} Punkte)`);
  const parent = rig.names[chains[0].parent], fitAt = (b) => { const i = d.fit?.bones.indexOf(b) ?? -1; return i >= 0 ? d.fit.pos.slice(i * 3, i * 3 + 3) : [...rig.at(b)]; }, home = fitAt(parent), boneAt = d.bones.indexOf(parent), rest = boneAt >= 0 ? d.rest.slice(boneAt * 3, boneAt * 3 + 3) : home, shift = home.map((x, k) => x - rest[k]);
  const along = f.along ?? 'y', axisAt = along === 'z' ? 2 : along === 'x' ? 0 : 1, sheet = chains.length > 1, back = f.flip ? -1 : 1, heights = mine.map((p) => p[axisAt] * back), top = f.top ?? quantile(heights, 1) * back, low = f.low ?? (sheet ? Math.max(FLOOR, quantile(heights, 0.005)) : quantile(heights, 0.005) * back), axis = f.axis ?? [rest[0], rest[2]];
  const angleOf = (p) => Math.atan2(p[0] - axis[0], p[2] - axis[1]);
  let plan = known.get(id);
  if (!plan) {
    if (sheet) {
      const angles = chains.map((c, i) => (f.az ? (f.az[i] * Math.PI) / 180 : c.radial ? Math.atan2(c.radial[0], c.radial[2]) : angleOf(c.tip))), spots = mine.map((p) => ({ y: p[1], a: angleOf(p), r: Math.hypot(p[0] - axis[0], p[2] - axis[1]) }));
      plan = { angles, joints: sheetJoints(spots, chains, f, angles, top, low, axis) };
    } else plan = { angles: null, joints: [f.path ?? strandJoints(mine, chains[0].count, along, top, low)] };
    known.set(id, plan);
  }
  const live = chains.map((_, i) => i).filter((i) => plan.joints[i]); if (!live.length) throw new Error(`${id}: keine Bahn getroffen`);
  // Skelett: Gelenke und Spitzen an das Netz rücken, im Maß der Datei und im Maß der Figur
  d.fit ??= { bones: [], pos: [] }; d.fit.tips ??= {}; const slot = chains.map(() => []);
  for (const i of live) {
    const c = chains[i], joints = plan.joints[i];
    for (let j = 0; j < c.count; j++) {
      const name = c.name + j, at = joints[j]; let b = d.bones.indexOf(name); if (b < 0) { b = d.bones.push(name) - 1; d.rest.push(0, 0, 0); } at.forEach((x, k) => { d.rest[b * 3 + k] = round(x); }); slot[i].push(b);
      let q = d.fit.bones.indexOf(name); if (q < 0) { q = d.fit.bones.push(name) - 1; d.fit.pos.push(0, 0, 0); } at.forEach((x, k) => { d.fit.pos[q * 3 + k] = round(x + shift[k]); });
    }
    d.fit.tips[c.name] = joints[c.count].map((x, k) => round(x + shift[k]));
  }
  // Beine und Hose unter dem Stoff: deutlich näher an der Mitte als die Gelenke der Bahnen dort
  if (sheet) for (let v = 0; v < d.n; v++) {
    if (!own[v]) continue; const p = P(v); let sum = 0, all = 0;
    for (const i of live) { const w = Math.max(0, 1 - Math.abs(angleBetween(plan.angles[i], angleOf(p))) / 1.2), l = plan.joints[i], s = Math.min(l.length - 1.001, Math.max(0, ((l[0][1] - p[1]) / (l[0][1] - l.at(-1)[1])) * (l.length - 1))), j = Math.floor(s), reach = (q) => Math.hypot(q[0] - axis[0], q[2] - axis[1]); sum += w * mix(reach(l[j]), reach(l[j + 1]), s - j); all += w; }
    if (all && Math.hypot(p[0] - axis[0], p[2] - axis[1]) < (f.shell ?? 0.6) * (sum / all)) own[v] = 0;
  }
  // Rand der Auswahl läuft über die Nachbarn aus
  const { node, first, near } = weld(d); let mask = Float32Array.from(first, () => 0); for (let v = 0; v < d.n; v++) if (own[v]) mask[node[v]] = 1;
  for (let r = 0; r < (f.blend ?? 1); r++) mask = mask.map((m, i) => { let sum = m * 2, n = 2; for (const o of near[i]) { sum += mask[o]; n++; } return sum / n; });
  const order = [...live].sort((a, b) => (plan.angles ? plan.angles[a] - plan.angles[b] : 0)), wide = sheet && order.length > 2 && order.every((i, k) => Math.abs(angleBetween(plan.angles[i], plan.angles[order[(k + 1) % order.length]])) < 1.4), hold = f.hold ?? 0.12, most = f.share ?? 1;
  const beside = (p) => {
    if (!sheet || order.length === 1) return [[order[0], 1]];
    const a = angleOf(p); let left = -1, right = -1, dl = Infinity, dr = Infinity;
    for (const i of order) { const x = angleBetween(plan.angles[i], a); if (x <= 0 && -x < dl) { dl = -x; left = i; } if (x > 0 && x < dr) { dr = x; right = i; } }
    if (left < 0) return [[right, 1]]; if (right < 0) return [[left, 1]];
    if (!wide && dl + dr > 1.75) return [[dl < dr ? left : right, 1]]; // Schlitz im Mantel: keine Bahn quer darüber
    return [[left, dr / (dl + dr)], [right, dl / (dl + dr)]];
  };
  let done = 0; const wOut = d.skinWeight, iOut = d.skinIndex, shares = first.map((v, q) => {
    if (mask[q] < 0.01) return null; const p = P(v), sum = new Map(); let used = 0;
    for (const [i, part] of beside(p)) {
      const c = chains[i], joints = plan.joints[i], length = joints.slice(1).reduce((s, x, j) => s + Math.hypot(...x.map((y, k) => y - joints[j][k])), 0);
      const s = sheet ? ((joints[0][1] - p[1]) / (joints[0][1] - joints[c.count][1])) * c.count : placeOn(joints, p), m = mask[q] * most * smooth((s * length) / c.count / hold); if (m <= 0) continue;
      const r = Math.min(c.count - 1, Math.max(0, s - 0.5)), a = Math.floor(r), b = Math.min(c.count - 1, a + 1), t = r - a; used += part * m;
      for (const [j, w] of [[a, 1 - t], [b, t]]) if (w > 0) sum.set(slot[i][j], (sum.get(slot[i][j]) ?? 0) + part * m * w);
    }
    return used > 0.004 ? { sum, used } : null;
  });
  for (let v = 0; v < d.n; v++) {
    const s = shares[node[v]]; if (!s) continue; const all = new Map(s.sum); for (let k = 0; k < 4; k++) { const w = wOut[v * 4 + k] * (1 - s.used); if (w > 0) all.set(iOut[v * 4 + k], (all.get(iOut[v * 4 + k]) ?? 0) + w); }
    const best = [...all].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4).filter(([, w]) => w > 0.01), total = best.reduce((n, [, w]) => n + w, 0); done++;
    for (let k = 0; k < 4; k++) { iOut[v * 4 + k] = best[k]?.[0] ?? 0; wOut[v * 4 + k] = best[k] ? best[k][1] / total : 0; }
  }
  (d.hung ??= []).push(id); return done;
}

/** Bein unter dem Stoff: Was in Ruhe dicht unter diesen Bahnen liegt, nimmt deren Farbe an. Drückt sich ein Knie im Ausfallschritt durch, sieht man Stoff statt eines dunklen Flecks.
 *   under    Ketten wie bei `hang`; gap: so weit darunter (m); box: nur in diesem Kasten; on: Knochen, deren Flächen gemeint sind */
export function lining(d, f, tools) {
  const on = f.on ?? ['legL', 'legR', 'shinL', 'shinR'], gap = f.gap ?? 0.2, P = d.position, cloth = new Set(d.bones.flatMap((b, i) => (f.under.some((h) => (h.endsWith('*') ? b.startsWith(h.slice(0, -1)) : b.replace(/\d+$/, '') === h)) ? [i] : [])));
  if (!cloth.size) throw new Error(`Keine Kette heißt ${f.under.join()}`);
  const worn = (v) => { let sum = 0; for (let k = 0; k < 4; k++) if (cloth.has(d.skinIndex[v * 4 + k])) sum += d.skinWeight[v * 4 + k]; return sum; }, at = (v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], sub = (a, b) => a.map((x, k) => x - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lists = d.lists.map((l) => Uint32Array.from(l)), copy = new Map(), from = Array.from({ length: d.n }, (_, i) => i), look = Array.from(d.look); let done = 0;
  for (const T of lists) {
    const faces = Array.from({ length: T.length / 3 }, (_, t) => [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]), sheet = faces.filter((v) => v.every((q) => worn(q) > 0.3)).map((v) => ({ look: d.look[v[0]], a: at(v[0]), e: sub(at(v[1]), at(v[0])), g: sub(at(v[2]), at(v[0])) })).map((s) => ({ ...s, n: cross(s.e, s.g) }));
    /** Farbe des nächsten Stoffs in Richtung `dir` */
    const over = (p, dir) => {
      let best = gap, hit = -1;
      for (const s of sheet) {
        if (dot(s.n, dir) <= 0) continue; // Futter
        const h = cross(dir, s.g), det = dot(s.e, h); if (Math.abs(det) < 1e-10) continue;
        const w = sub(p, s.a), u = dot(w, h) / det; if (u < 0 || u > 1) continue; const q = cross(w, s.e), v = dot(dir, q) / det; if (v < 0 || u + v > 1) continue;
        const t = dot(s.g, q) / det; if (t > 0 && t < best) { best = t; hit = s.look; }
      }
      return hit;
    };
    faces.forEach((v, t) => {
      if (!v.every((q) => worn(q) < 0.3) || !tools.holds(d, v[0], on)) return; const [a, b, c] = v.map(at), mid = a.map((x, k) => (x + b[k] + c[k]) / 3); if (!tools.inBox(mid, f.box)) return;
      const n = cross(sub(b, a), sub(c, a)), flat = Math.hypot(n[0], n[2]); if (flat < 0.3 * Math.hypot(...n)) return; const tone = over(mid, [n[0] / flat, 0, n[2] / flat]); if (tone < 0 || tone === d.look[v[0]]) return; done++;
      v.forEach((q, k) => { const key = `${q},${tone}`; let i = copy.get(key); if (i === undefined) { copy.set(key, (i = from.push(q) - 1)); look.push(tone); } T[t * 3 + k] = i; });
    });
  }
  if (!done) return 0; const pick = (a, n) => { const o = new a.constructor(from.length * n); from.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[v * n + k]; }); return o; };
  Object.assign(d, { shade: pick(d.shade, 1), thick: pick(d.thick, 1), normal: pick(d.normal, 3), skinIndex: pick(d.skinIndex, 4), skinWeight: pick(d.skinWeight, 4), place: pick(d.place, 1), position: pick(d.position, 3), look: Uint16Array.from(look), lists, n: from.length });
  return done;
}

/** Doppelter Stoff: Futter dicht hinter der Außenlage fällt weg, `rueckseiten` legt die Innenseite danach genau auf die Außenlage. Sonst steht es in den gröberen Netzstufen vor ihr, sobald der Stoff schwingt.
 *   shed     Ketten wie bei `hang`; gap: so weit liegen die Lagen höchstens auseinander (m); box: nur in diesem Kasten */
export function shedLining(d, f, tools) {
  const gap = f.gap ?? 0.16, P = d.position, cloth = new Set(d.bones.flatMap((b, i) => (f.shed.some((h) => (h.endsWith('*') ? b.startsWith(h.slice(0, -1)) : b.replace(/\d+$/, '') === h)) ? [i] : [])));
  if (!cloth.size) throw new Error(`Keine Kette heißt ${f.shed.join()}`);
  const hips = d.bones.indexOf('hips'), axis = f.axis ?? (hips < 0 ? [0, 0] : [d.rest[hips * 3], d.rest[hips * 3 + 2]]), inward = (q) => q.n[0] * (q.mid[0] - axis[0]) + q.n[2] * (q.mid[2] - axis[1]) < 0; // nur, was zur Mitte zeigt, ist Futter
  const worn = (v) => { let sum = 0; for (let k = 0; k < 4; k++) if (cloth.has(d.skinIndex[v * 4 + k])) sum += d.skinWeight[v * 4 + k]; return sum; }, sub = (a, b) => a.map((x, k) => x - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let done = 0;
  d.lists = d.lists.map((T) => {
    const faces = Array.from({ length: T.length / 3 }, (_, t) => { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], [a, b, c] = v.map((q) => [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]]), e = sub(b, a), g = sub(c, a), n = cross(e, g), l = Math.hypot(...n) || 1; return { v, a, e, g, n: n.map((x) => x / l), mid: a.map((x, k) => (x + b[k] + c[k]) / 3), hung: v.reduce((s, q) => s + worn(q), 0) / 3 }; }), sheet = faces.filter((q) => q.hung > 0.2);
    const covered = (q) => {
      const dir = q.n.map((x) => -x);
      return sheet.some((s) => {
        if (s === q || dot(s.n, dir) < 0.2) return false; const h = cross(dir, s.g), det = dot(s.e, h); if (Math.abs(det) < 1e-12) return false;
        const w = sub(q.mid, s.a), u = dot(w, h) / det; if (u < 0 || u > 1) return false; const x = cross(w, s.e), v = dot(dir, x) / det; if (v < 0 || u + v > 1) return false; const t = dot(s.g, x) / det; return t > -0.02 && t < gap;
      });
    };
    return Uint32Array.from(faces.flatMap((q) => { if (q.hung > 0.3 && inward(q) && tools.inBox(q.mid, f.box) && Math.abs(q.n[1]) < 0.8 && covered(q)) { done++; return []; } return q.v; }));
  });
  return done;
}
