import type { GameSession } from '../contracts/app';
import type { Actor, Interactable, QuestState, SimEvent } from '../contracts/sim';
import { questText } from '../data/chapters';
import { PRIO, type Cue, type Desk, type Point, type Scene } from './desk';
import { PROP_SOUND } from './sources';

/**
 * Klang der Aufträge (data/quests): Lasten, Karren, Feuer, Portal und Schloss, Risse und der Schützling. Alles klingt an seinem Ort.
 * Fast alles steht nur im Zustand: Er wird hier an der Flanke gelesen, damit es auch der Koop-Gast hört. Wer später dazukommt, findet Fertiges still vor.
 */
/** Was gehalten wird: ein Feuer, das Portal am Marktplatz oder das letzte Schloss der Zitadelle */ export type Site = 'fire' | 'portal' | 'lock';
type Step = [name: string, db?: number, rate?: number, when?: number];
interface Voice { /** wird entzündet oder geöffnet */ rise: Step[]; /** nachgelegt */ feed: Step[]; /** fällt aus */ fall: Step[]; /** solange es steht: Klang, dB und Rate bei leerem und vollem Leben */ loop: [name: string, low: number, high: number, slow: number, fast: number]; /** kurz vor dem Ende */ warn: Step; /** mit jeder Welle ein Stück weiter */ wave?: Step[] }
export const SITES: Record<Site, Voice> = {
  fire: { rise: [['qu_fire_up']], feed: [['qu_log'], ['qu_fire_up', -6, 1.2, 0.18]], fall: [['qu_fire_out']], loop: ['em_fire', -2, 6, 0.84, 1.06], warn: ['steam_hiss', 4, 0.86] },
  portal: { rise: [['portal_build']], feed: [['qu_crystal_in']], fall: [['qu_portal_out']], loop: ['em_portal', -2, 6, 0.8, 1.06], warn: ['rune_fail', 3, 1.12] },
  lock: { rise: [['qu_crystal_in', 0, 0.8], ['qu_lock_turn', 0, 1, 0.35]], feed: [['qu_crystal_in', -3, 0.7], ['qu_fire_up', -8, 1.3, 0.1]], fall: [['rune_fail', 2, 0.8], ['gate_portcullis_close', -2, 0.8, 0.12]], loop: ['em_obelisk', 2, 8, 0.84, 1.04], warn: ['rune_fail', 3, 0.84], wave: [['qu_lock_turn', -1]] },
};
/** Einsammeln für das Feuer, nach dem Ding */ const TAKE: Record<string, Step[]> = { crystal_blue: [['harvest_pearl', 2, 0.9]], crystal_violet: [['harvest_pearl', 2, 0.8]], rune_stone: [['qu_crystal_in', -1, 0.9]] }, WOOD: Step[] = [['qu_log', -1, 1.1], ['harvest_wood', -4, 0.92, 0.1]];
/** Unter diesem Anteil droht es auszugehen; ab dem zweiten ist es wieder sicher; so oft mahnt es, s */ const LOW = 0.3, SAFE = 0.42, WARN = 4.5;
/** Ruf eines Gestürzten: alle s, je Mal leiser */ const CALL = 4;
/** Getragene Last knarrt je Schritt, s; so schnell muss er dafür gehen */ const CREAK = 0.62, WALK = 1;
/** Verliert der Schützling so viel auf einmal, stöhnt er; höchstens so oft, s */ const PAIN = 0.035, ACHE = 3.5; /** Aufatmen nach getaner Arbeit, s */ const RELIEF = 0.7;
/** Hörweiten, m */ const SITE = 30, RIFT = 20, HUM = 14;
const FLAT: never[] = []; /** So lange lässt der Fortschritt dem Klang der Tat den Vortritt, s */ const STEP = 0.35;
/** Finsternis nimmt zu: jede Stufe tiefer */ const DUSK = (d: number): Step => ['eclipse_shift', Math.min(6, 2 + d * 0.6), 1.06 - 0.03 * d];

