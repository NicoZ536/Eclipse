import { figureOf } from '../../data/npcs/book';
import { classKin, weaponKin } from '../../contracts/ids';
import { layDown, restNow, wake } from '../core/rest';
import { releaseModel } from './core/release';
import { dropSolid, regainSolid } from './core/solid';
import type * as THREE from 'three';
import { Group } from 'three';
import { Companions, Enemies, Summons } from '../../sim/registry';
import { GEAR_SLOTS, type Actor, type FigureLook } from '../../contracts/sim';
import { BOSS_IDS, CLASS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS, type ClassId } from '../../contracts/ids';
import type { GameSession } from '../../contracts/app';
import type { QualitySettings } from '../quality';
import { thinSteps } from './core/lod';
import { awaitClose, awaitImported, importedSettled, whenImported } from '../imported';
import { BODIES, frameOf } from '../imported/table';
import { bakeSteps, withoutBody } from './core/sculpt';
import { tidy } from './core/order';
import { slimSteps } from './core/slim';
import { bodyFile, buildImported, filesOfFigure } from './imported';
import { knownShadow, shadowSteps } from './core/shadow';
import { limitsFor } from './core/stages';
import { finishSteps, inBits, waitFor, type Steps } from './core/tables';
import type { Act } from './anim/stir';
import { survey, RiggedFigure, unlearn } from './figure';
import { bulkKnown } from './anim/bulk';
import { twinImage } from './twin';
import { HERO_MODELS, MODELS } from './models';
import { figureReady, hasFigure, packFailed, patienceFor } from './packs';
import type { FigureModel } from './model';
import { forgetClose, offerClose } from './nearby';

