import { bodyOf } from './wardens';
import './standIns';
import type { BossId, RegionId } from '../contracts/ids';
import { Regions } from '../sim/registry';
import { PRIO, type Desk, type Point, type Scene } from './desk';
import { MANIFEST } from './manifest';
import { eclipseShare, type Layer } from './mood';
import { byKin } from './wardens';

/** Zufallsklänge, Wetter, Raumzeichen und Finsternis (docs/SOUNDDESIGN.md, 7.1 und 7.2). Alle Zeiten in s, alle Entfernungen in m. */
type Range = readonly [from: number, to: number];
export const PACE: Record<RegionId, { near: Range; mid: Range; far: Range; /** Tonhöhe der Böe */ gust: number }> = {
  hub: { near: [9, 20], mid: [12, 30], far: [40, 90], gust: 1 }, woods: { near: [5, 14], mid: [10, 25], far: [35, 80], gust: 0.95 }, valtheris: { near: [7, 18], mid: [12, 28], far: [50, 110], gust: 1.08 },
  sanctum: { near: [2, 7], mid: [12, 26], far: [40, 90], gust: 0.85 }, ashlands: { near: [4, 12], mid: [9, 22], far: [35, 70], gust: 1.15 }, citadel: { near: [6, 16], mid: [14, 30], far: [45, 100], gust: 0.8 }, frostcrown: { near: [8, 20], mid: [12, 28], far: [40, 90], gust: 1.12 },
  lightsands: { near: [9, 22], mid: [13, 30], far: [45, 100], gust: 1.04 }, skychain: { near: [7, 18], mid: [12, 28], far: [45, 100], gust: 1.2 }, mistsea: { near: [3, 9], mid: [12, 28], far: [40, 90], gust: 0.95 }, morningland: { near: [4, 12], mid: [9, 22], far: [35, 80], gust: 0.8 }, undercity: { near: [7, 18], mid: [14, 30], far: [50, 100], gust: 0.4 },
};
const DISTANCE = { near: [4, 9], mid: [12, 20], far: [28, 45] } as const;
/** Raumzeichen nach dem Namen des Ortes; je Raum alle 20–50 s höchstens eines */
export const SIGNS: readonly [room: RegExp, name: string][] = [
  [/Glocken/, 'sig_bell_dead'], [/Kai der|Anleger|Alter Steg/, 'sig_boat'], [/Himmelswal|Brustkorb|Riesenrippe/, 'sig_bones'], [/Uhrwerk|Sternwarte/, 'sig_clock'], [/Kalten Essen|Große Esse|Stillen Hämmer/, 'sig_forge_dead'],
  [/[Ww]eiher/, 'sig_frogs'], [/Schweigende Dorf|Weiler|Schenke|^Haus /, 'sig_house'], [/Bibliothek|Skriptorium/, 'sig_pages'], [/Rabenturm|Richtplatz|Schlachtfeld/, 'sig_ravens'], [/Stimmen|Nachhall/, 'sig_whisper'],
];
export const signOf = (room: string): string | null => SIGNS.find(([r]) => r.test(room))?.[1] ?? null;
const FAR_BOSS: Record<BossId, string> = { house_steward: 'far_fallen_guardian', cloth_weaver: 'far_drowned_oracle', hollow_stag: 'far_hollow_stag', fallen_guardian: 'far_fallen_guardian', drowned_oracle: 'far_drowned_oracle', ash_tyrant: 'far_ash_tyrant', eclipse_heart: 'far_eclipse_heart', frost_nurse: 'far_drowned_oracle', snow_warden: 'far_fallen_guardian', light_keeper: 'far_drowned_oracle', chain_marshal: 'far_fallen_guardian', councilman: 'far_fallen_guardian', town_crier: 'far_fallen_guardian', ...byKin((k) => `far_${k}`) };
export const SC: Record<RegionId, Record<'near' | 'mid' | 'far', string>> = {
  hub: { near: 'sc_hub_near', mid: 'sc_hub_mid', far: 'sc_hub_far' }, woods: { near: 'sc_woods_near', mid: 'sc_woods_mid', far: 'sc_woods_far' }, valtheris: { near: 'sc_valtheris_near', mid: 'sc_valtheris_mid', far: 'sc_valtheris_far' },
  sanctum: { near: 'sc_sanctum_near', mid: 'sc_sanctum_mid', far: 'sc_sanctum_far' }, ashlands: { near: 'sc_ashlands_near', mid: 'sc_ashlands_mid', far: 'sc_ashlands_far' }, citadel: { near: 'sc_citadel_near', mid: 'sc_citadel_mid', far: 'sc_citadel_far' },
  skychain: { near: 'sc_skychain_near', mid: 'sc_skychain_mid', far: 'sc_skychain_far' },
  undercity: { near: 'sc_undercity_near', mid: 'sc_undercity_mid', far: 'sc_undercity_far' }, // vorerst Stellvertreter (standIns.ts)
  frostcrown: { near: 'sc_frostcrown_near', mid: 'sc_frostcrown_mid', far: 'sc_frostcrown_far' }, lightsands: { near: 'sc_lightsands_near', mid: 'sc_lightsands_mid', far: 'sc_lightsands_far' }, morningland: { near: 'sc_morningland_near', mid: 'sc_morningland_mid', far: 'sc_morningland_far' }, // vorerst Stellvertreter (standIns.ts)
  mistsea: { near: 'sc_mistsea_near', mid: 'sc_mistsea_mid', far: 'sc_mistsea_far' }, // ebenso
};
/** Gefahr: Tropfen im Heiligtum werden schneller statt zu verstummen */ const DRIP: Range = [1.2, 3];
/** Abstand zweier Einzelklänge */ const GAP = 0.9; /** So lange vor dem Einsatz wird die nächste Fassung geholt */ const AHEAD = 9; /** Prüftakt */ const TICK = 0.2;
const WARY = 0.1, FIGHT = 0.35, DUSK = 0.6; /** unter so viel m zur Arena nur noch der Grund, darunter ausgedünnt */ const HUSH = 20, THIN = 40;
/** Böe: Länge, Zuschlag auf Grund und Feuer in dB */ export const GUST = { s: 3.2, bed: 3, fire: 2 }; /** Zitadelle: Die Leere hält bei Gefahr den Atem an. */ const HELD = -4;
const between = ([a, b]: Range) => a + Math.random() * (b - a), toDb = (g: number) => 20 * Math.log10(Math.max(1e-3, g));