export const siteOf = (q: Pick<QuestState, 'id' | 'kind'>): Site | null => { if (q.kind !== 'hold') return null; const k = questText(q.id)?.keep; return !k || k.fire ? 'fire' : k.short === 'Portal' ? 'portal' : 'lock'; };
/** Klänge eines Auftrags, damit sie beim ersten Mal bereitliegen */
export function questSounds(q: Pick<QuestState, 'id' | 'kind'> | undefined): string[] {
  if (!q) return []; const site = siteOf(q), v = site && SITES[site], l = v ? [...v.rise, ...v.feed, ...v.fall, v.warn, ...(v.wave ?? []), ...WOOD, ...Object.values(TAKE).flat()].map((s) => s[0]).concat(v.loop[0]) : [];
  if (q.kind === 'salvage') l.push('qu_lift', 'qu_drop', 'qu_load', 'ge_strap'); if (q.kind === 'sled') l.push('qu_lift', 'ge_strap', 'fr_storm', 'fr_bowl_on', 'fr_bowl_off', 'fr_snowfall', 'zl_fire'); if (q.kind === 'bell') l.push('qu_lift', 'qu_fall', 'fg_ring'); if (q.kind === 'dawn') l.push('mt_cloth', 'pt_light', 'mo_light'); if (q.kind === 'dark') l.push('qu_rift_tear', 'rift_close', 'em_rift', 'eclipse_shift', 'portal_build'); if (q.kind === 'traces') l.push('qu_trace'); if (q.kind === 'door') l.push('qu_lift'); if (q.kind === 'hunt') l.push('foe_blink'); /* seine Flucht, die Spur, die Peitsche seiner Leute */ if (q.kind === 'captain') l.push('hs_leap', 'lore_read', 'chain_break', 'do_whip'); if (q.kind !== 'boss') l.push('qu_step'); if (q.kind === 'escort') l.push('qu_fall'); if (q.kind === 'light') l.push('li_ping'); return [...new Set(l)];
}
interface Thing extends Point { use: 'feed' | 'help' | 'rise' | 'take' | 'lift' | 'cart' | 'rift' | ''; look: string }

/** In so vielen Schritten hört man einen Spiegel voll werden */ const FIFTHS = 5;
export class Quests {
  private things = new Map<number, Thing>(); private ward: { id: number; who: string; x: number; z: number; share: number; up: boolean } | null = null; private down: { next: number; n: number } | null = null;
  private low = 0; private done = -1; private danger = 0; private over = false; private creak = 0; /** Strecke des Wagens beim letzten Knarren */ private rolled = 0; private ached = -9; private first = true; private relief = 0; private fifth = 0;
  reset() { this.things.clear(); this.ward = this.down = null; this.low = this.danger = this.creak = this.relief = this.fifth = 0; this.done = -1; this.over = false; this.ached = -9; this.first = true; }

  private say(l: readonly Step[], at: Point, desk: Desk, o: Partial<Cue> = {}) { for (const [name, db, rate, when] of l) desk.play({ name, bus: 'world', prio: PRIO.own, at: { x: at.x, z: at.z }, db, rate, when, limits: FLAT, ...o }); }
  private near(p: Point, use: Thing['use'], r = 1.2): Thing | null { for (const t of this.things.values()) if (t.use === use && Math.hypot(t.x - p.x, t.z - p.z) < r) return t; return null; }