export interface Figure {
  /** Ursprung am Boden, Blick nach +Z. Position/Drehung setzt der Renderer. */ root: THREE.Object3D;
  update(a: Actor, dt: number, s: GameSession | null): void;
  /** Aktualisierung ohne Simulation (Menüs, NPCs); `a` überschreibt einzelne Felder, z. B. anim */ tick(dt: number, a?: Partial<Actor>): void;
  /** Weltposition von Waffe/Hand für Effekte */ socket(name: 'hand' | 'offhand' | 'weaponTip' | 'chest' | 'head', out: THREE.Vector3): THREE.Vector3;
  /** Weltposition eines benannten Knochens; null, wenn das Modell ihn nicht hat */ bone?(name: string, out: THREE.Vector3): THREE.Vector3 | null;
  /** Ruck eines schweren Treffers in Richtung dir (Welt) */ jolt?(dir: number, power?: number): void;
  /** Mehr Licht von vorn und feinere Schraffur (0..1), damit eine Fellzeichnung lesbar bleibt */ soften?(lamp: number, hatch: number): void;
  /** Wohin sie im Gespräch sieht (Weltwinkel); null = wie sonst */ face?(dir: number | null): void;
  /** Die Kamera fährt vielleicht gleich heran: feinstes Netz vorbereiten; `now`: sie fährt schon. Liefert, ob es bereitsteht */ prepare?(now?: boolean): boolean;
  /** Standhöhe in Metern, mit Maßstab */ tall?(): number;
  /** Handlung außerhalb des Kampfs: trinken, anlegen, jubeln, aufhelfen */ emote?(act: Act, delay?: number): void;
  /** Merker der Bühne: Nummer des Bildes, in dem die Figur zuletzt gebraucht wurde bzw. das Netz der Gruppe trug */ seenAt?: number; coarseAt?: number; /** … und wen sie darstellt */ who?: string;
  dispose(): void;
}
const DEFAULT_LOOK: FigureLook = { weapon: 'none', armorTier: 1, weaponTier: 1, tint: '#5a3fa0' };
/** Rasterweiten und Flächenanteile je Figurenart in Modellmetern; Bosse stehen etwa doppelt so groß da, gewöhnliche Gegner sind im Spielbild nur 60–90 Bildpunkte hoch. */
const NEAR = { hero: { body: 0.04, keep: 0.68, drop: 0.0014, swell: 0.006 }, mate: { body: 0.046, keep: 0.7, drop: 0.0015 }, ally: { body: 0.06, keep: 0.64 }, foe: { body: 0.104, keep: 0.5, drop: 0.003, swell: 0.016 }, giant: { body: 0.063, keep: 0.36, drop: 0.006, swell: 0.008 }, boss: { body: 0.045, keep: 0.6, swell: 0.007 } };
/** Strähnen, Schnüre und andere kurze Kleinteile werden in der Ferne höchstens so fein gerastert (Anteil der Rasterweite). Ganz weglassen darf man sie nicht: Pfeile und Quasten fehlen sonst sichtbar. */
const LEAST = 0.38;
export const FAR = { hero: { body: 0.096, keep: 0.5, drop: 0.007, swell: 0.012, least: LEAST }, mate: { body: 0.095, keep: 0.54, drop: 0.006, least: LEAST }, ally: { body: 0.095, keep: 0.52, drop: 0.006, least: LEAST }, foe: { body: 0.155, keep: 0.36, drop: 0.014, swell: 0.018, least: LEAST }, giant: { body: 0.085, keep: 0.4, drop: 0.008, swell: 0.009, least: LEAST }, boss: { body: 0.077, keep: 0.52, drop: 0.007, swell: 0.008, least: LEAST } };
const BARE = 0.05;
/** dasselbe für die Ferne und die Netze der Gruppe */
export const BARE_FAR = BARE * 1.7;
/** Netze fürs Spiel: vereinfacht für die Spielansicht und die Ferne, dazu eine grobe Hülle, die nur farbige Umrisse trägt. Das volle Netz (`solid`) kommt nur ins Bild, wenn die Kamera ganz nah ist. */
/** So viele Dreiecke hat der Körper eines Helden in der Spielansicht höchstens (Stufe Mittel), gleich was er trägt. Reicht das Raster nicht, wird es gröber. */
const HERO_BODY: Partial<Record<string, number>> = { guardian: 8500, shade: 7650, arcanist: 7500, soulcaller: 7650 }, COARSER = [1, 1.18, 1.38, 1.6, 1.85];
export type FigureKind = keyof typeof NEAR;
/** Art einer Figur: bestimmt Rasterweiten, Auftrag und die Zieldreiecke des Umwandlers */
export const kindOf = (id: string): FigureKind => (id in BOSS ? 'boss' : id.startsWith('c_') ? 'mate' : id in HERO_MODELS ? 'hero' : id.startsWith('npc_') ? 'ally' : id === 'colossus' || id === 'tomb_guard' ? 'giant' : 'foe');
function* slim(m: FigureModel, id: string, detail: number, geared: boolean): Steps {
  const high = detail > 0.85, kind = kindOf(id), fine = new Set(m.rig.names.flatMap((n, i) => (n === 'head' || n === 'k_head' || (n.startsWith('x_') && m.rig.names[m.rig.parent[i]!] === 'head') ? [i] : []))), hull = m.height / (kind === 'foe' ? 18 : 24), full = m.geometry;
  const near = NEAR[kind].body * (high ? 0.75 : 1); m.limits = limitsFor(near, FAR[kind].body);
  const cap = geared ? (HERO_BODY[id] ?? Infinity) * (high ? 1.45 : 1) * 3 : Infinity;
  for (const k of COARSER) { m.geometry = yield* thinSteps(full, { ...NEAR[kind], body: near * k, hull, fine, bare: BARE, ...(k > 1 ? { drop: 0.0014 * k ** 4 } : {}) }); if ((m.geometry.userData.body as number) <= cap) break; }
  m.far = yield* thinSteps(full, { ...FAR[kind], hull: hull * 1.6, fine, bare: BARE_FAR, ...(geared ? { body: FAR[kind].body * 1.15, drop: 0.009 } : {}) }); m.solid = full; full.userData.unseen = true;
}

