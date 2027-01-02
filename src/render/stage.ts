import { figureOf } from '../data/npcs/book';
import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor, FigureLook, SimEvent } from '../contracts/sim';
import { DOOR_IDS, SMITH_IDS, SEA_BOSS_IDS, SOLDIER_IDS, type RegionId } from '../contracts/ids';
import { hypot, lerp, lerpAngle } from '../core/math';
import { turns } from '../core/turns';
import { DOORS } from '../data/doors';
import { boardOpen, captainsOf } from '../data/hunts/captains';
import { HUNTS_READY } from '../data/stages';
import { tunnelsFrom } from '../data/tunnels';
import { Companions, Enemies, Regions, Summons } from '../sim/registry';
import { wardenAhead } from '../sim/world/doors/ahead';
import type { WorldUniforms } from './core/world';
import { modelIdOf } from './environment/objects/npc';
import { speech, spoken } from './figures/anim/stir';
import { closeUp } from './closeup';
import { gazeFor, hear, talk } from './talkcam';
import { buildClose } from './figures/nearby';
import { BARE_FAR, FAR, canBuild, createFigure, draftFigures, figureId, tryPlans, hasModel, hasNpc, npcMeasured, isGuest, lookKey, modelOf, prewarmFigures, releaseModels, shelve, type Figure, wakeModels } from './figures';
import { thinSteps } from './figures/core/lod';
import { slimSteps } from './figures/core/slim';
import { Herd } from './figures/core/herd';
import { GHOST } from './figures/core/stages';
import { shadowGeometry } from './figures/core/shadow';
import { regainSolid } from './figures/core/solid';
import { layDown, wakeSteps } from './core/rest';
import { dropTables, finishSteps, type Steps } from './figures/core/tables';
import { gauge, IDLE_ACTOR, rehearse, survey, type RiggedFigure } from './figures/figure';
import type { FigureModel } from './figures/model';
import type { QualitySettings } from './quality';
import { figureReady, hasFigure, packIds, packOf, packsFor, fetchFigures, packIn } from './figures/packs';
import { Guests } from './guests';
import { questCast } from './questCast';
import { Uploads } from './warm';
import { EARLY_FOES } from '../sim/world/early';

/** Beim Zuschauen gewählter Mitspieler, null = von selbst. Eine Seite zeigt ein Bild; Kamera, Sichtfenster und Figuren müssen dieselbe Wahl sehen. */
let watched: number | null = null;
export const watchActor = (id: number | null) => { watched = id; };
/** Wessen Sicht gilt: der eigene Held, nach seinem Tod der gewählte, sonst der erste lebende Mitspieler. */
export function viewActor(s: GameSession): Actor | undefined {
  let me: Actor | undefined, mate: Actor | undefined, chosen: Actor | undefined; for (const a of s.state.actors) { if (a.id === s.localId) me = a; else if (a.kind === 'player' && !a.dead) { mate ??= a; if (a.id === watched) chosen = a; } }
  return me && !me.dead ? me : chosen ?? mate ?? me;
}

/** Geister (Schattenbild, Seelenwächter, Spiegelbilder) zeichnen Tiefe, Körper und Umriss und kämen sonst ungekürzt: zu viert stehen bis zu neun davon im Bild */
const slimmed = new WeakSet<FigureModel>();
function* slimGhost(m: FigureModel): Steps {
  if (slimmed.has(m)) return; const full = m.geometry, fine = new Set([m.rig.id('head')]), g = yield* thinSteps(full, { body: GHOST.near, keep: 0.66, hull: m.height / 14, fine }); yield;
  // Jedes Netz zählt dreifach: In der Spielansicht genügt das Raster, das dort auch Helden haben
  const mist = yield* thinSteps(full, { body: GHOST.far, keep: FAR.hero.keep, least: FAR.hero.least, hull: m.height / 12, fine }); yield* slimSteps(g); yield* slimSteps(mist); if (slimmed.has(m)) return; slimmed.add(m); m.geometry = g; m.mist = mist; layDown([mist]);
} // einmal je Modell
type Rig = Figure & Partial<Pick<RiggedFigure, 'mesh' | 'model' | 'mat' | 'shadow' | 'lend'>>;
export function makeFigure(a: Actor, q: QualitySettings): Rig {
  const f: Rig = createFigure(a, q), m = f.model; if (q.tier === 'high' || !m?.ghost || slimmed.has(m)) return f;
  finishSteps(slimGhost(m)); f.dispose(); return createFigure(a, q);
}
/** Zu dritt und zu viert: So viele Figuren dürfen zusammen das feine Netz tragen; die eigene, der Boss und die nächsten zuerst. Allein und zu zweit gilt nur die Staffelung der Figuren selbst. */
export const FINE_PARTY = 2;
/** Netz der Übrigen: Körper wie in der Ferne, die Hülle (nur für farbige Umrisse) gröber. Entsteht nur in der Gruppe; bis es fertig ist, vertritt es das Netz der Ferne. */
const groupMesh = new WeakMap<FigureModel, THREE.BufferGeometry>();
function* groupSteps(m: FigureModel, hero: boolean): Steps { if (groupMesh.has(m)) return; yield* regainSolid(m); yield* wakeSteps([m.solid ?? m.far!]); const g = yield* thinSteps(m.solid ?? m.far!, { ...(hero ? FAR.hero : FAR.foe), hull: m.height / 12, bare: BARE_FAR }); yield* slimSteps(g); layDown([g]); groupMesh.set(m, g); }