type Key = 'near' | 'mid' | 'far' | 'gust' | 'ember' | 'thunder' | 'sign' | 'boss';
interface Slot { due: number; /** nächste Fassung */ take: number; name: string }
interface Plan { name: string; every: Range; layer: Layer; at: Point | null; db: number; rate: number; send: number; reverse?: boolean }

/** Würfelt aus, was in der Welt zu hören ist. Nie zweimal dieselbe Datei hintereinander; bei Gefahr schweigt das Nahe zuerst. */
export class Scatter {
  private slots = new Map<Key, Slot>(); private next = 0; private free = 0; /** zuletzt gespielte Datei */ private last = ''; private recent = new Map<string, number>(); private wind = -99; private bed = 0; private dark: { t: number; e: number }[] = []; private shifted = -99; private room = -1; private tense = false; private fought = false;
  /** Zuschlag auf Feuer in dB, solange die Böe weht */ gust = 0;
  reset() { this.slots.clear(); this.next = this.free = 0; this.last = ''; this.recent.clear(); this.wind = this.shifted = -99; this.dark = []; this.room = -1; this.tense = this.fought = false; this.gust = this.bed = 0; }

  update(s: Scene, desk: Desk) {
    const region = s.g.state.spec.regionId; if (!s.me || !s.mood?.level || !PACE[region]) return; const { now } = s;
    const w = (now - this.wind) / GUST.s, swell = w > 0 && w < 1 ? Math.sin(Math.PI * w) ** 2 : 0; this.gust = GUST.fire * swell;
    const held = region === 'citadel' && s.danger >= WARY ? HELD : 0; this.bed += (held - this.bed) * Math.min(1, s.dt / 0.8); s.mood.bedDb = this.bed + GUST.bed * swell;
    this.loops(s, desk, region); this.hush(s, desk, region); if (now < this.next) return; this.next = now + TICK; this.dusk(s, desk);
    if (s.roomIndex !== this.room) { this.room = s.roomIndex; this.slots.delete('sign'); }
    for (const k of ['near', 'mid', 'far', 'gust', 'ember', 'thunder', 'sign', 'boss'] as const) this.turn(k, s, desk, region);
  }
  /** Regen und Finsternis laufen durch */
  private loops(s: Scene, desk: Desk, region: RegionId) {
    const { level } = s.mood; if (Regions.find(region)?.weather === 'rain' && level.bed > 0.05) { const roof = s.room === 'wasserhalle' || s.room === 'kammer' || s.room === 'halle'; desk.loop('rain', { name: roof ? 'wx_rain_roof' : 'wx_rain_stone', bus: 'air', db: toDb(level.bed), send: 0.2 }); }
    const e = eclipseShare(s.eclipse); if (e > 0.03) desk.loop('eclipse', { name: 'eclipse_bed', bus: 'air', db: toDb(e), send: 0.3 });
  }
  /** Was gerade klingt, bricht bei Gefahr ab: Nahes in 0,3 s, im Kampf auch Mittleres und Fernes. */
  private hush(s: Scene, desk: Desk, region: RegionId) {
    const tense = s.mood.level.near < 1 && s.danger >= WARY, fought = s.danger >= FIGHT || !!s.boss;
    if (tense && !this.tense) { if (region !== 'sanctum') desk.stop?.('near', 0.3); else { const n = this.slots.get('near'); if (n) n.due = Math.min(n.due, s.now + between(DRIP)); } } if (fought && !this.fought) for (const k of ['near', 'mid', 'far', 'sign', 'boss']) desk.stop?.(k, 0.6);
    this.tense = tense; this.fought = fought;
  }
  /** Die Welt verdunkelt sich hörbar einen Schritt: +0,15 in 3 s oder über 0,5 und 0,8. */
  private dusk(s: Scene, desk: Desk) {
    const { now, eclipse: e } = s, before = this.dark.at(-1)?.e ?? e; this.dark.push({ t: now, e }); while (this.dark[0]!.t < now - 3) this.dark.shift();
    if (now - this.shifted > 8 && (e - this.dark[0]!.e >= 0.15 || [0.5, 0.8].some((x) => before < x && e >= x))) { this.shifted = now; desk.play({ name: 'eclipse_shift', bus: 'world', prio: PRIO.own, send: 0.6 }); }
  }