const cache = new Map<string, FigureModel>();
/** angefangene Modelle; wer eines davon braucht, führt es zu Ende */
const building = new Map<string, Steps<FigureModel>>();
function* build(k: string, id: string, look: FigureLook, detail: number): Steps<FigureModel> {
  if (id === 'twin_image') { const m = twinImage(yield* figureModelSteps('cap_twins', look, detail)); cache.set(k, m); return m; } // Hannos Spiegelbilder teilen sich Netz und Schatten mit ihm
  /* Sein Paket ist nicht zu bekommen: Ein Stellvertreter ist besser als ein unsichtbarer Gegner. Er wird nicht behalten. */ if (!figureReady(id)) { yield* waitFor(() => figureReady(id), patienceFor(id)); if (!(frameOf(id) in MODELS)) return yield* figureModelSteps('lost', look, detail); }
  const files = filesOfFigure(id, look); yield* awaitImported(files); const m = yield* shape(id, look, detail); yield* slender(m); layEach(m); cache.set(k, m); if (detail < 1 && !m.ghost && !/^(npc_)?cat_/.test(id) /* die Kater tragen schon ihr feinstes Fell */) offerClose(m, function* () { const near = yield* closeShape(id, look); yield* slender(near); return near; }); if (!files.every(importedSettled)) whenImported(files, () => refresh(m, id, look, detail));
  if (CLASS_IDS.includes(id as ClassId)) trimHeroes(); return m;
}
/** Nach dem Bau liest fast niemand mehr die Netze: Jedes darf für sich ruhen (core/rest.ts) */
/** Alle Netze eines Modells ins enge Format der Grafikkarte */
function* slender(m: FigureModel): Steps { for (const g of new Set([m.geometry, m.far, m.mist, m.solid])) if (g) yield* slimSteps(g); }
const layEach = (m: FigureModel) => { for (const g of [m.geometry, m.far, m.solid]) layDown([g]); };
const stored = (m: FigureModel) => [m.geometry, m.far, m.mist, knownShadow(m.solid ?? m.geometry)];
/** Bauplan samt Netzen: aus der Datei des Generators, wenn es eine gibt und sie zur Figur passt, sonst wie bisher */
function* shape(id: string, look: FigureLook, detail: number): Steps<FigureModel> {
  const like = frameOf(id), plan = [HERO_MODELS[like], MODELS[like], MODELS['lost'], HERO_MODELS['guardian']].find(Boolean)!, build = () => plan(look, detail), body = bodyFile(id, look);
  if (body) { const kind = kindOf(like), m = yield* buildImported(body, build, detail, NEAR[kind], FAR[kind]); if (m) return yield* ordered(m); }
  const m = yield* inBits(build); yield; yield* bakeSteps(m.geometry); if (detail < 1 && !m.ghost) yield* slim(m, like, detail, !!look.gear); return yield* ordered(m);
}
/** Netze fürs Spiel so ordnen, dass die Grafikkarte jeden Eckpunkt möglichst einmal rechnet. Geister bleiben, bei Durchscheinendem zählt die Reihenfolge. */
function* ordered(m: FigureModel): Steps<FigureModel> { if (m.ghost || !m.solid) return m; for (const g of new Set([m.geometry, m.far!, m.solid])) { yield; yield* tidy(g); } return m; }
/** Dasselbe Modell für Nahaufnahmen: alles, was der Bauplan kennt, und der feine Körper, wenn es einen gibt */
function* closeShape(id: string, look: FigureLook): Steps<FigureModel> {
  const body = bodyFile(id, look); if (!body) return yield* shape(id, look, 1);
  const like = frameOf(id), plan = HERO_MODELS[like] ?? MODELS[like]!, kind = kindOf(like), file = (yield* awaitClose(body.name)) ?? body;
  /* Zwischen zwei Bauschritten kann sie längst wieder gepackt sein; am Stück ausgepackt hielte sie das Bild bis 60 ms an */ if (file.open) yield* file.open();
  return (yield* buildImported(file, () => plan(look, 1), 1, NEAR[kind], FAR[kind])) ?? (yield* shape(id, look, 1));
}
/** Am Stück Gebautes wartet auf keine Datei: Kommt sie später, tauscht das Modell seine Netze, und wer es trägt, zieht nach (RiggedFigure.reshape). */
function refresh(m: FigureModel, id: string, look: FigureLook, detail: number) {
  forgetClose(m); const n = finishSteps(shape(id, look, detail)), old = [m.geometry, m.far, m.mist, m.solid, knownShadow(m.solid ?? m.geometry)];
  Object.assign(m, { geometry: n.geometry, far: n.far, mist: n.mist, solid: n.solid, limits: n.limits, again: n.again, rig: n.rig, quad: n.quad, extra: n.extra, life: n.life }); finishSteps(slender(m)); layEach(m); for (const g of old) g?.dispose();
}
/** Wie `figureModel`, aber in Schritten von höchstens etwa einer Millisekunde. `lean`: Ein losgelassenes volles Netz (core/solid.ts) darf fehlen, die Bühne baut es nach der Ankunft nach. */
export function* figureModelSteps(id: string, look: FigureLook | null, detail = 1, lean = false): Steps<FigureModel> {
  id = classKin(id); if (look && weaponKin(look.weapon) !== look.weapon) look = { ...look, weapon: weaponKin(look.weapon) };
  const l = look ?? DEFAULT_LOOK, k = `${id}|${detail}` + (id in HERO_MODELS ? `|${l.weapon}|${l.armorTier}|${l.weaponTier}|${gearKey(l)}` : '');
  for (;;) { // ein anderer Aufrufer darf dasselbe Modell zwischendurch fertigstellen
    const m = cache.get(k); if (m) { cache.delete(k); cache.set(k, m); /* zuletzt gebraucht steht hinten */ if (!lean) yield* regainSolid(m); return m; } let g = building.get(k); if (!g) building.set(k, (g = build(k, id, l, detail)));
    let r: IteratorResult<void | 'wait', FigureModel> | null = null; try { r = g.next(); } finally { if (!r || r.done) building.delete(k); } if (r.done) return r.value; yield r.value;
  }
}
/** Diese Figuren kommen gleich auf die Grafikkarte: Ruhende Netze nebenher auspacken lassen, das volle bleibt liegen */
export function wakeModels(ids: ReadonlySet<string>): void { for (const [k, m] of cache) if (ids.has(k.slice(0, k.indexOf('|')))) wake(stored(m)); }
/** Liefert das geteilte Modell einer Figur; `id` ist ClassId, CompanionId, EnemyId, SummonId oder NPC-ID. */
export function figureModel(id: string, look: FigureLook | null, detail = 1, lean = false): FigureModel { return finishSteps(figureModelSteps(id, look, detail, lean)); }
/** Gegner für später: gerechnet, aber ohne ihr volles Netz. Bewohner behalten es, vor ihnen steht man oft gleich nach der Ankunft; Zwilling und Spiegelbild teilen sich eines. */
export function shelve(m: FigureModel): void { if (!/^(npc_|c_|cap_twins|twin_image)/.test(m.key) && !(m.key.split('|', 1)[0]! in HERO_MODELS)) dropSolid(m); if (!m.worn) restNow(stored(m)); }
/**
 * Gegner, Bosse, Beschwörungen und Bewohner anderer Gebiete von der Grafikkarte nehmen; gerechnet bleiben sie und gehen beim nächsten Besuch zur Ladezeit wieder hinüber. Sonst sammelten sich dort nach und nach
 * die Netze aller Gebiete, dazu jeder Gefangene und Schützling, dem man je begegnet ist. Helden begrenzt ihr eigener Vorrat, Begleiter gibt es nur wenige. Nur zwischen zwei Karten aufrufen, wenn keine Figur mehr steht. `more`: weitere Netze eines Modells.
 */
