import type { Ctx } from '../../core/module';
import type { AssetPart } from '../assets/game';
import { SPRITE_STYLE, onPlaceAsset } from '../assets/place';
import { assetStore } from '../assets/store';
import type { AssetItem } from '../assets/transfer';
import { MODEL_FORM, type Value, type Vec } from '../../../pack/shape/scene';
import { SHORT_EVERY, createAt, particlesOf } from './create';
import type { Library } from './library';
import type { ScenePart } from './game';
import type { Store } from './store';

export interface Spot { x: number; z: number }
/** Klangkennung hinter einer Datei des Spiels: `public/audio/sfx/em_fire_1.mp3` → `em_fire` */
export const soundOf = (path: string): string | null => /^public\/audio\/sfx\/([a-z0-9_]+?)(?:_\d+)?\.mp3$/i.exec(path)?.[1] ?? null;
/** Größe, mit der ein eigenes Modell zuerst dasteht. Dateien in Zentimetern oder in ganz fremdem Maß kommen auf 2 m. */
export function firstSize(own: Vec): { size: Vec; fitted: boolean } { const most = Math.max(...own), fitted = !(most >= 0.05 && most <= 60), k = fitted ? 2 / (most || 1) : 1; return { size: own.map((v) => Math.max(0.01, v * k)) as Vec, fitted }; }
const ELSEWHERE: readonly [RegExp, string][] = [[/^public\/audio\/music\//, 'Musik gehört zum Gebiet, nicht an eine Stelle. Du stellst sie im Audio-Fenster unter „Musik“ ein.'], [/^public\/audio\/ambience\//, 'Diese Atmosphäre liegt über dem ganzen Gebiet, nicht an einer Stelle. Du änderst sie im Audio-Fenster.'], [/^public\/audio\/(voice|film)\//, 'Stimmen gehören zu einer Figur. Lege sie im Film auf die Spur der Stimmen.']];

/**
 * Stellt etwas aus „Dateien“ dauerhaft auf die Karte: Es steht im Projekt, ist gewählt und ist ein einziger Schritt im Verlauf.
 * Liefert die Kennung des neuen Objekts, null = nicht zuständig; wirft mit einer Begründung, wenn es sich nicht aufstellen lässt.
 */
export async function placeItem(ctx: Ctx, store: Store, lib: Library, item: AssetItem, at: Spot): Promise<string | null> {
  store.need(); const p: Vec = [at.x, 0, at.z], kit = ctx.game.need(), part = kit.part<AssetPart>('assets'), sound = (name: string, more: Record<string, Value> = {}) => store.add('sound', p, { name, ...more }, { name: item.name });
  switch (item.kind) {
    case 'prop': await lib.load(); if (!lib.kinds.some((k) => k.kind === item.ref)) throw new Error(`Die Requisite „${item.name}“ lässt sich nicht einzeln aufstellen.`); return store.add('prop', p, { kind: item.ref, variant: 0, collide: kit.part<ScenePart>('scene').collide(item.ref) });
    case 'figure': return kit.registry.Enemies.find(item.ref) ? createAt(store, 'spawn', p, { enemy: item.ref, count: 1 })[0]! : null;
    case 'soundname': return placeSound(item.ref);
    case 'sound': {
      if (item.ref.startsWith('asset:')) { const e = assetStore(ctx).files[item.ref.slice(6)]; if (!e) throw new Error('Diese Datei gehört nicht mehr zum Projekt.'); return sound(item.ref, { lufs: e.info.lufs ?? null, every: 0 }); }
      const why = ELSEWHERE.find(([re]) => re.test(item.ref))?.[1], name = soundOf(item.ref); if (why || !name) throw new Error(why ?? `„${item.name}“ lässt sich nicht als Klangquelle aufstellen.`); return placeSound(name);
    }
    case 'model': return placeModel();
    case 'sprite': { const style = SPRITE_STYLE[item.ref]; if (!style) throw new Error(`„${item.name}“ gehört zu Angriffen und gibt keine Partikelquelle. Aufstellen lassen sich Flamme, Stern, Rauch, Asche, Glühen, Blatt, weicher Schein und Blase. Als Oberfläche nimmt es das Materialfenster.`); return createAt(store, 'particles', p, particlesOf(style))[0]!; }
    default: return null;
  }

  async function placeSound(name: string): Promise<string> {
    await lib.load(); if (lib.loops.includes(name)) return sound(name); if (!lib.sounds.includes(name)) throw new Error(`Den Klang „${item.name}“ gibt es nicht als Geräusch an einer Stelle.`); return sound(name, { every: SHORT_EVERY });
  }
  async function placeModel(): Promise<string> {
    const files = assetStore(ctx), own = item.ref.startsWith('asset:') ? item.ref.slice(6) : null; if (own && !files.files[own]) throw new Error('Diese Datei gehört nicht mehr zum Projekt.');
    const url = own ? null : part.address(item.ref); if (!own && !(url && item.ref.endsWith('.bin'))) throw new Error(`„${item.name}“ ist Teil eines benutzbaren Dings und steht nicht für sich. Truhen, Schreine, Schalter und mehr findest du unter „Welt › Objekte“.`);
    const m = await part.standalone(item.ref, own ? await files.bytes(own) : new Uint8Array(await (await fetch(url!)).arrayBuffer())), { size, fitted } = firstSize(m.size), kept = m.bytes ? await files.stow(`${item.name} (aufgestellt)`, m.bytes, { from: own! }) : null, file = kept ? `asset:${kept.id}` : item.ref;
    // Die umgerechnete Datei und das Objekt gehören zusammen: ein Schritt
    const ref = ctx.history.batch(`${item.name} aufstellen`, () => { kept?.keep(); return store.add('shape', [at.x, size[1] / 2 - 0.5, at.z], { form: MODEL_FORM, file }, { name: item.name, more: { size } }); }, 'scene');
    if (fitted) ctx.dialogs.toast(`„${item.name}“ hat in der Datei ein fremdes Maß und steht darum 2 m groß da. Mit R änderst du die Größe.`); return ref;
  }
}
export function placeFromFiles(ctx: Ctx, store: Store, lib: Library): void { onPlaceAsset((c, item, at) => (c === ctx ? placeItem(ctx, store, lib, item, at) : null)); }