  private turn(k: Key, s: Scene, desk: Desk, region: RegionId) {
    const p = this.plan(k, s, region), { now } = s; let slot = this.slots.get(k); if (!p) { if (slot) this.slots.delete(k); return; }
    if (!slot || slot.name !== p.name) { slot = { name: p.name, due: now + between(p.every) * (slot || k === 'sign' ? 0.4 : 0.7), take: this.take(p.name) }; this.slots.set(k, slot); }
    if (now < slot.due - AHEAD) return; const ready = desk.ready?.(slot.name, slot.take) ?? true; if (now < slot.due) return;
    const share = s.mood.level[p.layer], file = MANIFEST.sfx[p.name]?.[slot.take] ?? '';
    if (share < 0.05 || !ready || now < this.free) { slot.due = now + 0.4 + Math.random(); return; }
    if (file === this.last) { slot.take = this.take(p.name); slot.due = now + between([2, 6]); return; } // Einzeldatei ohne anderen Klang dazwischen: warten
    desk.play({ name: p.name, bus: 'air', prio: k === 'boss' ? PRIO.normal : PRIO.back, at: p.at ?? undefined, level: 'ear', db: p.db + toDb(share), rate: p.rate * (0.98 + Math.random() * 0.04), send: p.send, take: slot.take, reverse: p.reverse, limits: [], id: k });
    if (k === 'gust') this.wind = now; this.last = file; this.recent.set(p.name, slot.take); this.free = now + GAP; slot.take = this.take(p.name); slot.due = now + between(p.every);
  }
  /** Eine Fassung, die nicht zuletzt dran war */
  private take(name: string): number { const n = MANIFEST.sfx[name]?.length ?? 1, last = this.recent.get(name); if (n < 2) return 0; if (last === undefined) return Math.floor(Math.random() * n); return (last + 1 + Math.floor(Math.random() * (n - 1))) % n; }

