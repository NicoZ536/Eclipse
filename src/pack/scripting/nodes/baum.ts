/** Äste der Verhaltensbäume. Sie stehen nicht in der Auswahl; angelegt werden sie in der Baum-Ansicht (../trees). `ok` und `no` nehmen das Ergebnis des laufenden Kindes entgegen und geben das eigene weiter. */
import { flow, IN, type NodeDef, type NodePack, num, text, yes } from '../kit';

const kids = (n: number) => Array.from({ length: n }, (_, i) => flow(`k${i}`, `${i + 1}.`));
const RESULT = [flow('ok', 'geklappt'), flow('no', 'nicht geklappt')];
const branch = (type: string, title: string, hint: string, run: NonNullable<NodeDef['run']>, more: Partial<NodeDef> = {}): NodeDef => ({
  type: `bt_${type}`, title, group: 'tree', hint, in: [IN, ...RESULT, yes('cond', 'Bedingung')], out: [...RESULT, flow('go', 'tut')],
  ports: (n) => ({ in: [IN, ...RESULT, flow('done'), flow('failed'), yes('cond', 'Bedingung')], out: [...RESULT, flow('go', 'tut'), ...kids(Number(n.values?.kids ?? 0))] }), run, ...more,
});
/** Kinder der Reihe nach; `stop` beendet mit diesem Ergebnis, sonst kommt das nächste dran */
const inOrder = (stop: 'ok' | 'no'): NonNullable<NodeDef['run']> => (r, _again, port) => {
  const count = Number(r.values.kids ?? 0), other = stop === 'ok' ? 'no' : 'ok'; if (port === stop) return stop;
  const i = port === 'in' ? 0 : Number(r.mem.i ?? 0) + 1; r.mem.i = i; return i < count ? `k${i}` : other;
};
const nodes: NodeDef[] = [
  { type: 'tree', title: 'Verhaltensbaum ausführen', group: 'flow', hint: 'Startet einen Verhaltensbaum dieser Blaupause. Ein neuer Start beginnt ihn von vorn.', words: 'ki verhalten behavior tree gegner', say: 'Führe den Verhaltensbaum {tree} aus',
    in: [IN, flow('stop', 'abbrechen'), text('tree', 'Baum', '', { list: 'trees', need: 'Hier fehlt die Angabe, welcher Verhaltensbaum laufen soll.' }), yes('again', 'immer wieder'), num('gap', 'Pause', 0.2, { min: 0.05, max: 60, step: 0.05, unit: 's' })], out: [flow('ok', 'geklappt'), flow('no', 'nicht geklappt')], run: () => undefined },
  { type: 'bt_root', title: 'Anfang', group: 'tree', hint: 'Anfang und Ende des Baums', in: [IN, ...RESULT], out: [flow('start')], run: () => undefined },
  branch('select', 'Das Erste, was klappt', 'Probiert die Äste der Reihe nach, bis einer klappt', inOrder('ok')),
  branch('sequence', 'Eins nach dem anderen', 'Führt die Äste der Reihe nach aus; klappt einer nicht, ist Schluss', inOrder('no')),
  branch('parallel', 'Alles zugleich', 'Startet alle Äste auf einmal und wartet auf den letzten', (r, _again, port) => {
    const count = Number(r.values.kids ?? 0); if (port === 'in') { r.mem.left = count; r.mem.bad = false; return count ? kids(count).map((k) => k.id) : 'ok'; }
    r.mem.left = Number(r.mem.left) - 1; if (port === 'no') r.mem.bad = true; return Number(r.mem.left) > 0 ? undefined : r.mem.bad ? 'no' : 'ok';
  }),
  branch('random', 'Einer davon', 'Würfelt einen Ast aus', (r, _again, port) => { const count = Number(r.values.kids ?? 0); return port !== 'in' ? port : count ? `k${Math.min(count - 1, Math.floor(r.w.rng.next() * count))}` : 'no'; }),
  branch('repeat', 'Wiederholen', 'Beginnt den Ast immer wieder von vorn, höchstens so oft (0 = ohne Ende)', (r, _again, port) => {
    if (!r.values.kids) return 'no'; if (port === 'in') { r.mem.i = 0; return 'k0'; } const i = Number(r.mem.i ?? 0) + 1, most = Number(r.values.n ?? 0); r.mem.i = i; if (most && i >= most) return 'ok'; r.later(0.05, 'k0'); return undefined;
  }),
  branch('not', 'Umkehren', 'Macht aus „geklappt“ „nicht geklappt“ und umgekehrt', (r, _again, port) => (port === 'in' ? (r.values.kids ? 'k0' : 'ok') : port === 'ok' ? 'no' : 'ok')),
  branch('guard', 'Nur solange', 'Bricht den Ast ab, sobald die Bedingung nicht mehr gilt', (r, _again, port) => {
    if (port !== 'in') { r.cancel(); return port; } if (!r.bool('cond')) return 'no'; if (!r.values.kids) return 'ok'; r.begin({}); return 'k0';
  }, { step: (r) => { if (r.bool('cond')) return undefined; r.cancel('.'); return 'no'; } }),
  branch('do', 'Tun', 'Führt einen Baustein aus und wartet, bis er fertig ist', (r, _again, port) => { if (port === 'in') { r.mem.busy = true; return 'go'; } if (!r.mem.busy) return undefined; r.mem.busy = false; return port === 'failed' ? 'no' : 'ok'; }),
  branch('cond', 'Nur wenn', 'Klappt, wenn die Bedingung gilt', (r, _again, port) => { if (port !== 'in') return port; if (!r.bool('cond')) return 'no'; return r.values.kids ? 'k0' : 'ok'; }),
  branch('wait', 'Warten', 'Wartet so viele Sekunden', (r) => { r.later(Number(r.values.n ?? 1), 'ok'); return undefined; }),
];
export default { order: 9, nodes, groups: { tree: 'Verhaltensbaum' } } satisfies NodePack;
