import type { Ctx } from '../../core/module';
import type { AssetPart } from './game';
import { type AssetItem, acceptAssets, carriedAssets } from './transfer';
import type { AudioPart } from '../audio/game';
import type { ScenePart } from '../scene/game';

/** Andere Module (Szenen-Editor) melden hier, dass sie eine Datei dauerhaft platzieren können. Liefert die Kennung des neuen Objekts, null = nicht zuständig. */
export type Placer = (ctx: Ctx, item: AssetItem, at: { x: number; z: number }) => string | null | Promise<string | null>;
const placers: Placer[] = []; export function onPlaceAsset(p: Placer): void { placers.push(p); }
/** Requisiten und Gegner werden Objekte des Szenen-Editors: im Projekt gespeichert, nach jedem Neustart der Szene wieder da, ein Schritt im Verlauf. Begleiter gehören zur Gruppe und stehen darum nur in der laufenden Welt. */
const intoScene: Placer = async (ctx, item, at) => {
  const kit = ctx.game.need(), make = async (kind: 'prop' | 'spawn', p: Record<string, unknown>) => (await ctx.commands.run('create.object', kind, at.x, at.z, p)) as string; if (!ctx.scene.source('made:')) return null;
  if (item.kind === 'prop') return make('prop', { kind: item.ref, collide: kit.part<ScenePart>('scene').collide(item.ref) }); if (item.kind === 'figure' && kit.registry.Enemies.find(item.ref)) return make('spawn', { enemy: item.ref, count: 1 }); return null;
}; onPlaceAsset(intoScene);
export const placeable = (i: AssetItem) => ['prop', 'figure', 'soundname'].includes(i.kind) || (i.kind === 'clip' && i.ref.startsWith('fx:'));

/** Stellt etwas in die Szene: über den Szenen-Editor, wenn er da ist, sonst in die laufende Welt, bis sie neu beginnt. Ohne Stelle: neben den Helden. */
export async function placeAsset(ctx: Ctx, item: AssetItem, at: { x: number; z: number } | null): Promise<void> {
  const w = ctx.game.needWorld(), kit = ctx.game.need(), me = w.state.actors.find((a) => a.id === kit.session!.localId), to = at ?? { x: (me?.x ?? 0) + 2, z: (me?.z ?? 0) + 0.5 }, part = kit.part<AssetPart>('assets');
  if (item.kind === 'soundname') { const why = await kit.part<AudioPart>('audio').fire(item.ref, to); ctx.dialogs.toast(why ? `Nicht erklungen: ${why}` : `„${item.name}“ hier ausgelöst`); return; } if (item.kind === 'clip') { part.playFx(item.ref.slice(3), to); return; }
  for (const p of placers) { const ref = await p(ctx, item, to); if (ref) { ctx.selection.set(ref); return; } }
  // Der Szenen-Editor nimmt über seine Quelle `scene` Eingefügtes an (docs/debugging/klang-assets.md).
  const ref = ctx.scene.source('scene:')?.paste?.({ asset: item }, { x: to.x, y: 0, z: to.z }); if (ref) { ctx.selection.set(ref); return; }
  if (item.kind === 'prop') { const p = part.putProp(item.ref, to.x, to.z), done = p.add(); /* Der Schritt zählt sofort, nicht erst nach dem Neubau der Umgebung: Sonst nähme ein schnelles Strg+Z den Schritt davor zurück */ ctx.history.record({ label: `${item.name} aufstellen`, scope: 'assets', redo: p.add, undo: p.take }); await done; ctx.dialogs.toast(`${item.name} steht in der laufenden Szene, bis sie neu beginnt.`); return; }
  if (item.kind === 'figure') { if (!part.canSpawn(item.ref)) throw new Error(`„${item.name}“ lebt nicht als Gegner oder Begleiter und lässt sich darum nicht in die Szene stellen. Die Vorschau zeigt die Figur.`); let id = 0; const go = () => { id = part.putFigure(item.ref, to.x, to.z); ctx.scene.changed(); ctx.selection.set(`actor:${id}`); }; ctx.history.do({ label: `${item.name} erscheinen lassen`, scope: 'assets', redo: go, undo: () => { if (w.state.actors.some((a) => a.id === id)) w.removeActor(id); ctx.scene.changed(); } }); return; }
  throw new Error('Das lässt sich nicht in die Szene stellen. Ziehe es auf ein passendes Feld.');
}

/** Ablegen im Bild des Spiels und in Textfeldern des Inspektors */
export function dropZones(ctx: Ctx): void {
  const stage = ctx.viewport!.stage, frame = ctx.game.frame, spot = (e: DragEvent) => { const r = frame.getBoundingClientRect(), k = r.width / (frame.clientWidth || 1), v = ctx.game.kit?.view; return v ? v.groundAt((e.clientX - r.left) / k, (e.clientY - r.top) / k) : null; }, aim = (at: { x: number; z: number } | null) => ctx.game.kit?.part<AssetPart>('assets').aim(at);
  acceptAssets(stage, { accept: placeable, drop: (l, e) => { const at = spot(e); aim(null); if (at) for (const i of l) placeAsset(ctx, i, at).catch((x) => ctx.log('error', x.message)); } }); stage.addEventListener('dragover', (e) => { if (carriedAssets().some(placeable)) aim(spot(e)); }); stage.addEventListener('dragleave', () => aim(null)); addEventListener('dragend', () => aim(null), true);
  // Jedes beschreibbare Textfeld eines Inspektors nimmt den Verweis an, wie getippt.
  const field = (e: Event) => (e.target as Element | null)?.closest?.<HTMLInputElement>('.ed-fields .ed-field input[type=text]:not(.num):not([readonly]):not(:disabled)') ?? null;
  document.addEventListener('dragover', (e) => { const f = field(e); if (f && carriedAssets().length && !e.defaultPrevented) { e.preventDefault(); e.dataTransfer!.dropEffect = 'copy'; f.classList.add('as-over'); setTimeout(() => f.classList.remove('as-over'), 160); } }); document.addEventListener('drop', (e) => { const f = field(e), i = carriedAssets()[0]; if (!f || !i || e.defaultPrevented) return; e.preventDefault(); f.value = i.ref; f.dispatchEvent(new Event('change', { bubbles: true })); });
  // Eine danebengefallene Datei soll nicht den Editor verlassen.
  for (const t of ['dragover', 'drop'] as const) addEventListener(t, (e) => { if (e.dataTransfer?.types.includes('Files') && !e.defaultPrevented) { e.preventDefault(); e.dataTransfer.dropEffect = 'none'; } });
}
