/** Teil der Grafikprobe: beide Wege zur Grafik (render/lean/way.ts) an derselben Szene. A gibt jeden Wert einzeln weiter, B gesammelt. */
import type { RenderApi } from '../contracts/app';

/** Was während eines Abschnitts zusammenkam */ export interface Watch { /** Rechenzeit fürs Zeichnen je Bild, ein Mittel je Sekunde */ draw: number[]; frames: number; longest: number }
export interface Ways { take(on: boolean): Promise<boolean>; leanOn(): boolean; failed: Iterable<string> }
/** Hin und zurück: So trifft die Erwärmung beide gleich. Vor jedem Abschnitt entsteht der Kontext neu, auch wenn der Weg bleibt, sonst hätte einer die frischen Puffer für sich */
const ORDER = ['A', 'B', 'B', 'A'] as const, /** Sekunden, bis alles wieder übersetzt ist, und Sekunden, die zählen */ SETTLE = 4, HOLD = 6;
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? NaN, n2 = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : '-'), diff = (v: number) => (Number.isFinite(v) ? `${v > 0 ? '+' : ''}${v.toFixed(2)}` : '-');

export async function compareWays(render: Pick<RenderApi, 'trial'>, ways: Ways, watch: (w: Watch | null) => void, tell: (text: string) => void, wait = (s: number) => new Promise<void>((ok) => { setTimeout(ok, s * 1000); })): Promise<string> {
  const head = 'Zwei Wege zur Grafik (A einzeln, B gesammelt; Reihenfolge A B B A)', start = ways.leanOn(), all: { way: 'A' | 'B'; gpu: number[]; seen: Watch }[] = [];
  try {
    for (const [i, way] of ORDER.entries()) {
      tell(`Vergleich ${i + 1}/${ORDER.length}`); if (!(await ways.take(way === 'B'))) return `${head}\nabgebrochen: Das Gerät gab das Bild nicht zurück. Bitte die Seite neu laden`;
      const seen: Watch = { draw: [], frames: 0, longest: 0 }, gpu: number[] = []; let on = false; render.trial!('voll', (ms) => { if (on) gpu.push(ms); }); await wait(SETTLE); on = true; watch(seen); await wait(HOLD); on = false; watch(null); all.push({ way, gpu, seen });
    }
    if (ways.leanOn() !== start) await ways.take(start);
  } finally { watch(null); render.trial!(null); }
  const sum = (way: 'A' | 'B') => { const l = all.filter((q) => q.way === way), gpu = l.flatMap((q) => q.gpu); return { gpu: middle(gpu), draw: middle(l.flatMap((q) => q.seen.draw)), fps: l.reduce((n, q) => n + q.seen.frames, 0) / (l.length * HOLD), longest: Math.max(...l.map((q) => q.seen.longest)), n: gpu.length }; }, a = sum('A'), b = sum('B');
  const row = (name: string, q: typeof a) => `${name}\t${n2(q.gpu)}\t${n2(q.draw)}\t${q.fps.toFixed(1)}\t${Math.round(q.longest)}\t${q.n}`, bad = [...ways.failed];
  return [head, 'Weg\tGrafik ms\tZeichnen ms\tBilder/s\tlängstes ms\tMessungen', row('A', a), row('B', b), `B gegen A\t${diff(b.gpu - a.gpu)}\t${diff(b.draw - a.draw)}\t${diff(b.fps - a.fps)}`, `Abschnitte (Grafik/Zeichnen ms): ${all.map((q) => `${q.way} ${n2(middle(q.gpu))}/${n2(middle(q.seen.draw))}`).join(' · ')}`, `B, Programme mit ursprünglichem Text: ${bad.join(', ') || 'keine'}`].join('\n');
}