  /** @returns wahr, wenn das Ereignis damit erzählt ist */
  handle(e: SimEvent, g: GameSession, desk: Desk): boolean {
    const q = g.state.run?.quest; if (!q) return false; if (this.first) this.learn(g.state.interactables ?? [], q); const site = siteOf(q);
    if (e.type === 'interact' && e.kind === 'quest') {
      const t = this.things.get(e.interactableId); if (!t) return true; if (t.use === 'feed' && site) this.say(SITES[site].feed, t, desk); else if (t.use === 'take') this.say(TAKE[t.look] ?? WOOD, t, desk); else if (t.use === 'lift') this.say([['qu_lift']], t, desk); return true;
    }
    if (e.type === 'room' && e.what === 'wave' && site && SITES[site].wave && this.ward?.up) { this.say(SITES[site].wave!, this.ward, desk, { far: true }); return false; }
    if (e.type !== 'fx') return false;
    switch (e.fx) {
      /* abgesetzt, nicht zerbrochen */ case 'break_crate': if (q.kind !== 'salvage' || e.r !== 1) return false; this.say([['qu_drop']], e, desk); return true;
      case 'cleanse': /* hingekniet und gelesen, kein Lagerfeuer */ if (q.kind === 'traces') { this.say([['qu_trace']], e, desk); return true; } /* das Ziel vor der Tür: mitgenommen, geöffnet, gelöst */ if (q.kind === 'door') { this.say([['qu_lift']], e, desk); return true; } if (!this.near(e, 'cart')) return false; this.say([['qu_load']], e, desk); return true;
      case 'eclipse_burst': if (!this.near(e, 'rift')) return false; this.say([['qu_rift_tear']], e, desk, { prio: PRIO.key, far: true }); return true;
      case 'seal_break': { if (q.kind === 'dark' && this.near(e, 'rift') && e.element === 'arcane') { this.say([['rift_close', 3]], e, desk, { far: true }); return true; } /* Entzünden und Nachlegen klingen schon als solche */ return q.kind === 'hold' && e.element === 'arcane'; }
      /* aufgeholfen */ case 'shrine_bless': if ((q.kind !== 'escort' && q.kind !== 'hold') || e.r !== 2) return false; if (q.kind === 'escort') this.say([['revive', -2]], e, desk); return true;
      case 'ignition': return site === 'fire';
      default: return false;
    }
  }
  private learn(l: readonly Interactable[], q: QuestState) {
    this.things.clear(); for (const i of l) {
      if (i.kind !== 'quest') continue; const d = i.data ?? {}, look = String(d.look ?? '');
      this.things.set(i.id, { x: i.x, z: i.z, look, use: d.help ? 'help' : d.pile ? 'feed' : d.lift || d.sled || d.bell ? 'lift' : d.goal && q.kind === 'salvage' ? 'cart' : q.kind === 'dark' ? 'rift' : q.kind === 'hold' ? (d.n === 2 ? 'rise' : 'take') : '' });
    }
  }
  update(s: Scene, desk: Desk) {
    const { state } = s.g, q = state.run?.quest; if (!q) return; const { interactables: l = [], actors } = state, now = s.now ?? 0, first = this.first; this.learn(l, q); this.first = false; const over = q.complete && q.kind !== 'dark'; /* Ein Teil ist geschafft: derselbe Ton in jeder Auftragsart, mit jedem Teil höher. Den letzten feiert die Musik. */ if (!first && q.kind !== 'boss' && q.done > this.done && !q.complete) desk.play({ name: 'qu_step', bus: 'world', prio: PRIO.own, when: STEP, rate: 0.94 + 0.3 * Math.min(1, q.done / Math.max(1, q.need)), limits: FLAT });
    this.guard(q, actors, l, first, over, now, desk); this.load(q, actors, s, now, desk); this.fill(q, l, s.me ?? undefined, first, desk); if (s.me) { this.hum(q, l, s.me, desk); if (q.kind === 'salvage') this.roll(l, s.me, desk); }
    if (first) { this.danger = q.danger ?? 0; this.done = q.done; this.over = q.complete; return; }
    if ((q.danger ?? 0) > this.danger) { const [name, db, rate] = DUSK(q.danger!); desk.play({ name, bus: 'world', prio: PRIO.key, db, rate, limits: FLAT }); } this.danger = q.danger ?? 0;
    /* Der Begleitete atmet auf: an jedem Ort und am Ziel */ if (q.kind === 'escort' && (q.done > this.done || (q.complete && !this.over))) this.relief = now + RELIEF; this.done = q.done; this.over = q.complete;
    if (this.relief && now >= this.relief) { this.relief = 0; if (this.ward?.up) desk.cry?.(this.ward.who, 'happy', this.ward); }
  }
  /** Licht fangen: Mit jedem Fünftel klingt der Spiegel einen Ton höher; so hört man auch mitten im Kampf, dass das Licht ankommt. */
  private fill(q: QuestState, l: readonly Interactable[], me: Point | undefined, first: boolean, desk: Desk) {
    if (q.glow === undefined) { this.fifth = 0; return; } const n = Math.floor(q.glow * FIFTHS + 1e-6), up = n > this.fifth && !first; this.fifth = n; if (!up) return;
    let best: Interactable | null = null, gap = Infinity; for (const i of l) { if (i.kind !== 'quest' || i.state === 2) continue; const d = me ? Math.hypot(i.x - me.x, i.z - me.z) : 0; if (d < gap) { best = i; gap = d; } } if (best) this.say([['li_ping', 1, 0.8 + n * 0.08]], best, desk, { far: true });
  }
  /** Schützling, Feuer, Portal oder Schloss: entsteht, leidet, fällt und ruft um Hilfe. */
  private guard(q: QuestState, actors: readonly Actor[], l: readonly Interactable[], first: boolean, over: boolean, now: number, desk: Desk) {
    let a: Actor | undefined; for (const x of actors) if (x.defId === 'ward_guest' || x.defId === 'ward_fire' || x.defId === 'ward_site') { a = x; if (!x.dead) break; }
    const site = siteOf(q), w = this.ward, up = !!a && !a.dead, share = a ? Math.min(1, a.hp / Math.max(1, a.stats.maxHp)) : 0;
    if (a && up) {
      if (site && !first && !w?.up) this.say(SITES[site].rise, a, desk, { prio: PRIO.key, far: true });
      if (w?.up && w.id === a.id && !site && w.share - share > PAIN && now - this.ached > ACHE) { this.ached = now; desk.cry?.(w.who, 'hurt', a); }
      if (w) { w.id = a.id; w.who = a.npc ?? w.who; w.x = a.x; w.z = a.z; w.share = share; w.up = true; } else this.ward = { id: a.id, who: a.npc ?? '', x: a.x, z: a.z, share, up: true }; this.down = null;
      if (site) {
        const v = SITES[site], [name, low, high, slow, fast] = v.loop; desk.loop('quest:site', { name, bus: 'world', at: { x: a.x, z: a.z }, range: SITE, db: low + (high - low) * share, rate: slow + (fast - slow) * share, fade: 0.25 });
        if (share < LOW && !over && now >= this.low) { this.low = now + WARN; this.say([v.warn], a, desk, { far: true }); } else if (share > SAFE) this.low = 0;
      } return;
    }
    if (!w) return; if (w.up) { w.up = false; this.low = 0; if (!over && !first) { this.say(site ? SITES[site].fall : [['qu_fall']], w, desk, { prio: PRIO.key, far: true }); this.down = { next: now + 1, n: 0 }; } }
    const d = this.down; if (!d || now < d.next || !l.some((i) => i.kind === 'quest' && i.data?.help)) return; const db = Math.max(-12, -4 * d.n++); d.next = now + CALL;
    if (site) this.say([SITES[site].warn], w, desk, { far: true }); else desk.play({ name: 'down_ally', bus: 'danger', prio: d.n > 1 ? PRIO.normal : PRIO.key, at: { x: w.x, z: w.z }, far: true, db, limits: FLAT });
  }
  /** Wer trägt, dessen Gurte knarren im Schritt. */
  private load(q: QuestState, actors: readonly Actor[], s: Scene, now: number, desk: Desk) {
    const a = q.carrier ? actors.find((x) => x.id === q.carrier) : undefined; if (!a) { this.creak = 0; return; } if (!this.creak) this.creak = now + CREAK; if (now < this.creak || Math.hypot(a.vx, a.vz) < WALK) return; this.creak = now + CREAK;
    const own = a.id === s.me?.id; desk.play({ name: 'ge_strap', bus: own ? 'own' : 'ally', prio: PRIO.back, at: own ? undefined : { x: a.x, z: a.z }, db: own ? 5 : 2, rate: 0.72, limits: FLAT });
  }
  /** Der fahrende Wagen: Alle zwei Meter knarrt das Holz, schneller Trab knarrt öfter. */
  private roll(l: readonly Interactable[], me: Point, desk: Desk) {
    const c = l.find((i) => i.data?.roll !== undefined); if (!c) return; const way = Number(c.data.roll); if (way < this.rolled || way - this.rolled > 30) this.rolled = way; if (way - this.rolled < 2) return; this.rolled = way;
    if (Math.hypot(c.x - me.x, c.z - me.z) < HUM) desk.play({ name: 'ge_strap', bus: 'world', prio: PRIO.back, at: { x: c.x, z: c.z }, db: 4, rate: 0.5 + (Math.round(way) % 3) * 0.05, limits: FLAT });
  }
  /** Ziele klingen wie dieselbe Requisite; ein Riss lauter, solange er offen steht und um ihn gekämpft wird. Je Bild nur die nächsten zwei. */
  private hum(q: QuestState, l: readonly Interactable[], me: Point, desk: Desk) {
    for (let k = 0, past = -1; k < 2; k++) {
      let best: Interactable | null = null, gap = Infinity; for (const i of l) { if (i.kind !== 'quest' || !sounds(i, q)) continue; const d = Math.hypot(i.x - me.x, i.z - me.z); if (d < gap && d < RIFT && i.id !== past) { best = i; gap = d; } } if (!best) return; past = best.id;
      if (best.data.look === 'rift') desk.loop(`quest:${best.id}`, { name: 'em_rift', bus: best.state === 1 ? 'world' : 'air', at: { x: best.x, z: best.z }, range: RIFT, db: best.state === 1 ? 7 : 2, rate: best.state === 1 ? 1.16 : 0.94 });
      else { const [name, db, range, rate] = PROP_SOUND[best.data.look as keyof typeof PROP_SOUND]!; desk.loop(`quest:${best.id}`, { name, bus: 'air', at: { x: best.x, z: best.z }, range: Math.min(HUM, range), db, rate }); }
    }
  }
}
const BURNS = /^(brazier|torch|campfire|candles|lantern)$/;
/** Klingt dieses Ziel gerade? Brennendes erst, wenn es brennt; die Stelle des Haltens hat ihre eigene Stimme. */
function sounds(i: Interactable, q: QuestState): boolean {
  const d = i.data ?? {}, look = d.look as keyof typeof PROP_SOUND; if (look === ('rift' as never)) return i.state < 2; if (!look || !PROP_SOUND[look] || (q.kind === 'hold' && d.n === 2)) return false; return BURNS.test(look) ? !!d.pile || (!!d.lit && i.state === 2) : i.state < 2 || !!d.lit;
}