interface Ranked { f: Rig; d: number; hero: boolean }
/** Nach Abstand ordnen, bei Gleichstand bleibt die Reihenfolge. Einfügen genügt für ein paar Dutzend Figuren und legt nichts an. */
function byDistance(l: Ranked[]) { for (let i = 1; i < l.length; i++) { const e = l[i]!; let k = i - 1; for (; k >= 0 && l[k]!.d > e.d; k--) l[k + 1] = l[k]!; l[k + 1] = e; } }
/** Nahstufen (figures/nearby.ts): so lange je Bild (ms) im Gehen und im Gespräch, wo sonst nichts drängt */ const CLOSE_WALK = 1.5, CLOSE_TALK = 5, /** … solange die Kamera darauf wartet */ CLOSE_WAIT = 14;
/** Vorbauen im Spiel: so lange je Bild (ms) */ const SLICE = 3, /** … für Besucher */ SPARE = 2, /** … am Titel: Dort rechnet sonst kaum etwas, und was hier fertig wird, fehlt hinter dem Ladebild */ TITLE = 4, /** … für spätere Gebiete, solange der eigene Held in der Zuflucht stillsteht, */ LATER_OPEN = 1, /** … und hinter einem Fenster, das alles abdeckt: Dort zeichnet niemand */ LATER_COVERED = 6;
/** Auf kleinen Geräten entstehen nur so viele Gebiete ungefragt, die übrigen hinter einem Fenster oder sobald man sie am Portal wählt. Alle elf rechneten sonst fast eine Minute lang in jedes Bild hinein. */ const LIKELY = 2;
/** Woran man sieht, dass jemand anders aussehen soll: Kleidung und Farbsatz */ const dressOf = (a: Actor) => `${lookKey(a.look)}|${a.tint ?? 0}`;
const MATES = () => Companions.all().map((c) => (c.look ? { id: c.id as string, look: c.look } : (c.id as string)));
/** Bewohner, die auf dieser Karte schon stehen */
function peopleOf(s: GameSession | null): string[] { const l: string[] = []; for (const a of s?.state.actors ?? []) l.push(figureId(a)); for (const i of s?.state.interactables ?? []) if (typeof i.data.npc === 'string') l.push('npc_' + figureOf(i.data.npc)); return l; }
const HUB_FOLK = ['npc_brannoc', 'npc_ysolde', 'npc_maera', 'npc_corvin', 'npc_talla', 'npc_veyra', 'npc_cat_kuschel', 'npc_cat_gizmo'];
/** Soldaten und Hauptleute gibt es erst, wenn in der Gruppe das Jagdbrett hängt. Von wem der Gast nichts weiß, der zählt mit. */
const hunted = (s: GameSession | null): boolean => HUNTS_READY && (!s || s.state.actors.some((a) => a.kind === 'player' && (!a.setup?.story || boardOpen((f) => a.setup!.story!.includes(f)))));
/** Gegner und Bosse des Grundspiels: Ihre Pakete kommen gleich nach dem Titel, ihre Baupläne laufen dort zur Probe, einer in jedem so vielten Bild */ const FIRST_FOES = packIds('foes', 'lords'), TRY_EVERY = 6;
/** So lange wartet das Ladebild auf die Figuren einer Etappe, ms */ const ARRIVE_MS = 45_000; /** … und der Vorbau am Feuer, bevor er weiterzieht */ const AHEAD_MS = 60_000;
/** Wer nach diesem Merker in der Zuflucht wohnt (sim/world/hub.ts, sea/harbor.ts) */
const MOVED_IN: Record<string, readonly string[]> = { ...Object.fromEntries(DOOR_IDS.map((d) => [`door_${d}`, [`npc_guest_${d}`]])), boss_light_keeper: ['npc_tarik'], boss_fleet_captain: ['npc_swantje', 'npc_onno'], boss_house_steward: ['npc_guest_shepherd'] };
/** Die Zugezogenen dieses Spielstands. Sie setzen sich erst mit dem ersten Takt der Welt hin; gebaut werden sie vorher, sonst hielten zehn neue Figuren diesen Takt an. */
/** Wer so nah an der Ankunft steht (m), kommt beim Vorbauen vor allen Gegnern: Auf ihn läuft man in den ersten Sekunden zu, und stünde er dann nicht bereit, baute ihn ein einziges Bild */ const FIRST_MET = 64;
/** … und wer unterwegs so nah ist, drängelt sich vor: Ab 40 m erscheint er, zu Fuß sind das noch gut drei Sekunden */ const SOON = 58;
/** So viele neue Gegner bekommen in einem Bild ihre Figur. Ein Kampf stellt vier bis acht auf einmal hin; zusammen kosteten ihr Skelett, ihre Stoffe und ihr erster Zug 15 bis 20 ms. Sie tauchen ohnehin 0,8 s lang aus dem Boden auf */ const CREW = 1, /** in den ersten Schritten der Welt nicht: Was sie hinstellt, gehört noch hinter das Ladebild */ ARRIVED = 30;
/** Leute, die auf der Karte stehen: Ihr Modell entsteht gleich nach der Ankunft in Scheiben. Sonst baute es das Bild am Stück (30 bis 45 ms), sobald man auf 40 m herankommt */
function standing(s: GameSession | null, /** nur, wer im Umkreis der Ankunft steht */ within = Infinity): string[] { const l = new Set<string>(), from = s?.map?.spawn; for (const i of s?.state.interactables ?? []) { if (from && !(hypot(i.x - from.x, i.z - from.z) <= within)) continue; const id = modelIdOf(i, s!.map.interactables); if (id && !isGuest(id.slice(4))) l.add(id); } return [...l]; }
function settlers(s: GameSession): string[] { const l = new Set<string>(); for (const a of s.state.actors) for (const f of a.setup?.story ?? []) for (const id of MOVED_IN[f] ?? []) if (hasFigure(id)) l.add(id); return [...l]; }
/** Wer dort erst unterwegs oder nach dem Boss dazukommt: Seine Dateien holt das Spiel nebenher schon bei der Ankunft */
const LATER: Partial<Record<RegionId, readonly string[]>> = { undercity: ['npc_osric', 'npc_greta', 'npc_woodcutter', 'npc_woodcutter1', 'npc_woodcutter2', 'npc_kid'], skychain: ['npc_frauke', 'npc_arnulf'], morningland: ['npc_albrecht', 'npc_berta', 'npc_jost', 'npc_lore', 'frost_nurse', 'snow_warden'] };
/** Alles, was in einem Gebiet auftauchen kann: Gegner, Boss, Beschwörungen, dazu der Schattling, den Rufer und Ereignisse überall holen, und die Soldaten samt den Hauptleuten der Jagd. In der Zuflucht nur die Übungspuppe. */
export const castOf = (region: RegionId, party: GameSession | null): string[] => { const r = Regions.find(region); return region === 'hub' ? ['training_dummy'] : [...(r?.enemies ?? []).map((e) => modelOf(e.id)), ...(r?.boss ? [r.boss] : []), ...(r?.mini ? [r.mini] : []), ...(region === 'skychain' ? SMITH_IDS : []), ...(region === 'mistsea' ? [...SEA_BOSS_IDS, 'boat_hull'] : []), ...(hunted(party) ? [...SOLDIER_IDS, ...captainsOf(region).map((c) => c.id as string)] : []), 'shadeling', ...Summons.all().map((s) => s.id as string).filter((s) => !s.startsWith('ward_') && (!/^(hunts|posse)$/.test(packOf(s) ?? '') || hunted(party)))]; };
/** Nach dem Boss steht ein Gang offen: wer in den Gebieten dahinter lebt */
export const beyondTunnel = (s: GameSession): string[] => (s.state.interactables?.some((i) => i.kind === 'tunnel') ? tunnelsFrom(s.state.spec.regionId).flatMap((r) => castOf(r, s)) : []);
/** Alle Figuren der Welt: anlegen, bewegen, entfernen, Trefferstopp der Darstellung und schrittweises Vorladen. */
export class FigureStage {
  readonly figs = new Map<number, Figure>(); private /** Akteur, mit dem zuletzt gesprochen wurde */ spoke = 0; private stops = new Map<number, number>(); /** laufende Nummer des Bildes, siehe `Figure.seenAt` */ private frame = 1; private queue: Steps | null = null; private uploads: Uploads; private party = false; /** Gruppennetze, auf die schon jemand wartet */ private wanted = new Map<FigureModel, boolean>(); /** `queue` baut für später */ private spare = false; /** … und zwar für dieses Gebiet */ private ahead: RegionId | null = null; private urgent: Steps | null = null; private rank: Ranked[] = []; /** Einträge der Rangliste zum Wiederverwenden */ private ranked: Ranked[] = []; /** Aussehen, mit dem eine Heldenfigur gebaut wurde */ private looks = new Map<number, string>(); /** Mitspieler, für den Bewuchs und Nebel ebenfalls weichen */ private mateId = 0; /** Begleiter dieses Aufbaus sind bereit */ private mates = false; /** Figuren späterer Gebiete sind begonnen */ private drafted = false; /** schon vorgebaute spätere Gebiete */ private scouted = new Set<RegionId>();
  /** Schatten gleicher Gegner in einem Aufruf */ private herd: Herd;
  /** Andere Spieler in der Zuflucht */ readonly guests: Guests; /** Welt des letzten Bildes */ private last: GameSession | null = null; /** `urgent` baut für Besucher: Darauf wartet niemand */ private easy = false;
  constructor(private scene: THREE.Scene, private u: WorldUniforms, private q: () => QualitySettings, /** Ein Film läuft noch, während die Karte entsteht: Seine Figuren teilen sich die Modelle, darum geht so lange nichts von der Grafikkarte */ private filming: () => boolean = () => false) { const { figs } = this; this.herd = new Herd(function* () { for (const f of figs.values()) yield (f as Rig).shadow; }); this.uploads = new Uploads(scene); this.guests = new Guests(scene, q, { make: (a) => makeFigure(a, q()), coarse: (m) => { const g = groupMesh.get(m); if (!g && m.far) this.wanted.set(m, true); return g ?? m.far; }, drop: (m) => { groupMesh.get(m)?.dispose(); groupMesh.delete(m); this.wanted.delete(m); }, used: () => this.figs.values() }); }
  /** Der Wärter hinter der vereisten Tür ist vorbereitet oder in Arbeit */ private warden = false;
  /** Ereignisse, auf die jemand mit einer Geste antwortet */
  handle(e: SimEvent, s: GameSession) {
    hear(e, s.localId);
    if (e.type === 'dialog') { if (e.playerId === s.localId && e.dialog.kind === 'talk') speech.until = performance.now() + spoken(e.dialog.text) * 1000; }
    else if (e.type === 'dialogClose') { if (e.playerId === s.localId) speech.until = 0; }
    else if (e.type === 'fx') { if (e.fx !== 'potion') return; for (const a of s.state.actors) if (a.kind === 'player' && hypot(a.x - e.x, a.z - e.z) < 0.6) this.figs.get(a.id)?.emote?.('drink'); }
    else if (e.type === 'revived') this.figs.get(e.byId)?.emote?.('help');
    else if (e.type === 'interact') { if (e.kind === 'cat') this.figs.get(e.actorId)?.emote?.('pet'); }
    else if (e.type === 'bossDown' || (e.type === 'runEnd' && e.victory)) for (const a of s.state.actors) if (a.team === 'heroes' && !a.dead && !a.downed && a.kind !== 'summon') this.figs.get(a.id)?.emote?.('cheer', 1.3 + (a.id % 4) * 0.35);
  }
  hitstop(ids: number[], sec: number) { for (const i of ids) this.stops.set(i, Math.max(sec, this.stops.get(i) ?? 0)); }
  /** Gegner, die schon in der Welt stehen und auf ihre Figur warten */ private coming = new Set<number>();
  clear() { this.coming.clear(); this.herd.forget(); this.guests.clear(); this.last = null; for (const f of this.figs.values()) { this.scene.remove(f.root); f.dispose(); } this.figs.clear(); this.ranked.length = this.rank.length = 0; this.stops.clear(); this.looks.clear(); this.mates = this.drafted = this.spare = this.warden = false; this.ahead = null; this.queue = null; this.uploads.clear(); }
  /** Modelle, Schatten- und Gruppennetze in kleinen Schritten; fertige Netze gehen einzeln auf die Grafikkarte. */
  private *prepare(ids: string[], q: QualitySettings): Steps {
    const done: FigureModel[] = [];
    for (const m of prewarmFigures(ids, q)) {
      if (!m) { yield; continue; } if (m.ghost && q.tier !== 'high') yield* slimGhost(m); done.push(m); const show = !m.key.startsWith('c_');
      if (show) { this.uploads.add(m.geometry); if (m.far) this.uploads.add(m.far); if (m.mist) this.uploads.add(m.mist); if (q.shadows && !m.ghost) this.uploads.add(shadowGeometry(m.solid ?? m.geometry, m.height)); } if (this.party && m.far) yield* this.group(m, false, show); yield;
    }
    for (const m of done) if (this.party && m.far) yield* this.group(m, false, !m.key.startsWith('c_'));
    for (const m of done) yield* rehearse(m); for (const m of done) { yield* regainSolid(m); yield* gauge(m); yield; }
  }
  /** Nach der Ankunft in Scheiben: erst alles, was sicher kommt, dann, wer vielleicht kommt */
  private *afterwards(first: string[], ids: string[], later: string[], q: QualitySettings): Steps { if (first.length) yield* this.prepare(first, q); yield* this.prepare(ids, q); yield* packsFor(later, AHEAD_MS); yield* this.prepare(later, q); }
  private bring = (g: THREE.BufferGeometry) => this.uploads.bring(g);
  private *group(m: FigureModel, hero: boolean, show = true): Steps { if (groupMesh.has(m)) return; yield* groupSteps(m, hero); if (show) this.uploads.add(groupMesh.get(m)!); }
  /** Modelle eines späteren Gebiets, nur gerechnet: Auf die Grafikkarte kommen sie erst dort. */
  private *forecast(region: RegionId, q: QualitySettings): Steps { yield* packsFor(castOf(region, this.last), AHEAD_MS); for (const m of prewarmFigures(castOf(region, this.last), q)) { if (m?.ghost && q.tier !== 'high') yield* slimGhost(m); if (m) shelve(m); yield; } }
  /** Die Bewohner der Zuflucht stehen als Erste im Bild: Sie entstehen schon hinter dem Titel, sonst zusammen in einem Stück beim ersten Betreten. */
  idle() { const q = this.q(); if (this.folk !== q.tier) { this.folk = q.tier; this.queue = this.gather(HUB_FOLK, q); } if (this.queue) return this.run(TITLE); if (++this.idled % TRY_EVERY === 0 && (this.tests || FIRST_FOES.every(packIn))) (this.tests ??= tryPlans(FIRST_FOES, q)).next(); }
  private idled = 0; private tests: Steps | null = null;
  private *gather(ids: readonly (string | { id: string; look: FigureLook })[], q: QualitySettings): Steps { for (const m of prewarmFigures(ids, q)) { if (m) yield* survey(m); yield; } }
  /** Stufe, für die das geschah */ private folk = '';
  /** Gleich geht es dorthin: Was schon gerechnet ist und ruht, packt der Helfer nebenher aus */ expect(region: RegionId) { const ids = [...(region === 'hub' ? HUB_FOLK : []), ...castOf(region, this.last)]; if (region === 'hub') fetchFigures(ids); wakeModels(new Set(ids)); }
  /** Für die Dauer des Vorwärmens, siehe `Uploads.stand` */ prop() { return this.uploads.stand(); } /** … und was dabei sonst erst beim Zeichnen nach seinem Programm fragte */ get late(): THREE.Object3D[] { return [this.herd, this.uploads.probe]; }
  /** Nach einem Kontextverlust */ resend() { this.uploads.again(); }
  /** Solange nicht gezeichnet wird, wartet das Hochladen */ hold(on: boolean) { this.uploads.held = on; }
  /** Es wird gerade etwas gebaut oder wartet darauf */ get building() { return !!this.urgent || !!this.queue || this.wanted.size > 0; }
  /** Bauschritte für `ms` Millisekunden; worauf schon jemand wartet, zuerst */
  private run(ms: number) {
    const t = performance.now(); let at = t, took = 0; do {
      if (!this.urgent && this.wanted.size) for (const [m, hero] of this.wanted) { this.wanted.delete(m); this.urgent = this.group(m, hero); break; }
      const g = this.urgent ?? this.queue; if (!g) return; const r = g.next(); if (!r.done && r.value === 'wait') return; if (r.done) { if (g === this.urgent) { this.urgent = null; this.easy = false; } else { this.queue = null; dropTables(); } }
      const now = performance.now(); took = now - at; at = now;
    } while (at - t + took < ms); // noch ein Schritt wie der letzte muss hineinpassen
  }
  /** Netze der Gruppe: über das gemeinsame Kontingent hinaus das grobe Netz (Rang mit Vorsprung für den, der das feine schon trägt); ganz Zerfallenes zeichnet nichts mehr */
  private thin(s: GameSession, view: Actor | undefined) {
    const { rank, figs, frame } = this; let heroes = 0; rank.length = 0; for (const a of s.state.actors) {
      const f: Rig | undefined = figs.get(a.id); if (a.kind === 'player' && !a.dead) heroes++; if (!f?.mesh) continue; f.root.visible = !(a.dead && f.mat!.u.uDissolve.value >= 1);
      if (!view || !f.model!.far) continue; const hero = a.kind === 'player', d = a === view || a.boss ? -1 : hypot(a.x - view.x, a.z - view.z) - (hero ? 2 : 0) + (f.coarseAt === frame - 1 ? 0.8 : 0), e = (this.ranked[rank.length] ??= { f, d, hero }); e.f = f; e.d = d; e.hero = hero; rank.push(e);
    }
    this.party = heroes >= 3; if (!this.party) { for (const e of rank) e.f.lend!(null); return; } byDistance(rank);
    for (let i = 0; i < Math.min(FINE_PARTY, rank.length); i++) rank[i]!.f.lend!(null);
    for (let i = FINE_PARTY; i < rank.length; i++) { const { f, hero } = rank[i]!, m = f.model!, g = groupMesh.get(m); if (!g) this.wanted.set(m, hero); f.coarseAt = frame; f.lend!(g ?? m.far!); }
  }
  /**
   * Alle Modelle, die in diesem Gebiet auftauchen können, beim Laden bauen: Gegner, Boss, Beschwörungen, dazu der Schattling, den Rufer und Ereignisse überall holen, und die Soldaten samt den Hauptleuten der Jagd. Ein Modell kostet 50 bis 400 ms am Stück; nach und nach
   * im laufenden Spiel gebaut, hielt jedes davon das Bild an. Gebaut wird je Sitzung und Stufe nur einmal. Zurück kommen Probefiguren zum Vorwärmen,
   * eine davon mit allen Zusatzhüllen (Flammen, Schild, Eis). Fern- und Schattennetze laden danach einzeln hoch, Gruppennetze entstehen in kleinen Schritten. Begleiter baut `sync` im Raum; allein wechseln sie nur in der Zuflucht, dort lädt die Welt ohnehin neu.
   */
  /** Vor dem Aufbau einer Karte: Pakete aller Figuren holen, die dort stehen oder auftauchen können. Dauert es zu lange, geht es ohne sie weiter; dann erscheinen sie, sobald sie da sind. */
  *arriving(region: RegionId, s?: GameSession): Steps {
    const ids = new Set<string>(castOf(region, s ?? null)); if (s?.state.spec.early) for (const f of EARLY_FOES) ids.add(f.id); for (const a of s?.state.actors ?? []) ids.add(figureId(a)); if (s) for (const id of questCast(s.state.spec).foes) ids.add(id);
    for (const i of s?.state.interactables ?? []) if (typeof i.data.npc === 'string') ids.add('npc_' + figureOf(i.data.npc));
    if (region === 'hub' && s) for (const id of settlers(s)) ids.add(id); if (region === 'mistsea') ids.add('npc_swantje'); if (region === 'mistsea') ids.add('npc_onno'); /* am Steg */ const door = s?.state.spec.door; if (door) ids.add(DOORS[door.id].warden); wakeModels(ids); yield* packsFor(ids, ARRIVE_MS); fetchFigures([...(LATER[region] ?? []), ...(s ? questCast(s.state.spec).later : [])]);
  }
  preload(region: RegionId): Figure[] { return finishSteps(this.preloading(region)); }
  *preloading(region: RegionId, early = false, s: GameSession | null = null): Steps<Figure[]> {
    this.scene.add(this.herd); // vor dem Vorwärmen, das seinen Schattenstoff übersetzt
    const r = Regions.find(region), { foes, later } = s ? questCast(s.state.spec) : { foes: [], later: [] }, ids = [...new Set([...castOf(region, s), ...(early ? EARLY_FOES.map((f) => f.id as string) : []), ...foes])], q = this.q(); this.scouted.clear(); if (!this.filming()) releaseModels([...ids, ...later, ...HUB_FOLK, ...peopleOf(s), 'lost_soul', 'training_dummy'], (m) => groupMesh.get(m));
    for (const _ of prewarmFigures(ids, q)) yield; const met = region === 'hub' ? [] /* dort stehen alle schon hinter dem Ladebild */ : standing(s, FIRST_MET); this.queue = this.afterwards(met, [...ids, ...standing(s).filter((id) => !met.includes(id))], later.filter((id) => hasFigure(id) && !ids.includes(id)), q); const sample = (id: string, boss: boolean) => makeFigure({ ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, boss: boss ? { phase: 1 } : null, ...(Enemies.find(id)?.midboss ? { midboss: { phase: 1 } } : {}) } as unknown as Actor, q);
    /* genau die Stufe, in der sie im Spiel stehen (`chief` in figures/index.ts): Sonst entstünde hier am Stück ein zweites Modell, das nie jemand trägt */ const figs: Figure[] = []; for (const id of new Set([...ids, 'lost_soul' /* der Geist hat eigene Programme */])) { figs.push(sample(id, !!Enemies.find(id)?.boss || id === r?.boss || id.startsWith('cap_') || (SEA_BOSS_IDS as readonly string[]).includes(id))); yield; }
    figs[0]?.tick(0.05, { shield: 1, statuses: [{ id: 'burn' }, { id: 'freeze' }] as Actor['statuses'] }); for (const f of figs.slice(1)) f.tick(0.05); return figs;
  }
  /** Probelauf der Baupläne von Gegnern, die nach der Ankunft vorgebaut werden: nur in Wartezeiten, was nicht drankommt, bleibt aus */
  *trying(s: GameSession): Steps { for (const r of s.reach ?? []) yield* tryPlans(castOf(r, s).filter(packIn), this.q()); }
  /** Figuren, die im ersten Bild stehen (Held, Begleiter, Bewohner), in Schritten bauen: Sonst täte es `sync` beim ersten Bild am Stück. */
  *casting(s: GameSession): Steps {
    const q = this.q(); if (s.map.regionId === 'hub') yield* this.gather([...HUB_FOLK, ...settlers(s)], q); // mit demselben Schattennetz wie hinter dem Titel
    for (const m of prewarmFigures(s.state.actors.map((a) => { const look = a.look ?? a.setup?.look; return look ? { id: a.defId as string, look } : (a.defId as string); }), q)) { if (m) yield* survey(m); yield; }
    this.drafted = true; // ihre Baupläne laufen in den Wartezeiten zur Probe, siehe `trying`; Pakete und Dateien holt `forecast` nach der Ankunft
  }
  /** Der nächste lebende Mitspieler; der bisherige bleibt es, solange kein anderer deutlich näher steht. */
  private nearestMate(s: GameSession, view: Actor): number {
    let id = 0, bd = Infinity; for (const a of s.state.actors) { if (a.kind !== 'player' || a.dead || a === view) continue; const d = hypot(a.x - view.x, a.z - view.z) - (a.id === this.mateId ? 1.5 : 0); if (d < bd) { bd = d; id = a.id; } } return id;
  }
  private add(a: Actor): Figure { const f = makeFigure(a, this.q()); f.who = a.defId as string; this.figs.set(a.id, f); this.scene.add(f.root); if (a.kind === 'player') this.looks.set(a.id, dressOf(a)); return f; }
  /**
   * Umgezogen: Waffe, Rüstung oder Farbe der Figur stimmen nicht mehr. Der eigene Held wechselt sofort (das Fenster ist dabei noch offen), Mitspieler, sobald ihr neues Modell steht.
   * Im Gefecht wird damit gar nicht erst begonnen.
   */
  private redress(a: Actor, f: Figure, own: boolean, danger: number): Figure {
    if (this.looks.get(a.id) === dressOf(a) || (!own && !hasModel(a, this.q()) && (danger > 0.15 || !this.arrived(a)))) return f; this.scene.remove(f.root); f.dispose(); const n = this.add(a); n.emote?.('wear', 0.25); return n;
  }
  /** Steht das Modell dieses Mitspielers? Wer erst unterwegs dazukommt, dessen Modell entsteht in Scheiben, und die Figur erscheint, sobald es fertig ist: Am Stück gebaut hielte es bei allen das Bild an. */
  private arrived(a: Actor): boolean { const q = this.q(), look = a.look ?? a.setup?.look; if (!look || hasModel(a, q)) return true; this.urgent ??= this.gather([{ id: a.defId as string, look }], q); return false; }
  /**
   * Gerettete stehen nur im Hof, wenn einer der Spieler ihren Ort befreit hat, darum fehlen sie in HUB_FOLK. Wen der Spielstand schon kennt, der entsteht im ersten Bild der Karte, noch zur Ladezeit.
   * Kommt später jemand dazu, baut die Bühne in Scheiben, und die Figur erscheint, sobald ihr Modell steht (`Awaited` in figures/index.ts).
   */
  private freed(s: GameSession, first: boolean, view: Actor | undefined) {
    const q = this.q(); let ids: string[] | null = null; const want = (who: unknown) => { const id = typeof who === 'string' ? figureOf(who) : ''; if (id && isGuest(id) && !hasNpc(id, q)) (ids ??= []).push('npc_' + id); }, /* die übrigen baut nach der Ankunft `afterwards`; wer danach erst dazukommt, ist hier dran */ late = !first && s.map?.regionId !== 'hub' && !this.queue && !this.urgent && this.frame % 30 === 0, /* der Vorbau ist noch bei den Gegnern, und jemand steht schon voraus: Er kommt jetzt dran, sonst baute ihn gleich ein einziges Bild */ ahead = !first && s.map?.regionId !== 'hub' && !!this.queue && !this.urgent && this.frame % 15 === 0 ? view : undefined;
    for (const i of s.state.interactables ?? []) { if (i.kind === 'npc') want(i.data.npc); if (!ids && (late || (ahead && hypot(i.x - ahead.x, i.z - ahead.z) < SOON))) { const id = modelIdOf(i, s.map.interactables); if (id && !isGuest(id.slice(4)) && figureReady(id) && !npcMeasured(id.replace(/^npc_/, ''), q)) ids = [id]; } } if (first && s.map?.regionId === 'hub') for (const a of s.state.actors) for (const f of a.setup?.story ?? []) { if (f.startsWith('door_')) want('guest_' + f.slice(5)); if (f === 'boss_house_steward') want('guest_shepherd'); }
    if (!ids) return; if (first) finishSteps(this.gather(ids, q)); else this.urgent ??= this.prepare(ids, q);
  }
  /**
   * Die Welt wechselt, das Bild bleibt: Eine Mission ging mitten im Lauf an den Server über. Der eigene Held behält seine Figur, auch wenn er dort anders zählt; alles Übrige prüft `sync` an der Kennung.
   * Begleiter anderer können ab jetzt auftauchen; sie entstehen nebenher.
   */
  private moved(from: GameSession, to: GameSession) {
    watchActor(null); this.stops.clear(); const a = from.localId, b = to.localId, own = this.figs.get(a); if (a !== b && own) { const other = this.figs.get(b), look = this.looks.get(a); this.figs.delete(a); this.looks.delete(a); if (other) { this.scene.remove(other.root); other.dispose(); } this.figs.set(b, own); if (look !== undefined) this.looks.set(b, look); }
    if (from.role === 'solo' && to.role !== 'solo') { const first = this.urgent, mates = this.gather(MATES(), this.q()); this.easy = false; this.urgent = (function* () { if (first) yield* first; yield* mates; })(); }
  }
  sync(s: GameSession, dt: number) {
    let swapped = false; /* Die Kennungen sind neu, aber alle stehen schon im Bild: Dann wartet niemand */ if (this.last !== s) { if (this.last && this.figs.size) { this.moved(this.last, s); swapped = true; } this.last = s; }
    const { figs, u } = this, frame = ++this.frame, actors = s.state.actors, al = s.alpha, view = viewActor(s), first = !this.mates; let mate = false, seen = 0, made = 0;
    // Im Raum kann jederzeit ein Begleiter dazukommen (ein Mitspieler geht, der Begleiter wechselt). Darum entstehen alle im ersten Bild der Karte, noch zur Ladezeit.
    if (!this.mates) { this.mates = true; if (s.role !== 'solo') finishSteps(this.gather(MATES(), this.q())); }
    this.freed(s, first, view); if (view && !this.warden && frame % 20 === 0) { const id = wardenAhead(s, view.x, view.z, 30); if (id && !this.urgent) { this.warden = true; this.easy = false; this.urgent = this.prepare([id], this.q()); } }
    if (frame % 60 === 0) for (const id of beyondTunnel(s)) figureReady(id); // nur holen, gebaut wird beim Betreten
    if (!this.drafted) { this.drafted = true; for (const r of s.reach ?? []) draftFigures(castOf(r, s), this.q()); }
    this.mateId = view ? this.nearestMate(s, view) : 0;
    let fresh = 0; const spread = !first && !swapped && s.map?.regionId !== 'hub' && s.state.tick > ARRIVED; if (spread) for (const a of actors) if (a.kind === 'enemy' && !figs.has(a.id)) fresh++;
    for (const a of actors) {
      let f = figs.get(a.id); if (f && f.who !== a.defId) { this.scene.remove(f.root); f.dispose(); figs.delete(a.id); this.looks.delete(a.id); f = undefined; } if (!f) { if (!first && a.kind === 'player' && a.id !== s.localId && !this.arrived(a)) continue; if (!canBuild(a)) continue; if (spread && a.kind === 'enemy' && (fresh > 1 || this.coming.has(a.id) || a.boss || a.midboss || a.elite.length) /* ein Einzelner kommt sofort */) { if (!this.coming.has(a.id)) { this.coming.add(a.id); continue; } /* ein Bild nach der Rechnung, die ihn hingestellt hat */ if (made++ >= CREW) continue; this.coming.delete(a.id); } f = this.add(a); } else if (a.kind === 'player') f = this.redress(a, f, a.id === s.localId, s.state.mood.danger); f.seenAt = frame; seen++;
      const st = this.stops.get(a.id) ?? 0; if (st > 0) st - dt > 0 ? this.stops.set(a.id, st - dt) : this.stops.delete(a.id);
      const x = lerp(a.px, a.x, al), z = lerp(a.pz, a.z, al); f.root.position.set(x, a.y, z); f.root.rotation.y = lerpAngle(a.pf, a.facing, al); f.update(a, st > 0 ? dt * 0.06 : dt, s); if (a.id === talk.actor) { f.bone?.('head', talk.head); if (talk.k > 0) talk.ready = f.prepare?.(true) ?? true; f.face?.(gazeFor(a, s)); this.spoke = a.id; } else if (a.id === this.spoke) { f.face?.(null); this.spoke = 0; }
      if (a.id === s.localId) { if (talk.k > 0 || closeUp.k > 0) f.prepare?.(true); else if (s.state.run?.phase === 'hub') f.prepare?.(); } // der eigene Held steht mit im Bild
      if (a === view) u.uHero.value.set(x, 0, z); else if (a.id === this.mateId) { mate = true; u.uHero2.value.set(x, 0, z); }
    }
    if (!mate) u.uHero2.value.set(1e4, 0, 1e4); if (figs.size !== seen /* nicht actors.length: Wessen Paket noch lädt, hat keine Figur, und ein Verschwundener bliebe stehen */) for (const [id, f] of figs) if (f.seenAt !== frame) { this.scene.remove(f.root); f.dispose(); figs.delete(id); this.stops.delete(id); this.looks.delete(id); }
    buildClose(talk.k > 0 && !talk.ready ? CLOSE_WAIT : talk.who ? CLOSE_TALK : CLOSE_WALK, this.bring, talk.k > 0 || talk.who ? () => { turns.claim('nah'); return true; } : () => turns.ask('nah')); this.thin(s, view); const want = this.guests.sync(s, dt, view); if (want && !this.urgent && !this.arrived(want)) this.easy = true; if (this.uploads.next()) return turns.claim('figuren'); const rest = !!view && view.x === view.px && view.z === view.pz; if (this.urgent || this.wanted.size) { turns.claim('figuren'); return this.run(this.urgent && this.easy ? SPARE : SLICE); } if (this.queue && !this.spare) { if (turns.ask('figuren')) this.run(SLICE); return; }
    if (!rest) return; const goal = s.reach?.[0]; if (this.queue && this.ahead && goal && goal !== this.ahead && !this.scouted.has(goal)) { this.scouted.delete(this.ahead); this.queue = null; } // am Portal gewählt: dieses Gebiet zuerst, Angefangenes geht später weiter
    if (this.queue) { if (turns.ask('figuren')) this.run(this.uploads.held ? LATER_COVERED : LATER_OPEN); return; } this.spare = false; this.ahead = null; const many = this.uploads.held || this.q().tier === 'high' ? Infinity : LIKELY;
    if (s.reach) for (let i = 0; i < s.reach.length && i < many; i++) { const r = s.reach[i]!; if (!this.scouted.has(r)) { this.scouted.add(r); this.ahead = r; this.queue = this.forecast(r, this.q()); this.spare = true; break; } }
  }
}
