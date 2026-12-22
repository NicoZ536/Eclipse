/**
 * Eigene Wegsuche des Testspielers über die ganze Karte (A* auf 1-m-Zellen). Bewusst unabhängig von der KI-Wegfindung des Spiels:
 * Die reicht nur in die Umgebung, ein Mensch liest dagegen Karte und Gelände. `free(x, z)` sagt, ob dort jemand stehen kann.
 */
export function makePaths(w, h, free) {
  const cell = new Int8Array(w * h).fill(-1), open = (x, z) => { if (x < 0 || z < 0 || x >= w || z >= h) return false; const i = z * w + x; if (cell[i] < 0) cell[i] = free(x + 0.5, z + 0.5) ? 1 : 0; return cell[i] === 1; };
  /** Freie Gerade: alle 0,3 m geprüft */
  const straight = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.3); for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false; return true; };
  // Zusammenhängende Flächen mit ihrer Größe. Kleine Lücken zwischen Hindernissen taugen weder als Start noch als Ziel; geschlossene Tore
  // teilen die Karte, etwa in Arena und Umland. Gelaufen wird stets auf der Fläche, auf der der Held steht.
  let land = null; const size = [0], ROOM = 40;
  const areas = () => {
    if (land) return land; land = new Int32Array(w * h);
    for (let s = 0; s < w * h; s++) { if (land[s] || !open(s % w, (s / w) | 0)) continue; const q = [s], n = size.length; land[s] = n; for (let k = 0; k < q.length; k++) { const x = q[k] % w, z = (q[k] / w) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (z + dz) * w + x + dx; if (open(x + dx, z + dz) && !land[j]) { land[j] = n; q.push(j); } } } size.push(q.length); }
    return land;
  };
  /** Nächste Zelle einer brauchbaren Fläche, mit `area` nur dieser */
  const nearest = (p, area = 0) => { const cx = Math.floor(p.x), cz = Math.floor(p.z), fits = (i) => (area ? areas()[i] === area : size[areas()[i]] >= ROOM); for (let r = 0; r < 6; r++) { let best = -1, bd = Infinity; for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) === r && x >= 0 && z >= 0 && x < w && z < h && fits(z * w + x)) { const d = Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z); if (d < bd) { bd = d; best = z * w + x; } } if (best >= 0) return best; } return -1; };
  function find(a, b) {
    const s = nearest(a), g = s < 0 ? -1 : nearest(b, areas()[s]); if (g < 0) return null; const gx = g % w, gz = (g / w) | 0, cost = new Map([[s, 0]]), from = new Map(), heap = [[0, s]];
    const push = (e) => { let i = heap.push(e) - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const done = new Set();
    while (heap.length) {
      const [, i] = pop(); if (done.has(i)) continue; done.add(i); if (i === g) break; const x = i % w, z = (i / w) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if ((!dx && !dz) || !open(x + dx, z + dz) || (dx && dz && (!open(x + dx, z) || !open(x, z + dz)))) continue; const j = (z + dz) * w + x + dx, c = cost.get(i) + (dx && dz ? 1.4142 : 1); if (c < (cost.get(j) ?? Infinity)) { cost.set(j, c); from.set(j, i); push([c + Math.hypot(x + dx - gx, z + dz - gz), j]); } }
    }
    if (s !== g && !from.has(g)) return null; const out = []; for (let i = g; i !== undefined; i = from.get(i)) out.push({ x: (i % w) + 0.5, z: ((i / w) | 0) + 0.5 }); return out.reverse();
  }
  let goal = null, path = null;
  /** Nächster Punkt, auf den man geradeaus zulaufen kann; null = kein Weg. Rechnet nur neu, wenn sich das Ziel ändert oder man abkommt. */
  function next(me, target) {
    if (Math.hypot(target.x - me.x, target.z - me.z) < 12 && straight(me, target)) { return target; }
    if (!goal || Math.hypot(goal.x - target.x, goal.z - target.z) > 0.8) { goal = { x: target.x, z: target.z }; path = null; }
    for (let round = 0; round < 2; round++) { path ??= find(me, target); if (!path) return null; for (let i = path.length - 1; i >= 0; i--) if (Math.hypot(path[i].x - me.x, path[i].z - me.z) < 14 && straight(me, path[i])) { path = path.slice(i); return path[0]; } path = null; }
    const p = find(me, target); return p?.[1] ?? p?.[0] ?? null; // eingeklemmt zwischen Zellen: zur nächsten freien Zelle
  }
  return { next, find };
}