export function releaseModels(keep: Iterable<string>, more: (m: FigureModel) => THREE.BufferGeometry | undefined) {
  const stay = new Set(keep), idle: string[] = []; for (const [k, m] of cache) { const id = k.slice(0, k.indexOf('|')); if (stay.has(id) || id in HERO_MODELS || id.startsWith('c_') || (id.startsWith('npc_') && m.worn)) continue; for (const g of [m.geometry, m.far, m.mist, m.solid, knownShadow(m.solid ?? m.geometry), more(m)]) g?.dispose(); shelve(m); if (!m.worn) { unlearn(m); idle.push(k); } }
  for (let i = 0; i < idle.length - IDLE_MODELS; i++) cache.delete(idle[i]!);
}
/** Eine Modelldatei wurde ausgetauscht: Gerechnete Modelle gelten nicht mehr. Wer eines trägt, behält es, bis er neu entsteht. */
export function forgetFigures(): void { for (const m of cache.values()) m.loose = true; cache.clear(); building.clear(); }
/** So viele Figuren anderer Karten bleiben gerechnet, im Mittel 1,7 MB je Stück: reicht für alle fünf Gebiete. Ohne Grenze wüchse der Vorrat mit jeder neuen Etappe, zuletzt auf fast 300 MB. Wer fehlt, entsteht neu, wie beim ersten Mal. */ const IDLE_MODELS = 72;
/** Aufwand je Stufe; genau 1 heißt Menüvorschau: volles Netz ohne Vereinfachung. Über 0,85 zeichnet Sculpt auch die Nahstufe (Nieten, Nähte, Lider). */
const detailFor = (q: QualitySettings, hero: boolean) => (hero ? (q.tier === 'low' ? 0.65 : q.tier === 'medium' ? 0.78 : 0.95) : q.tier === 'low' ? 0.5 : q.tier === 'medium' ? 0.65 : 0.9);
/** Bewohner; die Kater bestehen aus Fell statt aus Kleidern und tragen darum auch im gröberen Netz alle Zeichnungen */ const folkDetail = (id: string, q: QualitySettings) => (/^(npc_)?cat_/.test(id) ? (q.tier === 'high' ? 0.8 : 0.7) : detailFor(q, true));
const gearKey = (l: FigureLook): string => (l.gear ? GEAR_SLOTS.map((s) => l.gear![s] ?? '').join() : '');
/** Heldenmodelle im Zwischenspeicher: Bei jeder Kombination getragener Teile entsteht ein eigenes. Die ältesten weichen, auch von der Grafikkarte; wer eines davon noch trägt, behält es bis zuletzt. */
const HERO_CACHE = 16;
function trimHeroes() { let n = 0; for (const k of cache.keys()) if (CLASS_IDS.includes(k.split('|', 1)[0] as ClassId)) n++; for (const k of cache.keys()) { if (n <= HERO_CACHE) return; if (CLASS_IDS.includes(k.split('|', 1)[0] as ClassId)) { const m = cache.get(k)!; cache.delete(k); n--; m.loose = true; if (!m.worn) releaseModel(m); } } }
/** Helden und Bosse; ein Spiegelbild muss seinem Vorbild gleichen */
const chief = (a: Actor) => a.kind === 'player' || !!a.boss || !!a.midboss || a.defId === 'twin_image';
/** Woran man eine Heldenfigur unterscheidet: Waffe, Stufe von Rüstung und Waffe, Farbe */
export const lookKey = (l: FigureLook | null | undefined): string => (l ? `${l.weapon}|${l.armorTier}|${l.weaponTier}|${l.tint}|${gearKey(l)}` : '');
/** Schützlinge tragen die Gestalt eines Bewohners */ export const figureId = (a: Actor): string => { const n = a.npc && `npc_${figureOf(a.npc)}`; return n && hasFigure(n) ? n : a.npc === 'war_hound' || a.npc === 'shell_crab' ? a.npc /* Ruriks Hunde und die zahme Krabbe Gerda auf der Seite der Helden */ : modelOf(a.defId); };
/** Modell einer Gegnerart: ihr eigenes, sofern das Inhaltspaket kein anderes nennt */ export const modelOf = (id: string): string => (BODIES.has(id) ? id : null) ?? (Enemies.find(id) ?? Companions.find(id) ?? Summons.find(id))?.figure ?? classKin(id);
/** Kann diese Figur jetzt entstehen? Sonst ist ihr Paket noch unterwegs. */ export const canBuild = (a: Actor): boolean => { const id = figureId(a); return figureReady(id) || packFailed(id); };
/** Steht das Modell dieser Figur schon bereit? Sonst kostet ihr Bau 50 bis 400 ms am Stück. */
export const hasModel = (a: Actor, q: QualitySettings): boolean => { const l = a.look ?? a.setup?.look ?? DEFAULT_LOOK; return cache.has(`${figureId(a)}|${detailFor(q, chief(a))}|${l.weapon}|${l.armorTier}|${l.weaponTier}|${gearKey(l)}`); };
/** alle Modelle im Vorrat (Tests) */ export const cachedModels = (): Iterable<FigureModel> => cache.values();
/** Gibt ein Heldenmodell wieder frei, das niemand mehr trägt. Es entsteht bei Bedarf neu. */
export function forgetModel(m: FigureModel) { for (const [k, x] of cache) if (x === m) { cache.delete(k); releaseModel(m); return; } }
export function createFigure(a: Actor, q: QualitySettings): Figure {
  const look = a.look ?? a.setup?.look ?? null, id = figureId(a); const m = figureModel(id, look, detailFor(q, chief(a)), true); return new RiggedFigure(m, q, id.startsWith('c_') ? m.tint : look?.tint); // Begleiter behalten ihre eigene Farbfamilie
}
/** Vorschaufigur für Menüs. */
export function createPreviewFigure(classId: ClassId, look: FigureLook, q: QualitySettings): Figure { return new RiggedFigure(figureModel(classId, look, 1), q, look.tint); }
/** Figur eines NPC der Heimatbasis oder der Karte. Mit `tick(dt)` bewegen. */
/** `detail`: gröberes Netz für Leute im Hintergrund */
export function createNpcFigure(npcId: string, q: QualitySettings, detail = folkDetail(npcId, q)): Figure { return (isGuest(npcId) && !hasNpc(npcId, q)) || !here(npcId, q) ? new Awaited(npcId, q, detail) : npcNow(npcId, q, detail); }
/** Modell eines Bewohners; frühere Gegner (Bodo, Halvar) tragen ihr eigenes */ const folkModel = (npcId: string): string => { const id = 'npc_' + npcId; return hasFigure(id) ? id : npcId; };
/** Modell eines Bewohners in Schritten, samt allem, was seine Figur daran misst */
export function* npcModelSteps(npcId: string, q: QualitySettings, detail = folkDetail(npcId, q)): Steps { const id = folkModel(npcId); if (!figureReady(id)) return; /* kommt nach, sobald sein Paket da ist */ const m = yield* figureModelSteps(id, null, detail); yield* survey(m); }
/** Gerettete stehen erst im Hof, wenn ihr Ort befreit ist: Ihr Kommen kann mitten ins Spiel fallen. */
export const isGuest = (npcId: string) => npcId.startsWith('guest_') && hasFigure('npc_' + npcId);
/** Steht das Modell dieses Bewohners bereit? */
export const hasNpc = (npcId: string, q: QualitySettings): boolean => cache.has(`${folkModel(npcId)}|${folkDetail(npcId, q)}`);
/** … und ist auch schon alles gemessen, was seine Figur daran braucht? Schattennetz und Maße entstehen nach dem Modell. Fehlen sie, baut sie das Bild, in dem er erscheint (WebKit: 14 bis 70 ms). */
export const npcMeasured = (npcId: string, q: QualitySettings): boolean => { const m = cache.get(`${folkModel(npcId)}|${folkDetail(npcId, q)}`); return !!m && (!q.shadows || !!m.ghost || !!knownShadow(m.solid ?? m.geometry)) && bulkKnown(m); };
/** Bauplan und Modelldatei da (oder nicht zu bekommen)? Wer erst mitten im Lauf dazukommt, stünde sonst sekundenlang als grober Bauplan da und wechselte dann sichtbar die Gestalt. */
const here = (npcId: string, q: QualitySettings): boolean => hasNpc(npcId, q) || (figureReady(folkModel(npcId)) && filesOfFigure(folkModel(npcId), DEFAULT_LOOK).every(importedSettled));
/** Platzhalter ohne Bild für einen Geretteten, dessen Modell noch entsteht (Bühne, in Scheiben). Sobald es steht, erscheint die Figur; am Stück gebaut hielte sie das Bild an. Menüs (`tick`) warten nicht. */
class Awaited implements Figure {
  readonly root: THREE.Object3D = new Group(); private f: Figure | null = null;
  constructor(private id: string, private q: QualitySettings, private detail: number) {}
  private come(): Figure { const f = (this.f = npcNow(this.id, this.q, this.detail)); this.root.add(f.root); return f; }
  update(a: Actor, dt: number, s: GameSession | null) { const f = this.f ?? (hasNpc(this.id, this.q) || (!isGuest(this.id) && here(this.id, this.q)) ? this.come() : null); f?.update(a, dt, s); }
  tick(dt: number, a?: Partial<Actor>) { if (this.f || figureReady(folkModel(this.id))) (this.f ?? this.come()).tick(dt, a); }
  socket(name: Parameters<Figure['socket']>[0], out: THREE.Vector3) { return this.f ? this.f.socket(name, out) : this.root.getWorldPosition(out); }
  bone(name: string, out: THREE.Vector3) { return this.f?.bone?.(name, out) ?? null; }
  prepare(now?: boolean) { return this.f?.prepare?.(now) ?? true; }
  tall() { return this.f?.tall?.() ?? 0; }
  face(dir: number | null) { this.f?.face?.(dir); }
  dispose() { this.f?.dispose(); }
}
function npcNow(npcId: string, q: QualitySettings, detail = folkDetail(npcId, q)): Figure { return new RiggedFigure(figureModel(folkModel(npcId), null, detail), q); }
const stepsOf = (e: string | { id: string; look: FigureLook }, q: QualitySettings) => { const id = typeof e === 'string' ? e : e.id; return figureModelSteps(id, typeof e === 'string' ? null : e.look, id.startsWith('npc_') ? folkDetail(id, q) : detailFor(q, id in BOSS || CLASS_IDS.includes(id as ClassId)), true); };
/** schon probeweise gezeichnet */ const tried = new Set<string>();
/**
 * Probelauf der Baupläne in Wartezeiten: Beim ersten Aufruf übersetzt der Browser den Programmtext (siehe `inBits`), das fiele sonst beim Vorbauen ins laufende Spiel. Das Ergebnis wird weggeworfen; wessen Paket noch fehlt, der kommt nicht vor.
 */
