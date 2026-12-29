/**
 * Hängt Stoff, Haar und Bärte fertiger Dateien an die Ketten des Bauplans, wo die Bindung beim Umwandeln entfiel (Werkzeug `hang` in nachbessern.mjs).
 * Die Ketten legen sich auf das Netz, nicht umgekehrt: Ihre Gelenke rücken auf die Fläche des Stoffs (`fit` der Datei), das Netz bleibt in Ruhe, wie es ist.
 *   { hang: 'rock*', tone: ['c9a862'], top: 0.9 }
 * `hang`: Ketten, `cape*` meint alle mit diesem Anfang. `tone`, `but`, `box`, `on`, `off`: welche Punkte (Farben, Farben außer diesen, Kasten, Knochen, an denen sie bisher vor allem hängen dürfen oder nicht dürfen).
 * `top`: Höhe (m), in der die Ketten beginnen, sonst knapp über dem Hüftgelenk; `low`: Höhe der Spitzen, sonst der tiefste Punkt des Stoffs, aber nie unter `floor`. `soft`: So weit unter `top` hängt der Stoff ganz an der Kette.
 * `most`: höchster Anteil der Ketten (sonst 0,7); der Rest bleibt an den bisherigen Knochen, etwa bei Röcken, die eng an den Beinen liegen.
 * Halbmesser der Beine darunter (`fit.legs`) misst das Werkzeug selbst, `legs` setzt sie von Hand.
 * `path`: Gelenke von Hand, je Kette eine Liste von Punkten (Haar, Bart, Schweif, deren Lauf nicht senkrecht ist). `axis` [x, z]: Mitte des Rocks.
 */
const linearToHex = (c) => c.map((x) => Math.round(Math.min(1, Math.max(0, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)) * 255));
const rgb = (tone) => [0, 2, 4].map((i) => parseInt(tone.slice(i, i + 2), 16));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rise = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); }, round5 = (x) => Math.round(x * 1e5) / 1e5;
export const matching = (list) => { const all = [list].flat(); return (name) => all.some((p) => (p.endsWith('*') ? name.startsWith(p.slice(0, -1)) : p === name)); };
/** Hände, Unterarme und Füße gehören nie zum Stoff, auch wenn sie seine Farbe tragen */
const LIMBS = ['hand*', 'fore*', 'foot*', 'toe*'];

/** Punkte (Orte), die zum Stoff gehören */
export function clothOf(d, { tone, but, box, on, off = LIMBS }) {
  const among = (list) => { const tones = [list].flat().map(rgb); return (c) => tones.some((t) => Math.hypot(...c.map((x, k) => x - t[k])) < 14); }, yes = tone && among(tone), no = but && among(but), own = d.looks.map((l) => { const c = linearToHex(l.c); return (!yes || yes(c)) && !(no && no(c)); }), may = on && matching(on), not = matching(off), boxes = box && (Array.isArray(box[0][0]) ? box : [box]), spots = new Set();
  for (let v = 0; v < d.n; v++) {
    if (!own[d.look[v]]) continue; const p = [0, 1, 2].map((k) => d.position[v * 3 + k]); if (boxes && !boxes.some((b) => b.every(([lo, hi], k) => p[k] >= lo && p[k] <= hi))) continue;
    let top = 0; for (let k = 1; k < 4; k++) if (d.skinWeight[v * 4 + k] > d.skinWeight[v * 4 + top]) top = k; const bone = d.bones[d.skinIndex[v * 4 + top]]; if (not(bone) || (may && !may(bone))) continue; spots.add(d.place[v]);
  }
  return spots;
}

