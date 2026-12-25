import type { Interactable } from '../contracts/sim';
import { PRIO, type Desk, type Scene } from './desk';

/** Kuschel und Gizmo, nach eigenen Aufnahmen: Rufe und Schnurren, jeder Laut an seinem Kater. Wann sie rufen, sagt sim/world/cats.ts; wer schnurrt, schnurrt weiter, solange man bei ihm bleibt. */
interface Voice { /** Rufe in der Reihenfolge der Simulation: Klang und Fassung */ calls: readonly (readonly [name: string, take: number])[]; hum: string; purr: string; /** hellere Fassung für kleine Lautsprecher */ small: string; /** Ausgleich des kurzen Schnurrens dort in dB: Tiefes geht verloren, Hohes nicht */ lift: number }
const VOICE: Record<'kuschel' | 'gizmo', Voice> = {
  kuschel: { calls: [['cat_meow_kuschel', 0], ['cat_meow_kuschel', 1], ['cat_meow_kuschel', 2]], hum: 'cat_hum_kuschel', purr: 'cat_purr_kuschel', small: 'cat_purr_kuschel_small', lift: 4 },
  // Gizmo schnurrt immer leiser als Kuschel, und sein drittes Miau ist ein leises (Pegel: tools/audio/listen/welt.json)
  gizmo: { calls: [['cat_meow_gizmo', 0], ['cat_meow_gizmo', 1], ['cat_mew_gizmo', 0]], hum: 'cat_hum_gizmo', purr: 'cat_purr_gizmo', small: 'cat_purr_gizmo', lift: 0 },
};
/** Liegt in der Zuflucht bereit: Damit begrüßen sie Heimkehrer. Das Schnurren kommt erst, wenn man zu ihnen geht. */ export const CAT_SOUNDS = ['cat_meow_kuschel', 'cat_meow_gizmo'];
/** Ab hier wird geladen, was man gleich hört, in m */ const AHEAD = 12, /** Hörweite des Schnurrens in m */ RANGE = 9, /** s, bis es da ist und bis es verklingt */ RISE = 0.45, FALL = 0.9, /** leiser geht unter */ LEAST = 0.03, /** Schnurren unter dem eigenen Ruf, dB */ UNDER = -8;
/** Fehlt die Aufnahme noch, wartet der Ruf höchstens so lange, s: Danach passte er nicht mehr zum Maul */ const PATIENCE = 0.35;
/** Kurz aufschnurren, wenn er jemanden anblinzelt: so nah, höchstens alle … s */ const FOND = 3.6, AGAIN = 16;

interface One { say: number; act: string; purr: number; hum: number; /** Der Ruf dauert bis dahin; er wartet noch bis dahin auf seine Aufnahme */ cries: number; due: number }
export class Cats {
  private all = new Map<number, One>(); private next = 0;
  reset() { this.all.clear(); this.next = 0; }
  update(s: Scene, desk: Desk) { if (s.g.map?.regionId !== 'hub') return; const look = s.now >= this.next; if (look) this.next = s.now + 0.5;
    for (const i of s.g.state.interactables ?? []) if (i.kind === 'cat' && i.data.cat) { this.one(i, s, desk); if (look && s.me && Math.hypot(s.me.x - i.x, s.me.z - i.z) < AHEAD) this.prepare(VOICE[i.data.cat as keyof typeof VOICE], !!s.speaker, desk); }
  }
  private prepare(v: Voice, speaker: boolean, desk: Desk) { desk.ready?.(speaker ? v.small : v.purr); desk.ready?.(v.hum); for (const [name, take] of v.calls) desk.ready?.(name, take); }
  private one(i: Interactable, s: Scene, desk: Desk) {
    const d = i.data, v = VOICE[d.cat as keyof typeof VOICE], say = Number(d.say) || 0, act = String(d.act ?? ''); let o = this.all.get(i.id); if (!v) return; if (!o) this.all.set(i.id, (o = { say, act, purr: 0, hum: 0, cries: 0, due: 0 }));
    if (say !== o.say) { o.say = say; o.cries = s.now + (Number(d.cry) || 0); o.due = s.now + PATIENCE; }
    if (o.due) { const [name, take] = v.calls[Number(d.take)] ?? v.calls[0]!; if (s.now > o.due) o.due = 0; else if (desk.ready?.(name, take) ?? true) { o.due = 0; desk.play({ name, take, bus: 'world', prio: PRIO.own, at: { x: i.x, z: i.z }, send: 0.35, limits: [] }); } }
    const want = Number(d.purr) || 0; o.purr += (want - o.purr) * (1 - Math.exp(-s.dt / (want > o.purr ? RISE : FALL)));
    if (act !== o.act) { o.act = act; if (act === 'blink' && !want && o.purr < LEAST && s.now >= o.hum && s.me && Math.hypot(s.me.x - i.x, s.me.z - i.z) < FOND) { o.hum = s.now + AGAIN; desk.play({ name: v.hum, bus: 'world', prio: PRIO.normal, at: { x: i.x, z: i.z }, db: s.speaker ? v.lift : 0, send: 0.1, limits: [] }); } }
    if (o.purr > LEAST) desk.loop(`cat:${d.cat}`, { name: s.speaker ? v.small : v.purr, bus: 'world', at: { x: i.x, z: i.z }, db: 20 * Math.log10(o.purr) + (s.now < o.cries ? UNDER : 0), range: RANGE, send: 0.1 });
  }
}