export function* tryPlans(ids: Iterable<string>, q: QualitySettings): Steps {
  for (const id of ids) {
    const like = frameOf(classKin(id)), plan = MODELS[like]; if (!plan || tried.has(like)) continue; tried.add(like);
    try { yield* inBits(() => withoutBody(new Set(), null, () => plan(DEFAULT_LOOK, detailFor(q, id in BOSS)))); } catch { /* der echte Bau meldet sich */ } yield;
  }
}
/** Nur den ersten Schritt jedes Modells gehen: Der Browser übersetzt dabei seinen Programmtext am Stück (einige ms), das gehört in die Ladezeit. */
export function draftFigures(ids: Iterable<string>, q: QualitySettings) { for (const id of ids) if (figureReady(id)) stepsOf(id, q).next(); }
/** Baut Modelle samt Schattennetz vorab in kleinen Schritten; liefert jedes fertige Modell, dazwischen null. Klassen und Begleiter mit ihrem `look` angeben. */
export function* prewarmFigures(ids: Iterable<string | { id: string; look: FigureLook }>, q: QualitySettings): Generator<FigureModel | null, void, void> {
  for (const e of ids) {
    const steps = stepsOf(e, q); let r = steps.next(); while (!r.done) { yield null; r = steps.next(); }
    const m = r.value; if (q.shadows && !m.ghost) for (const s = shadowSteps(m.solid ?? m.geometry, m.height); !s.next().done; ) yield null;
    yield m;
  }
}
/** Schaustücke: Bosse und Zwischengegner stehen groß im Bild */
const BOSS: Record<string, true> = Object.fromEntries([...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS].map((id) => [id, true]));
for (const id of ['cap_powder', 'cap_chainer', 'cap_watcher', 'cap_twins', 'cap_quarter', 'twin_image']) BOSS[id] = true;
for (const id of ['cap_houndmaster', 'cap_banner', 'cap_shield', 'cap_drummer', 'cap_ferryman', 'cap_surgeon']) BOSS[id] = true;
