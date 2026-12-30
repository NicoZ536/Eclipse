/** Wem gehören die Rohpuffer? Liest ein Speicherabbild der Seite und ordnet jeden Puffer dem kürzesten Weg von den Wurzeln zu ihm zu. Für speicher.mjs --inhalt. */
export async function snapshot(cdp) { const parts = []; const on = (e) => parts.push(e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk', on); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', on); return parts; }
/** Zeilen [MB, Anzahl, Weg], größte zuerst. `depth`: so viele Glieder des Wegs, von den Wurzeln her */
export function owners(parts, depth = 9) {
  const { snapshot: { meta }, nodes: N, edges: E, strings: T } = JSON.parse(parts.join('')), nf = meta.node_fields.length, ef = meta.edge_fields.length, count = N.length / nf, types = meta.node_types[0], etypes = meta.edge_types[0], F = (k) => meta.node_fields.indexOf(k), [ft, fn, fs, fc] = ['type', 'name', 'self_size', 'edge_count'].map(F);
  const first = new Int32Array(count + 1); for (let i = 0, e = 0; i < count; i++) { first[i] = e; e += N[i * nf + fc]; first[i + 1] = e; }
  const from = new Int32Array(count).fill(-1), by = new Int32Array(count), queue = new Int32Array(count), weak = etypes.indexOf('weak'), short = etypes.indexOf('shortcut'); let head = 0, tail = 0; queue[tail++] = 0; from[0] = 0;
  while (head < tail) { const i = queue[head++]; for (let e = first[i]; e < first[i + 1]; e++) { const t = E[e * ef], j = E[e * ef + 2] / nf; if (t === weak || t === short || from[j] >= 0) continue; if (t === etypes.indexOf('internal') && /part of key/.test(T[E[e * ef + 1]] ?? '')) continue; from[j] = i; by[j] = e; queue[tail++] = j; } }
  const label = (j) => { const e = by[j], t = etypes[E[e * ef]], v = E[e * ef + 1], name = t === 'element' || t === 'hidden' ? '[]' : T[v]; return `${String(name).replace(/^\d+$/, '#')}:${String(T[N[j * nf + fn]]).slice(0, 26)}`; }, sums = new Map(); let all = 0;
  for (let i = 0; i < count; i++) {
    if (T[N[i * nf + fn]] !== 'system / JSArrayBufferData' || types[N[i * nf + ft]] !== 'native') continue; const bytes = N[i * nf + fs]; all += bytes; const way = []; for (let j = i; j > 0 && from[j] >= 0 && way.length < 60; j = from[j]) way.unshift(label(j)); const k = (from[i] < 0 ? ['ohne Halter'] : way.filter((x) => !/^(table|elements|properties|backing_store|map|\[\]:\(object elements)/.test(x)).filter((x) => !/GC roots|Handle scope|^#:Window|Context \/ scope|^__app:/.test(x)).slice(0, depth)).join(' › '), s = sums.get(k) ?? [0, 0]; s[0] += bytes; s[1]++; sums.set(k, s);
  }
  return { all: all / 1048576, rows: [...sums].map(([k, [b, n]]) => [b / 1048576, n, k]).sort((x, y) => y[0] - x[0]) };
}
