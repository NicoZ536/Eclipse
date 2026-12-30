/**
 * Hängt Stoff, Haar und Bärte fertiger Dateien an die Ketten des Bauplans, wo die Bindung beim Umwandeln entfiel (Werkzeug `drape` in nachbessern.mjs).
 * Die Ketten legen sich auf das Netz, nicht umgekehrt: Ihre Gelenke rücken auf die Fläche des Stoffs (`fit` der Datei), das Netz bleibt in Ruhe, wie es ist.
 *   { drape: 'rock*', tone: ['c9a862'], top: 0.9 }
 * `drape`: Ketten, `cape*` meint alle mit diesem Anfang. `tone`, `but`, `box`, `on`, `off`: welche Punkte (Farben, Farben außer diesen, Kasten, Knochen, an denen sie bisher vor allem hängen dürfen oder nicht dürfen).
 * `top`: Höhe (m), in der die Ketten beginnen, sonst knapp über dem Hüftgelenk; `low`: Höhe der Spitzen, sonst der tiefste Punkt des Stoffs, aber nie unter `floor`. `soft`: So weit unter `top` hängt der Stoff ganz an der Kette.
 * `most`: höchster Anteil der Ketten (sonst 0,7); der Rest bleibt an den bisherigen Knochen, etwa bei Röcken, die eng an den Beinen liegen.
 * Halbmesser der Beine darunter (`fit.legs`) misst das Werkzeug selbst, `legs` setzt sie von Hand.
 * `chain`: Fehlt dem Bauplan eine passende Kette, nennt die Angabe sie selbst: { name, parent, count, hair, stiff, … } wie `Rig.chain`. Sie steht dann in der Datei (`fit.chains`).
 * `seam` (m): Das Haar ist mit dem Kleid verwachsen. So nah an der Naht läuft die Bewegung aus.
 * `inner` (m): Oberschenkel und Futter, die im Stehen höher als das über dem Saum ganz unter dem Rock liegen, hängen mit an ihm: So stößt kein Knie hindurch. Nur für rundum geschlossene Röcke.
 * `idle`: Ketten des Bauplans, die hier nichts mehr zu tragen haben. Sie entfallen (`fit.idle`).
 * `even` (m, sonst 0,09): So weit laufen die Gewichte zwischen Saum und Bein ineinander, 0 = gar nicht.
 * `sheet` (m): Doppelter Stoff wird einlagig. Die Innenlage, die so dicht unter der Außenlage liegt, entfällt; rueckseiten.mjs gibt der Außenlage danach eine Rückseite mit denselben Orten und Anteilen.
 *   Zwei Lagen biegen sich verschieden, beim Schwingen klappte die innere als dunkles Vieleck durch die äußere.
 * `core`: Viele Röcke sind unten geschlossen. Zur Mitte hin läuft der Anteil der Ketten über diesen Bruchteil des Halbmessers aus, sonst zerrten gegenüberliegende Bahnen am Deckel.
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

/** Entfernt Innenlagen: Dreiecke, die zur Körpermitte blicken und auf deren Rückseite binnen `reach` eine Außenlage liegt, auch schräg daneben */
function oneLayer(d, spots, reach) {
  const P = d.position, corner = (v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], sub = (a, b) => a.map((x, k) => x - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let gone = 0;
  d.lists = d.lists.map((T, level) => {
    const near = level ? reach * 2.5 : reach; // in den gröberen Netzen liegen die Lagen weiter auseinander
    const faces = Array.from({ length: T.length / 3 }, (_, t) => { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], [a, b, c] = v.map(corner), e = sub(b, a), g = sub(c, a), n = cross(e, g), l = Math.hypot(...n) || 1, mid = a.map((x, k) => (x + b[k] + c[k]) / 3); return { a, e, g, mid, n: n.map((x) => x / l), cloth: v.every((q) => spots.has(d.place[q])) }; });
    const outward = (q) => q.n[0] * q.mid[0] + q.n[2] * q.mid[2] > 0, outer = faces.filter((q) => q.cloth && outward(q));
    const doubled = (q) => outer.some((o) => {
      if (dot(o.n, q.n) > -0.3) return false; if ([o.a, o.mid, o.a.map((x, k) => x + o.e[k]), o.a.map((x, k) => x + o.g[k])].some((p) => Math.hypot(...sub(p, q.mid)) < near)) return true; // am Rand trifft der Strahl keine Außenlage mehr
      const dir = q.n.map((x) => -x), h = cross(dir, o.g), det = dot(o.e, h); if (Math.abs(det) < 1e-12) return false;
      const w = sub(q.mid, o.a), u = dot(w, h) / det; if (u < -0.02 || u > 1.02) return false; const r = cross(w, o.e), v = dot(dir, r) / det; if (v < -0.02 || u + v > 1.02) return false; const t = dot(o.g, r) / det; return t > -0.004 && t < near;
    });
    const keep = faces.map((q) => !(q.cloth && !outward(q) && doubled(q))); gone += keep.filter((k) => !k).length; return T.filter((_, i) => keep[Math.floor(i / 3)]);
  });
  return gone;
}