export function hang(d, wish, rig) {
  const f = { ...wish, top: wish.top ?? rig.at('legL')[1] + 0.02 };
  const mark = `hang ${[f.hang].flat().join()} ${JSON.stringify(f.box ?? f.tone ?? '')}`; if (d.eased?.includes(mark)) return 0;
  const chains = rig.chains.filter((c) => matching(f.hang)(c.name)); if (!chains.length) throw new Error(`Keine Kette ${f.hang}`);
  const spots = clothOf(d, f), P = d.position, at = new Map(); for (let v = 0; v < d.n; v++) if (spots.has(d.place[v])) at.set(d.place[v], [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
  for (const [q, p] of at) if (p[1] > f.top) at.delete(q); const points = [...at.values()]; if (points.length < 6) throw new Error(`${f.hang}: zu wenig Stoff (${points.length} Orte)`);
  const low = Math.max(f.low ?? Math.min(...points.map((p) => p[1])), f.floor ?? 0.05), soft = f.soft ?? (f.top - low) * 0.3, most = +(process.env.MOST ?? f.most ?? 0.7);
  const tris = []; { const T = d.lists[0]; for (let t = 0; t < T.length; t += 3) { const q = [0, 1, 2].map((k) => d.place[T[t + k]]); if (q.filter((x) => spots.has(x)).length > 1) tris.push([0, 1, 2].map((k) => [0, 1, 2].map((a) => P[T[t + k] * 3 + a]))); } }
  /** Schnitt des Stoffs in der Höhe y: Strecken in x/z */
  const slice = (y) => tris.flatMap((tri) => { const hit = []; for (let k = 0; k < 3; k++) { const a = tri[k], b = tri[(k + 1) % 3]; if (a[1] > y !== b[1] > y) { const s = (y - a[1]) / (b[1] - a[1]); hit.push([a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s]); } } return hit.length === 2 ? [hit] : []; });
  const radials = chains.map((c) => c.radial ?? [0, 0, 0]), azimuth = radials.map((r) => Math.atan2(r[0], r[2])), one = chains.length === 1, same = radials.every((r) => Math.hypot(r[0] - radials[0][0], r[2] - radials[0][2]) < 0.05), level = f.path ? 'path' : one ? 'rope' : same ? 'flat' : 'round';
  const mid = points.filter((p) => p[1] < f.top - (f.top - low) * 0.3), span = (k) => { const l = mid.map((p) => p[k]); return (Math.min(...l) + Math.max(...l)) / 2; }, axis = f.axis ?? (level === 'round' ? [span(0), chains.length > 3 && !f.half ? span(2) : 0] : [0, 0]);
  /** Fläche des Stoffs in der Höhe y für Kette i, oder null */
  const surface = (i, y, aim = azimuth[i]) => {
    const cut = slice(y); if (!cut.length) return null;
    if (level === 'rope') { let sum = 0, x = 0, z = 0; for (const [a, b] of cut) { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); sum += l; x += ((a[0] + b[0]) / 2) * l; z += ((a[1] + b[1]) / 2) * l; } return sum ? [x / sum, y, z / sum] : null; }
    const flat = level === 'flat', xs = cut.flat().map((q) => q[0]), lo = Math.min(...xs), hi = Math.max(...xs), first = rig.pos[chains[0].first * 3], last = rig.pos[chains.at(-1).first * 3], u = flat ? (rig.pos[chains[i].first * 3] - first) / (last - first || 1) : 0, sign = Math.sign(last - first) || 1;
    const o = flat ? [(lo + hi) / 2 + (hi - lo) * 0.42 * (u * 2 - 1) * sign, 0] : axis, dir = flat ? [0, Math.sign(radials[i][2]) || -1] : [Math.sin(aim), Math.cos(aim)]; let far = -Infinity;
    for (const [a, b] of cut) { const ex = b[0] - a[0], ez = b[1] - a[1], det = dir[0] * ez - dir[1] * ex; if (Math.abs(det) < 1e-12) continue; const qx = a[0] - o[0], qz = a[1] - o[1], t = (qx * ez - qz * ex) / det, s = (qx * dir[1] - qz * dir[0]) / det; if (s >= -1e-6 && s <= 1 + 1e-6 && (flat || t > 0)) far = Math.max(far, t); }
    return far > -Infinity ? [o[0] + dir[0] * far, y, o[1] + dir[1] * far] : null;
  };
  const lines = chains.map((c, i) => {
    if (f.path) return f.path[i]; const n = c.count;
    // Reicht eine Schürze nicht so weit herum wie im Bauplan, rückt die äußere Kette an ihren Rand
    if (level === 'round') { const half = f.top + (low - f.top) * 0.35, spot = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0].map((k) => azimuth[i] * k).find((a) => surface(i, half + 1e-4, a)); if (spot !== undefined) azimuth[i] = spot; } let bottom = low; if (level !== 'rope') { const step = (f.top - low) / 40; while (bottom < f.top - step * 8 && !surface(i, bottom + 1e-4)) bottom += step; }
    const line = []; for (let k = 0; k <= n; k++) { const y = f.top + (bottom - f.top) * (k / n); let q = null; for (let j = 0; j < 16 && !q; j++) q = surface(i, y + (j & 1 ? -1 : 1) * (Math.ceil(j / 2) * 0.008 + 1e-4)); line.push(q ? [q[0], y, q[2]] : null); }
    const known = line.find(Boolean); if (!known) throw new Error(`${c.name}: kein Stoff in dieser Richtung`); let was = known; return line.map((q, k) => (was = q ?? [was[0], f.top + (bottom - f.top) * (k / n), was[2]]));
  });
  // Gelenke in die Datei: Körpermaße (`fit`) und Ruhelage der Knochen, an denen das Netz jetzt hängt
  const fit = (d.fit ??= { bones: [], pos: [] }), ids = chains.map((c, i) => Array.from({ length: c.count }, (_, k) => {
    const name = c.name + k, p = lines[i][k].map(round5); let j = fit.bones.indexOf(name); if (j < 0) j = fit.bones.push(name) - 1; let b = d.bones.indexOf(name); if (b < 0) b = d.bones.push(name) - 1; p.forEach((x, a) => { fit.pos[j * 3 + a] = x; d.rest[b * 3 + a] = x; }); return b;
  }));
  fit.tips = { ...fit.tips }; chains.forEach((c, i) => { fit.tips[c.name] = lines[i][c.count].map(round5); });
  if (f.legs) fit.legs = f.legs; else if (chains.some((c) => rig.names[c.parent] === 'hips')) {
    // Beine unter dem Stoff: gemessen an dem, was von ihnen zu sehen ist
    const girth = (parts, least, usual) => { const far = []; for (let v = 0; v < d.n; v++) { if (spots.has(d.place[v])) continue; let k = 0; for (let j = 1; j < 4; j++) if (d.skinWeight[v * 4 + j] > d.skinWeight[v * 4 + k]) k = j; const hit = parts.find(([a]) => a === d.bones[d.skinIndex[v * 4 + k]]); if (!hit || P[v * 3 + 1] > f.top) continue; const [a, b] = hit.map((n) => rig.at(n)), e = b.map((x, i) => x - a[i]), q = a.map((x, i) => P[v * 3 + i] - x), t = clamp(e.reduce((s, x, i) => s + x * q[i], 0) / e.reduce((s, x) => s + x * x, 0)); far.push(Math.hypot(...q.map((x, i) => x - e[i] * t))); } return far.length < 12 ? usual : round5(clamp(far.sort((a, b) => a - b)[Math.floor(far.length * 0.7)], least, 0.13)); };
    fit.legs = [girth([['legL', 'shinL'], ['legR', 'shinR']], 0.07, 0.095), girth([['shinL', 'footL'], ['shinR', 'footR']], 0.05, 0.065), girth([['footL', 'toeL'], ['footR', 'toeR'], ['toeL', 'footL'], ['toeR', 'footR']], 0.045, 0.06)];
  }
  /** Stelle auf der Kette, 0 bis Zahl der Glieder */
  const along = (i, p) => {
    const l = lines[i], n = l.length - 1; if (level !== 'path') return clamp((l[0][1] - p[1]) / (l[0][1] - l[n][1])) * n;
    let best = Infinity, r = 0; for (let k = 0; k < n; k++) { const e = [0, 1, 2].map((a) => l[k + 1][a] - l[k][a]), q = [0, 1, 2].map((a) => p[a] - l[k][a]), t = clamp(e.reduce((s, x, a) => s + x * q[a], 0) / e.reduce((s, x) => s + x * x, 0)), g = Math.hypot(...q.map((x, a) => x - e[a] * t)); if (g < best) { best = g; r = k + t; } } return r;
  };
  const order = chains.map((_, i) => i).sort((a, b) => azimuth[a] - azimuth[b]), gap = Math.max(...order.map((o, k) => (azimuth[order[(k + 1) % order.length]] - azimuth[o] + (k === order.length - 1 ? Math.PI * 2 : 0)))), closed = level === 'round' && gap < ((Math.PI * 2) / chains.length) * 1.6;
  /** die beiden Ketten neben einem Punkt und ihr Anteil */
  const beside = (p) => {
    if (one) return [[0, 1]];
    if (level === 'round') {
      const a = Math.atan2(p[0] - axis[0], p[2] - axis[1]), near = chains.map((_, i) => [i, Math.abs(Math.atan2(Math.sin(a - azimuth[i]), Math.cos(a - azimuth[i])))]).sort((x, y) => x[1] - y[1]);
      if (!closed) { const ends = [order[0], order.at(-1)], best = near[0][0]; if (ends.includes(best)) { const next = near[1], own = azimuth[best], between = Math.abs(Math.atan2(Math.sin(own - azimuth[next[0]]), Math.cos(own - azimuth[next[0]]))); if (next[1] > between) return [[best, 1]]; } }
      const [x, y] = near, sum = x[1] + y[1] || 1; return [[x[0], y[1] / sum], [y[0], x[1] / sum]];
    }
    const spots = chains.map((_, i) => { const r = along(i, p), k = Math.min(lines[i].length - 2, Math.floor(r)), q = lines[i][k].map((x, a) => x + (lines[i][k + 1][a] - x) * (r - k)); return [i, level === 'flat' ? p[0] - q[0] : Math.hypot(...q.map((x, a) => p[a] - x))]; });
    if (level === 'flat') { const l = spots.filter(([, x]) => x >= 0).sort((a, b) => a[1] - b[1])[0], r = spots.filter(([, x]) => x < 0).sort((a, b) => b[1] - a[1])[0]; if (!l || !r) return [[(l ?? r)[0], 1]]; const w = l[1] - r[1]; return [[l[0], -r[1] / w], [r[0], l[1] / w]]; }
    const [x, y] = spots.sort((a, b) => a[1] - b[1]), a = 1 / (x[1] + 0.01) ** 2, b = 1 / (y[1] + 0.01) ** 2; return [[x[0], a / (a + b)], [y[0], b / (a + b)]];
  };
  const share = new Map(); // Anteil je Ort
  for (const [q, p] of at) { const down = level === 'path' ? Math.min(...chains.map((_, i) => { const r = along(i, p), k = Math.min(lines[i].length - 2, Math.floor(r)); return Math.hypot(...lines[i][k + 1].map((x, a) => x - lines[i][k][a])) * r; }).map((x) => -x)) * -1 : f.top - p[1]; share.set(q, most * rise(down / soft)); }
  let done = 0;
  for (let v = 0; v < d.n; v++) {
    const q = d.place[v], k = share.get(q); if (!k) continue; const p = at.get(q), sum = new Map(), add = (b, w) => { if (w > 0) sum.set(b, (sum.get(b) ?? 0) + w); };
    for (let j = 0; j < 4; j++) add(d.skinIndex[v * 4 + j], d.skinWeight[v * 4 + j] * (1 - k));
    for (const [i, w] of beside(p)) { const n = chains[i].count, r = along(i, p) - 0.5, a = clamp(Math.floor(r), 0, n - 1), b = Math.min(n - 1, a + 1), t = clamp(r - a); add(ids[i][a], k * w * (b === a ? 1 : 1 - t)); if (b !== a) add(ids[i][b], k * w * t); }
    const best = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4).filter(([, w]) => w > 0.02), all = best.reduce((s, [, w]) => s + w, 0); done++;
    for (let j = 0; j < 4; j++) { d.skinIndex[v * 4 + j] = best[j]?.[0] ?? 0; d.skinWeight[v * 4 + j] = best[j] ? best[j][1] / all : 0; }
  }
  d.eased = [...(d.eased ?? []), mark]; return done;
}
/** Farben des Stoffs einer Datei: Fläche (cm²), Höhe, Knochen (`nachbessern.mjs --stoff`) */
export function cloths(d) {
  const T = d.lists[0], P = d.position, all = new Map();
  for (let t = 0; t < T.length; t += 3) {
    const v = [T[t], T[t + 1], T[t + 2]], c = linearToHex(d.looks[d.look[v[0]]].c).map((x) => x.toString(16).padStart(2, '0')).join(''), p = v.map((i) => [0, 1, 2].map((k) => P[i * 3 + k])), u = p[1].map((x, k) => x - p[0][k]), w = p[2].map((x, k) => x - p[0][k]), a = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) * 5000;
    const o = all.get(c) ?? { area: 0, lo: [9, 9, 9], hi: [-9, -9, -9], on: new Map() }; all.set(c, o); o.area += a; p.forEach((q) => q.forEach((x, k) => { o.lo[k] = Math.min(o.lo[k], x); o.hi[k] = Math.max(o.hi[k], x); })); let top = 0; for (let k = 1; k < 4; k++) if (d.skinWeight[v[0] * 4 + k] > d.skinWeight[v[0] * 4 + top]) top = k; const b = d.bones[d.skinIndex[v[0] * 4 + top]]; o.on.set(b, (o.on.get(b) ?? 0) + a);
  }
  return [...all].sort((a, b) => b[1].area - a[1].area).map(([c, o]) => `${c} ${Math.round(o.area)} cm² ${o.lo.map((x, k) => `${x.toFixed(2)}…${o.hi[k].toFixed(2)}`).join(' ')} ${[...o.on].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([b, a]) => `${b}:${Math.round(a)}`).join(' ')}`);
}
