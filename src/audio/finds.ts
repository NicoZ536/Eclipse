import type { Rarity } from '../contracts/ids';
import type { Pickup } from '../contracts/sim';
import { PRIO, type Cue, type Desk, type Scene } from './desk';
import type { DuckName } from './ducking';
import { BURST, HARVEST, chestSound } from './worldCues';

/** Fund und Truhe (docs/SOUNDDESIGN.md, 7.5): Der große Augenblick ist der Fund, nicht das Aufheben. */
interface Drop { sound: Cue; duck?: DuckName; /** Stille davor in s */ hush?: number }
const drop = (name: string, prio: Cue['prio'], o: Partial<Cue> = {}): Cue => ({ name, bus: 'world', prio, limits: [], ...o });
/** Legendäres und Mythisches laufen über die Oberfläche: Die eigene Absenkung träfe sie sonst mit. */
export const DROPS: Record<Rarity, Drop> = {
  common: { sound: drop('drop_common', PRIO.back) }, uncommon: { sound: drop('drop_common', PRIO.back, { rate: 1.15 }) }, rare: { sound: drop('drop_rare', PRIO.normal, { fallback: 'item_rare' }) }, epic: { sound: drop('drop_epic', PRIO.own, { fallback: 'item_epic', far: true }) },
  legendary: { sound: drop('drop_legendary', PRIO.key, { bus: 'ui', send: 0.8, fallback: 'legendary', far: true }), duck: 'legendary' }, mythic: { sound: drop('drop_mythic', PRIO.key, { bus: 'ui', send: 0.8, fallback: 'item_mythic', far: true }), duck: 'mythic', hush: 0.35 },
};
const RANK: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']; /** höchstens so viel Gewöhnliches je Schwung, höchstens so viele Klänge */ const PLAIN = 3, MOST = 7;
/** Abstand zweier Funde in s */ const STEP = [0.06, 0.09] as const; /** Älteres lag schon da: Beitritt, Wiederverbindung, verlorene Pakete */ const FRESH = 1; /** nach dem Aufbrechen der Truhe in s */ const AFTER = BURST + 0.12;
/** Ab hier liegt bereit, was die Nähe verspricht, in m */ const NEAR = 14;

export class Finds {
  private seen: Set<number> | null = null; private opened = -99; private creaks = false; private held = 0; private busy = 0; private next = 0;
  reset() { this.seen = null; this.opened = -99; this.creaks = false; this.held = this.busy = this.next = 0; }
  chestOpened(now: number) { this.opened = now; }
  update(s: Scene, desk: Desk) { this.drops(s, desk); this.creak(s, desk); if ((s.now ?? 0) >= this.next) { this.next = (s.now ?? 0) + 0.5; this.prepare(s, desk); } }

  private drops(s: Scene, desk: Desk) {
    const list = s.g.state.pickups ?? [], me = s.g.localId, first = !this.seen; this.seen ??= new Set(); let fresh: Pickup[] | null = null;
    for (const p of list) if (!this.seen.has(p.id)) { this.seen.add(p.id); if (!first && p.t <= FRESH && p.kind === 'item' && p.item && (p.ownerId === 0 || p.ownerId === me)) (fresh ??= []).push(p); }
    if (this.seen.size > list.length + 400) this.seen = new Set(list.map((p) => p.id)); if (!fresh || s.g.state.run.phase === 'failed') return;
    const rank = (p: Pickup) => RANK.indexOf(p.item!.rarity); fresh.sort((a, b) => rank(a) - rank(b)); const plain = fresh.filter((p) => rank(p) < 2), rare = fresh.filter((p) => rank(p) >= 2), out = [...plain.slice(-PLAIN), ...rare].slice(-MOST), now = s.now ?? 0;
    let at = Math.max(now, this.busy, this.opened + AFTER); const best = out.at(-1)!;
    for (const p of out) {
      const d = DROPS[p.item!.rarity]; if (p === best && d.duck) { desk.duck.trigger(d.duck, undefined, at - now); at += d.hush ?? 0; }
      desk.play({ ...d.sound, at: { x: p.x, z: p.z }, when: at - now }); at += STEP[0] + Math.random() * (STEP[1] - STEP[0]);
    }
    this.busy = at;
  }
  /** Das Schloss ächzt, solange jemand hält; beim Loslassen bricht es in 40 ms ab. */
  private creak(s: Scene, desk: Desk) {
    let held: { x: number; z: number; progress: number } | null = null; for (const i of s.g.state.interactables ?? []) if (i.kind === 'chest' && i.state === 0 && i.progress > (held?.progress ?? 0)) held = i; const p = held?.progress ?? 0;
    if (held && p > this.held && !this.creaks) { this.creaks = true; desk.play({ name: 'chest_creak', bus: 'world', prio: PRIO.own, at: { x: held.x, z: held.z }, id: 'creak' }); }
    else if (this.creaks && p < this.held) { this.creaks = false; if (s.now - this.opened > 0.2) desk.stop?.('creak', 0.04); } this.held = p;
  }
  /** Was gleich gebraucht wird, holt der Weg dorthin. */
  private prepare(s: Scene, desk: Desk) {
    const me = s.me; if (!me || !desk.ready) return; const want = (...n: string[]) => { for (const x of n) desk.ready!(x); };
    for (const i of s.g.state.interactables ?? []) {
      if (i.state >= 2 || Math.abs(i.x - me.x) > NEAR || Math.abs(i.z - me.z) > NEAR) continue; const ev = i.data?.event as string | undefined;
      if (i.kind === 'chest') want('chest_creak', 'chest_burst', chestSound(i.data?.tier ?? 1), 'drop_epic', 'drop_legendary', 'drop_mythic'); else if (i.kind === 'resource') want(HARVEST[s.g.state.spec.regionId]); else if (i.kind === 'breakable') want(i.data?.look === 'barrel' ? 'break_barrel' : 'break_urn');
      else if (i.kind === 'lore' || i.kind === 'sealed_gate') want('lore_read'); else if (i.kind === 'lever') want('lever', 'rune_on', 'rune_fail'); else if (i.kind === 'rune_plate') want('rune_on', 'rune_off'); else if (i.kind === 'campfire') want('campfire_rest'); if (ev) want(...EVENT_SOUNDS[ev] ?? []);
    }
  }
}
/** Klänge je Ereignis, geholt beim Näherkommen */
const EVENT_SOUNDS: Record<string, string[]> = {
  prolog_well: ['well_drop'], cursed_shrine: ['curse_bind'], soul_scales: ['scales_tip'], whisper_obelisk: ['rune_on', 'rune_fail'], bone_dice: ['dice'], bottomless_well: ['well_drop'], memorial_fire: ['campfire_rest'], will_o_wisp: ['soul_release', 'blood_rite'], glowing_link: ['chain_break'], echo_of_two: ['campfire_rest'],
  lost_soul: ['soul_release', 'blood_rite'], caged_messenger: ['soul_release'], blood_altar: ['blood_rite'], empty_mirror: ['mirror_break'], open_rift: ['rift_close'],
};