/** Gelenke der Spieldatei: Die Nahdatei übernimmt sie, sonst spränge der Stoff beim Wechsel */
const seats = new Map();
export function hang(d, wish, rig, name = '') {
  const f = { ...wish, top: wish.top ?? (wish.path ? Infinity : rig.at('legL')[1] + 0.02) };
  const mark = `hang ${[f.hang].flat().join()} ${JSON.stringify(f.box ?? f.tone ?? '')}`; if (d.eased?.includes(mark)) return 0;
  const own = [f.chain ?? []].flat(); for (const { name, parent, count, ...o } of own) if (!rig.has(name + 0)) rig.chain(name, parent, Array.from({ length: count + 1 }, (_, i) => rig.at(parent).map((x, k) => x + (k === 1 ? -0.1 * i : 0) + (k !== 1 ? (o.radial?.[k] ?? 0) * 0.1 : 0))), o);
  const chains = rig.chains.filter((c) => matching(f.hang)(c.name)); if (!chains.length) throw new Error(`Keine Kette ${f.hang}`);
  const single = f.sheet ? oneLayer(d, clothOf(d, f), f.sheet) : 0, spots = clothOf(d, f), P = d.position, at = new Map(); for (let v = 0; v < d.n; v++) if (spots.has(d.place[v])) at.set(d.place[v], [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
  for (const [q, p] of at) if (p[1] > f.top) at.delete(q); const points = [...at.values()]; if (points.length < 6) throw new Error(`${f.hang}: zu wenig Stoff (${points.length} Orte)`);
  const low = Math.max(f.low ?? Math.min(...points.map((p) => p[1])), f.floor ?? 0.05), soft = f.soft ?? (f.path ? 0.08 : (f.top - low) * 0.3), most = f.most ?? 0.7;
  const tris = []; { const T = d.lists[0]; for (let t = 0; t < T.length; t += 3) { const q = [0, 1, 2].map((k) => d.place[T[t + k]]); if (q.filter((x) => spots.has(x)).length > 1) tris.push([0, 1, 2].map((k) => [0, 1, 2].map((a) => P[T[t + k] * 3 + a]))); } }
  /** Schnitt des Stoffs in der Höhe y: Strecken in x/z */
  const slice = (y) => tris.flatMap((tri) => { const hit = []; for (let k = 0; k < 3; k++) { const a = tri[k], b = tri[(k + 1) % 3]; if (a[1] > y !== b[1] > y) { const s = (y - a[1]) / (b[1] - a[1]); hit.push([a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s]); } } return hit.length === 2 ? [hit] : []; });
  const radials = chains.map((c) => c.radial ?? [0, 0, 0]), azimuth = radials.map((r) => Math.atan2(r[0], r[2])), one = chains.length === 1, same = radials.every((r) => Math.hypot(r[0] - radials[0][0], r[2] - radials[0][2]) < 0.05), level = f.path ? 'path' : one ? 'rope' : same ? 'flat' : 'round';
  const turns = [...azimuth].sort((a, b) => a - b), gap = Math.max(...turns.map((a, k) => (k + 1 < turns.length ? turns[k + 1] - a : turns[0] + Math.PI * 2 - a))), closed = level === 'round' && gap < ((Math.PI * 2) / chains.length) * 1.6;
  const mid = f.path ? points : points.filter((p) => p[1] < f.top - (f.top - low) * 0.3), span = (k) => { const l = mid.map((p) => p[k]); return (Math.min(...l) + Math.max(...l)) / 2; }, axis = f.axis ?? (level === 'round' ? [span(0), closed || gap < 2.6 ? span(2) : 0] : [0, 0]);
  /** Fläche des Stoffs in der Höhe y für Kette i, oder null */
  const surface = (i, y, aim = azimuth[i]) => {
    const cut = slice(y); if (!cut.length) return null;
    if (level === 'rope') { let sum = 0, x = 0, z = 0; for (const [a, b] of cut) { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); sum += l; x += ((a[0] + b[0]) / 2) * l; z += ((a[1] + b[1]) / 2) * l; } return sum ? [x / sum, y, z / sum] : null; }
    const flat = level === 'flat', xs = cut.flat().map((q) => q[0]), lo = Math.min(...xs), hi = Math.max(...xs), first = rig.pos[chains[0].first * 3], last = rig.pos[chains.at(-1).first * 3], u = flat ? (Math.abs(last - first) > 0.01 ? (rig.pos[chains[i].first * 3] - first) / (last - first) : i / (chains.length - 1)) : 0, sign = Math.sign(last - first) || 1;
    const o = flat ? [(lo + hi) / 2 + (hi - lo) * 0.42 * (u * 2 - 1) * sign, 0] : axis, dir = flat ? [0, Math.sign(radials[i][2]) || -1] : [Math.sin(aim), Math.cos(aim)]; let far = -Infinity;
    for (const [a, b] of cut) { const ex = b[0] - a[0], ez = b[1] - a[1], det = dir[0] * ez - dir[1] * ex; if (Math.abs(det) < 1e-12) continue; const qx = a[0] - o[0], qz = a[1] - o[1], t = (qx * ez - qz * ex) / det, s = (qx * dir[1] - qz * dir[0]) / det; if (s >= -1e-6 && s <= 1 + 1e-6 && (flat || t > 0)) far = Math.max(far, t); }
    return far > -Infinity ? [o[0] + dir[0] * far, y, o[1] + dir[1] * far] : null;
  };
  // Reicht eine Schürze nicht so weit herum wie im Bauplan, rücken ihre Ketten zwischen ihre Ränder
  if (level === 'round') { const half = f.top + (low - f.top) * 0.35 + 1e-4; if (azimuth.some((_, i) => !surface(i, half))) {
    const front = Math.atan2(azimuth.reduce((n, a) => n + Math.sin(a), 0), azimuth.reduce((n, a) => n + Math.cos(a), 0)), from = (a) => Math.atan2(Math.sin(a - front), Math.cos(a - front)), wide = azimuth.map(from); // um die Mitte der Bahnen, sonst spränge der Winkel am Rücken um
    const own = mid.map((p) => from(Math.atan2(p[0] - axis[0], p[2] - axis[1]))).sort((x, y) => x - y), [lo, hi] = [0.08, 0.92].map((k) => own[Math.floor(own.length * k)]), [a, b] = [Math.min(...wide), Math.max(...wide)];
    wide.forEach((x, i) => { azimuth[i] = front + lo + ((hi - lo) * (x - a)) / (b - a || 1); });
  } }
  const seat = `${name} ${mark}`, seated = seats.get(seat); if (seated) { azimuth.splice(0, azimuth.length, ...seated.azimuth); axis.splice(0, 2, ...seated.axis); }
  const lines = seated?.lines ?? chains.map((c, i) => {
    if (f.path) return f.path[i]; const n = c.count; let bottom = low; if (level !== 'rope') { const step = (f.top - low) / 40; while (bottom < f.top - step * 8 && !surface(i, bottom + 1e-4)) bottom += step; }
    const line = []; for (let k = 0; k <= n; k++) { const y = f.top + (bottom - f.top) * (k / n); let q = null; for (let j = 0; j < 16 && !q; j++) q = surface(i, y + (j & 1 ? -1 : 1) * (Math.ceil(j / 2) * 0.008 + 1e-4)); line.push(q ? [q[0], y, q[2]] : null); }
    const known = line.find(Boolean); if (!known) throw new Error(`${c.name}: kein Stoff in dieser Richtung`); let was = known; return line.map((q, k) => (was = q ?? [was[0], f.top + (bottom - f.top) * (k / n), was[2]]));
  });
  // Gelenke in die Datei: Körpermaße (`fit`) und Ruhelage der Knochen, an denen das Netz jetzt hängt
  const fit = (d.fit ??= { bones: [], pos: [] }), ids = chains.map((c, i) => Array.from({ length: c.count }, (_, k) => {
    const name = c.name + k, p = lines[i][k].map(round5); let j = fit.bones.indexOf(name); if (j < 0) j = fit.bones.push(name) - 1; let b = d.bones.indexOf(name); if (b < 0) b = d.bones.push(name) - 1; p.forEach((x, a) => { fit.pos[j * 3 + a] = x; d.rest[b * 3 + a] = x; }); return b;
  }));
  if (own.length) fit.chains = [...(fit.chains ?? []).filter((c) => !own.some((o) => o.name === c.name)), ...own];
  fit.tips = { ...fit.tips }; chains.forEach((c, i) => { fit.tips[c.name] = lines[i][c.count].map(round5); });
  if (f.legs ?? seated?.legs) fit.legs = f.legs ?? seated.legs; else if (chains.some((c) => rig.names[c.parent] === 'hips')) {
    // Beine unter dem Stoff: gemessen an dem, was von ihnen zu sehen ist
    const girth = (parts, least, usual) => { const far = []; for (let v = 0; v < d.n; v++) { if (spots.has(d.place[v])) continue; let k = 0; for (let j = 1; j < 4; j++) if (d.skinWeight[v * 4 + j] > d.skinWeight[v * 4 + k]) k = j; const hit = parts.find(([a]) => a === d.bones[d.skinIndex[v * 4 + k]]); if (!hit || P[v * 3 + 1] > f.top) continue; const [a, b] = hit.map((n) => rig.at(n)), e = b.map((x, i) => x - a[i]), q = a.map((x, i) => P[v * 3 + i] - x), t = clamp(e.reduce((s, x, i) => s + x * q[i], 0) / e.reduce((s, x) => s + x * x, 0)); far.push(Math.hypot(...q.map((x, i) => x - e[i] * t))); } return far.length < 12 ? usual : round5(clamp(far.sort((a, b) => a - b)[Math.floor(far.length * 0.7)], least, 0.13)); };
    fit.legs = [girth([['legL', 'shinL'], ['legR', 'shinR']], 0.07, 0.095), girth([['shinL', 'footL'], ['shinR', 'footR']], 0.05, 0.065), girth([['footL', 'toeL'], ['footR', 'toeR'], ['toeL', 'footL'], ['toeR', 'footR']], 0.045, 0.06)];
  }
  /** Stelle auf der Kette, 0 bis Zahl der Glieder */
  const along = (i, p) => {
    const l = lines[i], n = l.length - 1; if (level !== 'path') return clamp((l[0][1] - p[1]) / (l[0][1] - l[n][1])) * n;
    let best = Infinity, r = 0; for (let k = 0; k < n; k++) { const e = [0, 1, 2].map((a) => l[k + 1][a] - l[k][a]), q = [0, 1, 2].map((a) => p[a] - l[k][a]), t = clamp(e.reduce((s, x, a) => s + x * q[a], 0) / e.reduce((s, x) => s + x * x, 0)), g = Math.hypot(...q.map((x, a) => x - e[a] * t)); if (g < best) { best = g; r = k + t; } } return r;
  };
  const order = chains.map((_, i) => i).sort((a, b) => azimuth[a] - azimuth[b]);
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
  if (f.core && level === 'round') for (const [q, p] of at) { // Deckel und Beine in der Mitte: Dort hat der Rock keine Richtung
    const far = beside(p).reduce((n, [i, w]) => { const l = lines[i], r = along(i, p), k = Math.min(l.length - 2, Math.floor(r)); return n + w * Math.hypot(...[0, 2].map((a) => l[k][a] + (l[k + 1][a] - l[k][a]) * (r - k) - axis[a / 2])); }, 0);
    share.set(q, share.get(q) * rise((Math.hypot(p[0] - axis[0], p[2] - axis[1]) / far - 0.15) / f.core));
  }
  seats.set(seat, { lines, azimuth: [...azimuth], axis: [...axis], legs: fit.legs });
  if (f.idle) fit.idle = [...new Set([...(fit.idle ?? []), ...rig.chains.filter((c) => matching(f.idle)(c.name)).map((c) => c.name)])];
  if (f.seam) { // mit dem Körper verwachsen: Die Naht bleibt, wo sie ist, sonst zöge das Haar das Kleid mit
    const rest = []; for (let v = 0; v < d.n; v++) if (!spots.has(d.place[v])) rest.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
    for (const [q, p] of at) { let near = Infinity; for (const r of rest) near = Math.min(near, Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2])); share.set(q, share.get(q) * rise(near / f.seam)); }
  }
  if (f.inner) for (let v = 0; v < d.n; v++) {
    const q = d.place[v], y = P[v * 3 + 1]; if (at.has(q) || y > f.top || y < low + f.inner) continue; let j = 0; for (let i = 1; i < 4; i++) if (d.skinWeight[v * 4 + i] > d.skinWeight[v * 4 + j]) j = i;
    if (/^(leg|shin|hips)/.test(d.bones[d.skinIndex[v * 4 + j]])) { at.set(q, [P[v * 3], y, P[v * 3 + 2]]); share.set(q, most * rise((y - low - f.inner) / 0.1) * rise((f.top - y) / soft)); }
  }
  let done = 0;
  for (let v = 0; v < d.n; v++) {
    const q = d.place[v], k = share.get(q); if (!k) continue; const p = at.get(q), sum = new Map(), add = (b, w) => { if (w > 0) sum.set(b, (sum.get(b) ?? 0) + w); };
    for (let j = 0; j < 4; j++) add(d.skinIndex[v * 4 + j], d.skinWeight[v * 4 + j] * (1 - k));
    for (const [i, w] of beside(p)) { const n = chains[i].count, r = along(i, p) - 0.5, a = clamp(Math.floor(r), 0, n - 1), b = Math.min(n - 1, a + 1), t = clamp(r - a); add(ids[i][a], k * w * (b === a ? 1 : 1 - t)); if (b !== a) add(ids[i][b], k * w * t); }
    const best = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4).filter(([, w]) => w > 0.02), all = best.reduce((s, [, w]) => s + w, 0); done++;
    for (let j = 0; j < 4; j++) { d.skinIndex[v * 4 + j] = best[j]?.[0] ?? 0; d.skinWeight[v * 4 + j] = best[j] ? best[j][1] / all : 0; }
  }
  even(d, new Set(at.keys()), f.even ?? 0.09); d.eased = [...(d.eased ?? []), mark]; if (single) console.log(`  ${name}: ${single} Dreiecke doppelter Lagen entfernt`); return done;
}
/** Haut zwischen Saum und Bein: Gewichte gehen über `reach` Meter ineinander über, sonst zöge sich dort in jedem Schritt eine Kante lang */
function even(d, cloth, reach) {
  if (!reach) return; const P = d.position, key = (v) => [0, 1, 2].map((k) => Math.round(P[v * 3 + k] / 0.0009)).join(), node = new Map(), of = new Int32Array(d.n), spot = [], soft = [], W = [];
  for (let v = 0; v < d.n; v++) { const k = d.cuts ? `${key(v)}|${d.place[v]}` : key(v); let i = node.get(k); if (i === undefined) { node.set(k, (i = spot.length)); spot.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); soft.push(false); const w = new Map(); for (let j = 0; j < 4; j++) if (d.skinWeight[v * 4 + j]) w.set(d.skinIndex[v * 4 + j], (w.get(d.skinIndex[v * 4 + j]) ?? 0) + d.skinWeight[v * 4 + j]); W.push(w); } of[v] = i; if (cloth.has(d.place[v])) soft[i] = true; }
  const next = spot.map(() => new Set()), T = d.lists[0]; for (let t = 0; t < T.length; t++) { const a = of[T[t]], b = of[T[t % 3 === 2 ? t - 2 : t + 1]]; if (a !== b) { next[a].add(b); next[b].add(a); } }
  /** Anteile gegen Nachbarn so verschieden, dass die Kante sich dehnen wird */ const apart = (a, b) => { let n = 0; for (const [k, w] of W[a]) n += Math.abs(w - (W[b].get(k) ?? 0)); for (const [k, w] of W[b]) if (!W[a].has(k)) n += w; return n / 2; };
  const seam = spot.flatMap((_, i) => (soft[i] && [...next[i]].some((j) => !soft[j] && apart(i, j) > 0.35) ? [i] : [])), pull = new Map();
  for (const i of seam) for (let queue = [[i, 0]]; queue.length; ) { const [q, far] = queue.pop(), k = 1 - far / reach; if (k <= 0 || (pull.get(q) ?? 0) >= k) continue; pull.set(q, k); for (const j of next[q]) queue.push([j, far + Math.hypot(...spot[q].map((x, a) => x - spot[j][a]))]); }
  const rounds = T.length > 30000 ? 14 : 5;
  for (let r = 0; r < rounds; r++) { const now = [...pull].map(([i, k]) => { const w = new Map([...W[i]].map(([b, x]) => [b, x * (1 - 0.6 * k)])), n = next[i].size; for (const j of next[i]) for (const [b, x] of W[j]) w.set(b, (w.get(b) ?? 0) + (x * 0.6 * k) / n); return [i, w]; }); for (const [i, w] of now) W[i] = w; }
  for (let v = 0; v < d.n; v++) { if (!pull.has(of[v])) continue; const top = [...W[of[v]]].sort((a, b) => b[1] - a[1]).slice(0, 4).filter(([, w]) => w > 0.02), all = top.reduce((n, [, w]) => n + w, 0); for (let j = 0; j < 4; j++) { d.skinIndex[v * 4 + j] = top[j]?.[0] ?? 0; d.skinWeight[v * 4 + j] = top[j] ? top[j][1] / all : 0; } }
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
/** Ketten eines Rocks für `chain`: `n` Bahnen rundum oder zwischen den Winkeln `az` (Bogenmaß, 0 = vorn) */
export const skirt = (name, n, count, az, o = {}) => Array.from({ length: n }, (_, i) => { const a = az ? az[0] + ((az[1] - az[0]) * i) / (n - 1) : (i / n) * Math.PI * 2, nm = name + String.fromCharCode(97 + i); return { name: nm, parent: 'hips', count, stiff: 0.09, gravity: 6, drag: 4, pad: 0.03, radial: [round5(Math.sin(a)), 0, round5(Math.cos(a))], ...(i ? { side: name + String.fromCharCode(96 + i) } : {}), ...o }; });
/** Umhang aus `n` Bahnen am Rücken */
export const cloak = (name, n, count, o = {}) => skirt(name, n, count, [0, 0], { parent: 'chest', stiff: 0.05, gravity: 8, drag: 3, pad: 0.05, radial: [0, 0, -1], ...o });
/** Bart, Mähne, Zopf */
export const strand = (name, count, o = {}) => ({ name, parent: 'head', count, hair: true, stiff: 0.08, gravity: 7, drag: 3, pad: 0.06, ...o });
