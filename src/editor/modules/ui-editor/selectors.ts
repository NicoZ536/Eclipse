/** Findet zu einem Element der Spieloberfläche Merkmale, die einen Neuaufbau überdauern. Rechnet auf einer schlichten Beschreibung, damit es ohne Browser prüfbar ist. */
export interface Rung { tag: string; /** alle Klassen */ classes: string[]; /** Fenster, Bildschirm oder Gespräch */ data: Record<string, string>; /** Platz unter den Geschwistern ab 1 */ nth: number; of: number }
/** Klassen, die einen Zustand zeigen statt einer Art. Dazu kommt, was der Editor im laufenden Spiel wechseln sieht. */
const STATE = new Set(['on', 'off', 'up', 'out', 'in', 'open', 'none', 'low', 'full', 'edge', 'ready', 'busy', 'active', 'selected', 'picked', 'sel', 'cur', 'now', 'done', 'new', 'dead', 'dim', 'lit', 'hot', 'cold', 'near', 'far', 'hidden', 'shown', 'calm', 'naming', 'titled', 'saying', 'bad', 'good', 'held', 'act', 'over', 'ov', 'ov-u', 'ov-d', 'ov-l', 'ov-r', 'locked', 'empty', 'phone', 'port', 'land', 'tight', 'touch', 'mouse', 'gamepad', 'in-game', 'resting', 'asked', 'chatting', 'petting', 'aboard', 'cooling', 'pulse', 'flash', 'gone', 'late', 'fresh', 'has-boss', 'cinema']);
export const isState = (c: string, seen?: ReadonlySet<string>): boolean => STATE.has(c) || !!seen?.has(c) || /^(is|has|toasts|hud)-/.test(c) && c !== 'hud-menu' && !/^hud-(tl|tr|tc|world|btn|fate|mp|ping|party)$/.test(c);
const esc = (s: string) => s.replace(/[^\w-]/g, (c) => `\\${c}`), quote = (v: string) => v.replace(/["\\]/g, '\\$&');
const marks = ['panel', 'screen', 'dialog', 'pack'];
/** Merkmal eines einzelnen Elements: Art der Klasse, notfalls der Name des Elements */
export function base(r: Rung, seen?: ReadonlySet<string>): string { const mark = marks.find((m) => r.data[m]); if (mark) return `[data-${mark}="${quote(r.data[mark]!)}"]`; const l = r.classes.filter((c) => !isState(c, seen) && /^[A-Za-z_-][\w-]*$/.test(c)); return l.length ? `.${l.slice(0, 3).map(esc).join('.')}` : r.tag; }
const strong = (s: string) => s.startsWith('.') || s.startsWith('[');
export type Reach = 'one' | 'here' | 'all';
export interface Choice { reach: Reach; sel: string; count: number }
/**
 * Wege, eine Regel zu fassen: nur dieses Element, alle gleichen in diesem Fenster, alle gleichen überhaupt.
 * `path` läuft vom Element (0) bis unter die Wurzel; `count` sagt, wie viele Stellen ein Ausdruck gerade trifft.
 */
export function choices(path: Rung[], count: (sel: string) => number, seen?: ReadonlySet<string>): Choice[] {
  const self = path[0]; if (!self) return []; const own = base(self, seen), parentAt = path.findIndex((r, i) => i > 0 && strong(base(r, seen))), general = strong(own) ? own : parentAt > 0 ? `${base(path[parentAt]!, seen)} ${own}` : own;
  // Nur dieses: vom Element nach oben, bis der Ausdruck eindeutig ist; Lage nur, wo Geschwister gleich aussehen
  const step = (r: Rung, exact: boolean) => base(r, seen) + (exact && r.of > 1 ? `:nth-child(${r.nth})` : ''); let one = step(self, false); if (count(one) !== 1) { one = step(self, true); for (let i = 1; i < path.length && count(one) !== 1; i++) { const r = path[i]!, loose = step(r, false), tight = step(r, true); one = `${count(`${loose} > ${one}`) === 1 || loose === tight ? loose : tight} > ${one}`; } }
  const out: Choice[] = [{ reach: 'one', sel: one, count: count(one) }], frame = path.find((r, i) => i > 0 && marks.some((m) => r.data[m])), here = frame ? `${base(frame, seen)} ${general.startsWith(base(frame, seen)) ? own : general}` : ''; if (here && count(here) > 1) out.push({ reach: 'here', sel: here, count: count(here) }); const all = count(general); if (all > (out[1]?.count ?? 1)) out.push({ reach: 'all', sel: general, count: all }); return out;
}
/** Passt eine Regel nur auf dieses eine? */ export const reachLabel = (c: Choice): string => (c.reach === 'one' ? 'nur dieses' : c.reach === 'here' ? `gleiche hier (${c.count})` : `alle gleichen (${c.count})`);
