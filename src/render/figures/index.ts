import type * as THREE from 'three';
import type { Actor, FigureLook } from '../../contracts/sim';
import { CLASS_IDS, type ClassId } from '../../contracts/ids';
import type { GameSession } from '../../contracts/app';
import type { QualitySettings } from '../quality';
import { thinGeometry } from './core/lod';
import { RiggedFigure } from './figure';
import { HERO_MODELS, MODELS } from './models';
import type { FigureModel } from './model';

export interface Figure {
  /** Ursprung am Boden, Blick nach +Z. Position/Drehung setzt der Renderer. */ root: THREE.Object3D;
  update(a: Actor, dt: number, s: GameSession | null): void;
  /** Aktualisierung ohne Simulation (Menüs, NPCs); `a` überschreibt einzelne Felder, z. B. anim */ tick(dt: number, a?: Partial<Actor>): void;
  /** Weltposition von Waffe/Hand für Effekte */ socket(name: 'hand' | 'offhand' | 'weaponTip' | 'chest' | 'head', out: THREE.Vector3): THREE.Vector3;
  dispose(): void;
}
const DEFAULT_LOOK: FigureLook = { weapon: 'none', armorTier: 1, weaponTier: 1, tint: '#5a3fa0' };
/** Rasterweiten und Flächenanteile je Figurenart in Modellmetern; Bosse stehen etwa doppelt so groß da, gewöhnliche Gegner sind im Spielbild nur 60–90 Bildpunkte hoch. */
const NEAR = { hero: { body: 0.032, keep: 0.74 }, ally: { body: 0.05, keep: 0.66 }, foe: { body: 0.07, keep: 0.62 }, boss: { body: 0.04, keep: 0.68 } };
const FAR = { hero: { body: 0.075, keep: 0.6, drop: 0.004 }, ally: { body: 0.08, keep: 0.55, drop: 0.006 }, foe: { body: 0.09, keep: 0.5, drop: 0.008 }, boss: { body: 0.06, keep: 0.6, drop: 0.004 } };
/** Unterhalb der hohen Stufe: vereinfachte Netze für Nähe und Ferne und eine grobe Hülle, die nur farbige Umrisse trägt. */
function slim(m: FigureModel, id: string) {
  const kind = id in BOSS ? 'boss' : id in HERO_MODELS ? 'hero' : id.startsWith('c_') || id.startsWith('npc_') ? 'ally' : 'foe', fine = new Set([m.rig.id('head')]), hull = m.height / 24, full = m.geometry;
  m.geometry = thinGeometry(full, { ...NEAR[kind], hull, fine }); m.far = thinGeometry(full, { ...FAR[kind], hull }); m.solid = full;
}
const cache = new Map<string, FigureModel>();
/** Liefert das geteilte Modell einer Figur; `id` ist ClassId, CompanionId, EnemyId, SummonId oder NPC-ID. */
export function figureModel(id: string, look: FigureLook | null, detail = 1): FigureModel {
  const hero = HERO_MODELS[id], l = look ?? DEFAULT_LOOK, k = `${id}|${detail}` + (id in HERO_MODELS ? `|${l.weapon}|${l.armorTier}|${l.weaponTier}` : ''); let m = cache.get(k); if (m) return m;
  const b = [hero, MODELS[id], MODELS['lost'], HERO_MODELS['guardian']].find(Boolean)!; m = b(l, detail); if (detail < 1 && !m.ghost) slim(m, id); cache.set(k, m); return m;
}
const detailFor = (q: QualitySettings, hero: boolean) => (hero ? (q.tier === 'low' ? 0.65 : q.tier === 'medium' ? 0.78 : 1) : q.tier === 'low' ? 0.5 : q.tier === 'medium' ? 0.65 : 1);
/** Woran man eine Heldenfigur unterscheidet: Waffe, Stufe von Rüstung und Waffe, Farbe */
export const lookKey = (l: FigureLook | null | undefined): string => (l ? `${l.weapon}|${l.armorTier}|${l.weaponTier}|${l.tint}` : '');
/** Steht das Modell dieser Figur schon bereit? Sonst kostet ihr Bau 50 bis 400 ms am Stück. */
export const hasModel = (a: Actor, q: QualitySettings): boolean => { const l = a.look ?? a.setup?.look ?? DEFAULT_LOOK; return cache.has(`${a.defId}|${detailFor(q, a.kind === 'player' || !!a.boss)}|${l.weapon}|${l.armorTier}|${l.weaponTier}`); };
export function createFigure(a: Actor, q: QualitySettings): Figure {
  const look = a.look ?? a.setup?.look ?? null, id = a.defId as string; const m = figureModel(id, look, detailFor(q, a.kind === 'player' || !!a.boss)); return new RiggedFigure(m, q, id.startsWith('c_') ? m.tint : look?.tint); // Begleiter behalten ihre eigene Farbfamilie
}
/** Vorschaufigur für Menüs. */
export function createPreviewFigure(classId: ClassId, look: FigureLook, q: QualitySettings): Figure { return new RiggedFigure(figureModel(classId, look, 1), q, look.tint); }
/** Figur eines NPC der Heimatbasis oder der Karte. Mit `tick(dt)` bewegen. */
export function createNpcFigure(npcId: string, q: QualitySettings): Figure { const id = 'npc_' + npcId; return new RiggedFigure(figureModel(id in MODELS ? id : npcId, null, detailFor(q, true)), q); }
/** Baut Modelle vorab (ein Modell je Schritt, ca. 20–100 ms), damit beim ersten Auftauchen nichts ruckelt; Klassen und Begleiter mit ihrem `look` angeben: `for (const _ of prewarmFigures(ids, q)) await naechstesBild()`. */
export function* prewarmFigures(ids: Iterable<string | { id: string; look: FigureLook }>, q: QualitySettings): Generator<string> { for (const e of ids) { const id = typeof e === 'string' ? e : e.id; figureModel(id, typeof e === 'string' ? null : e.look, detailFor(q, id.startsWith('npc_') || id in BOSS || CLASS_IDS.includes(id as ClassId))); yield id; } }
const BOSS: Record<string, true> = { hollow_stag: true, fallen_guardian: true, drowned_oracle: true, ash_tyrant: true, eclipse_heart: true };
