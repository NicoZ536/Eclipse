/** Umrisse einer Schrift: Der Browser malt sie groß, hier werden daraus geschlossene Linienzüge. So braucht das Spiel später keine Schriftdatei. */
const TALL = 160;
export function lettersOf(doc: Document, text: string, font: string): number[][] {
  const c = doc.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!, style = `700 ${TALL}px ${font}`; x.font = style; const m = x.measureText(text), pad = 12, up = Math.ceil(m.actualBoundingBoxAscent), down = Math.ceil(m.actualBoundingBoxDescent); c.width = Math.min(4000, Math.ceil(m.width) + pad * 2 + 8); c.height = up + down + pad * 2; x.font = style; x.fillStyle = '#fff'; x.fillText(text, pad, pad + up); const d = x.getImageData(0, 0, c.width, c.height);
  return trace(c.width, c.height, (i) => d.data[i * 4 + 3]! / 255).map((l) => l.flatMap((v, i) => (i % 2 ? [] : [Math.round(((v - pad - m.width / 2) / up) * 1000) / 1000, Math.round(((pad + up - l[i + 1]!) / up) * 1000) / 1000]))).filter((l) => l.length >= 6);
}
/** Höhenlinie bei halber Deckung, je Zelle zwischen den Ecken genau angesetzt, danach geglättet und ausgedünnt */
export function trace(w: number, h: number, at: (i: number) => number, slack = 0.55): number[][] {
  const next = new Map<number, [number, number, number]>(), v = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : at(y * w + x)), key = (x: number, y: number, side: number) => (y * (w + 2) + x) * 2 + side, cut = (a: number, b: number) => (0.5 - a) / (b - a || 1);
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), d = v(x, y + 1), k = (a > 0.5 ? 8 : 0) | (b > 0.5 ? 4 : 0) | (c > 0.5 ? 2 : 0) | (d > 0.5 ? 1 : 0); if (!k || k === 15) continue; const T: [number, number, number] = [key(x + 1, y + 1, 0), x + cut(a, b), y], R: [number, number, number] = [key(x + 2, y + 1, 1), x + 1, y + cut(b, c)], B: [number, number, number] = [key(x + 1, y + 2, 0), x + cut(d, c), y + 1], L: [number, number, number] = [key(x + 1, y + 1, 1), x, y + cut(a, d)], go = (p: typeof T, q: typeof T) => { next.set(p[0], q); start.set(p[0], p); };
    switch (k) { case 1: go(B, L); break; case 2: go(R, B); break; case 3: go(R, L); break; case 4: go(T, R); break; case 5: go(B, L); go(T, R); break; case 6: go(T, B); break; case 7: go(T, L); break; case 8: go(L, T); break; case 9: go(B, T); break; case 10: go(L, T); go(R, B); break; case 11: go(R, T); break; case 12: go(L, R); break; case 13: go(B, R); break; case 14: go(L, B); break; }
  }
  const out: number[][] = []; for (const [k, p] of start) { if (!next.has(k)) continue; const l: [number, number][] = [[p[1], p[2]]]; let q = next.get(k)!; next.delete(k); while (next.has(q[0])) { l.push([q[1], q[2]]); const n = next.get(q[0])!; next.delete(q[0]); q = n; } if (l.length > 8) { const t = thin(l, slack); if (t.length > 2) out.push(t.flat()); } } start.clear(); return out;
}
const start = new Map<number, [number, number, number]>();
/** Douglas-Peucker auf einem geschlossenen Zug */
function thin(l: [number, number][], slack: number): [number, number][] {
  let far = 0, best = 0; l.forEach((p, i) => { const d = Math.hypot(p[0] - l[0]![0], p[1] - l[0]![1]); if (d > best) { best = d; far = i; } }); const run = (a: number, b: number): [number, number][] => { const p = l[a]!, q = l[b % l.length]!, dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1; let worst = slack, at = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs((l[i]![0] - p[0]) * dy - (l[i]![1] - p[1]) * dx) / n; if (d > worst) { worst = d; at = i; } } return at < 0 ? [p] : [...run(a, at), ...run(at, b)]; }; return [...run(0, far), ...run(far, l.length)];
}