  /** Was an diesem Ort jetzt an der Reihe wäre; null = hier nicht */
  private plan(k: Key, s: Scene, region: RegionId): Plan | null {
    const me = s.me!, pace = PACE[region], dusk = s.eclipse > DUSK, danger = s.danger >= WARY, arena = s.g.state.run.bossDown ? null : s.g.map?.arena, away = arena ? Math.hypot(arena.x - me.x, arena.z - me.z) : 99;
    if (k !== 'gust' && k !== 'thunder' && k !== 'ember' && away < HUSH) return null; const thin = away < THIN ? 2 : 1, slow = (r: Range, f: number): Range => [r[0] * f, r[1] * f], around = (r: Range) => { const a = Math.random() * Math.PI * 2, d = between(r); return { x: me.x + Math.sin(a) * d, z: me.z + Math.cos(a) * d }; };
    const base = { at: null, db: 0, rate: 1, send: 0.6 };
    switch (k) {
      case 'near': if (dusk && region === 'ashlands') return null; return region === 'sanctum' ? { ...base, name: SC[region].near, every: danger ? DRIP : slow(pace.near, thin), layer: 'bed', at: around(DISTANCE.near) } : { ...base, name: SC[region].near, every: slow(pace.near, thin), layer: 'near', at: around(DISTANCE.near), reverse: dusk && (region === 'woods' || region === 'citadel') };
      case 'mid': if (dusk && region === 'ashlands') return null; return { ...base, name: SC[region].mid, every: slow(pace.mid, thin * (danger && region === 'ashlands' ? 0.5 : 1)), layer: 'mid', at: around(DISTANCE.mid), send: 1 };
      case 'far': return { ...base, name: SC[region].far, every: slow(pace.far, thin * (dusk && region === 'valtheris' ? 0.5 : 1)), layer: 'far', at: around(DISTANCE.far), send: 1.2, rate: dusk && region === 'valtheris' ? 0.8 : 1, db: dusk && region === 'sanctum' ? 4 : 0 };
      case 'gust': { const inside = s.room === 'halle' || s.room === 'kammer' || s.room === 'wasserhalle'; return { ...base, name: 'wx_gust', every: [12, 35], layer: 'bed', at: around(DISTANCE.mid), rate: pace.gust, db: inside ? -6 : 0, send: 0.2 }; }
      case 'ember': return region === 'ashlands' ? { ...base, name: 'wx_ember_gust', every: [10, 25], layer: 'bed', at: around(DISTANCE.near), send: 0.2 } : null;
      case 'thunder': return region === 'sanctum' || region === 'ashlands' ? { ...base, name: 'wx_thunder_far', every: s.eclipse > 0.5 ? [45, 70] : [45, 110], layer: 'far', at: around(DISTANCE.far), send: 1 } : null;
      case 'sign': { const room = s.g.map?.rooms?.[s.roomIndex], name = (room && signOf(room.name)) ?? (dusk ? 'sig_whisper' : null); if (!name || (name === 'sig_frogs' && s.danger >= 0.05)) return null; const off = room && Math.hypot(room.x - me.x, room.z - me.z) > 4; return { ...base, name, every: [20, 50], layer: 'mid', at: off ? { x: room.x, z: room.z } : around(DISTANCE.near), send: 1 }; }
      case 'boss': { const boss = Regions.find(region)?.boss; if (!boss || !arena || s.boss) return null; const n = this.seals(s); return n ? { ...base, name: FAR_BOSS[bodyOf(boss)], every: slow(n > 1 ? [30, 60] : [60, 100], thin), layer: 'far', at: { x: arena.x, z: arena.z }, send: 1.2 } : null; }
    }
  }
  /** gebrochene Siegel */ private seals(s: Scene) { let n = 0; for (const r of s.g.map?.rooms ?? []) if (r.tags.includes('key') && s.g.state.run.cleared.includes(r.id)) n++; return n; }
}
