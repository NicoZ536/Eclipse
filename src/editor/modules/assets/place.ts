import type { Ctx } from '../../core/module';
import type { AssetPart } from './game';
import { type AssetItem, acceptAssets, carriedAssets } from './transfer';

/** Andere Module (Szenen-Editor) melden hier, dass sie eine Datei dauerhaft platzieren können. Liefert die Kennung des neuen Objekts, null = nicht zuständig. */
export type Placer = (ctx: Ctx, item: AssetItem, at: { x: number; z: number }) => string | null | Promise<string | null>;
const placers: Placer[] = []; export function onPlaceAsset(p: Placer): void { placers.push(p); }
/** Bilder nehmen am Bild andere an: das Material unter dem Zeiger, im Bearbeiten-Betrieb die Oberfläche. Alles Übrige kommt hierher; was sich nicht aufstellen lässt, sagt dann, warum. */
export const placeable = (i: AssetItem) => i.kind !== 'image';
/** Partikelbild → Art der Partikelquelle; die übrigen Bilder gehören zu Angriffen und haben keine Quelle, die ihnen gleicht */
export const SPRITE_STYLE: Readonly<Record<string, string>> = { flame: 'embers', star: 'sparks', smoke: 'smoke', ash: 'dust', glow: 'fireflies', leaf: 'leaves', soft: 'snow', bubble: 'bubbles' };
/** Lohnt „In die Szene stellen“? Musik, Stimmen, Schriften und Teile benutzbarer Dinge haben keine eigene Stelle auf der Karte. */
export const standable = (i: AssetItem) => ['prop', 'figure', 'soundname'].includes(i.kind) || (i.kind === 'sound' && /^(asset:|public\/audio\/sfx\/)/.test(i.ref)) || (i.kind === 'model' && /^asset:|\.bin$/.test(i.ref)) || (i.kind === 'sprite' && i.ref in SPRITE_STYLE);

/** Stellt etwas in die Szene: über den Szenen-Editor, dann steht es im Projekt und bleibt. Was nur einen Augenblick dauert oder zur laufenden Welt gehört, sagt das. Ohne Stelle: neben den Helden. */
export async function placeAsset(ctx: Ctx, item: AssetItem, at: { x: number; z: number } | null): Promise<void> {
  const w = ctx.game.needWorld(), kit = ctx.game.need(), me = w.state.actors.find((a) => a.id === kit.session!.localId), to = at ?? { x: (me?.x ?? 0) + 2, z: (me?.z ?? 0) + 0.5 };
  for (const p of placers) { const ref = await p(ctx, item, to); if (!ref) continue; ctx.selection.set(ref); ctx.dialogs.toast(`„${item.name}“ steht auf der Karte und gehört zum Projekt.`, 'good'); return; }
  if (item.kind === 'clip' && item.ref.startsWith('fx:')) { kit.part<AssetPart>('assets').playFx(item.ref.slice(3), to); ctx.dialogs.toast(`„${item.name}“ dauert nur einen Augenblick und bleibt nicht stehen. Dauerhaft geht es mit einer Partikelquelle („Welt › Objekte“) oder dem Baustein „Partikel“ in einem Skript.`); return; }
  if (item.kind === 'figure') {
    const { Companions, Summons } = kit.registry; if (!Companions.find(item.ref) && !Summons.find(item.ref)) throw new Error(`„${item.name}“ lebt nicht als Gegner oder Begleiter und lässt sich darum nicht in die Szene stellen. Die Vorschau zeigt die Figur.`);
    await ctx.commands.run('entity.spawn', item.ref, to.x, 0, to.z); ctx.dialogs.toast(`„${item.name}“ bleibt, bis die Szene neu beginnt: ${Companions.find(item.ref) ? 'Begleiter kommen mit dem Helden, nicht mit der Karte.' : 'Beschworene kommen mit dem, der sie ruft.'}`); return;
  }
  if (item.kind === 'clip') throw new Error('Diese Bewegung gehört zu einer Figur. Ziehe sie auf die Zeitleiste im Animationsfenster.'); if (item.kind === 'font') throw new Error('Eine Schrift steht nicht auf der Karte. „Einsetzen für …“ tauscht mit ihr eine Schrift der Oberfläche aus.');
  throw new Error('Das lässt sich nicht in die Szene stellen. Ziehe es auf ein passendes Feld.');
}

/** Wer etwas ins Bild zieht, schaut dorthin: Die Begründung steht darum nicht nur in der Konsole. */
const refuse = (ctx: Ctx, x: unknown) => ctx.dialogs.toast(x instanceof Error ? x.message : String(x), 'bad');

/** Ablegen im Bild des Spiels und in Textfeldern des Inspektors */
export function dropZones(ctx: Ctx): void {
  const stage = ctx.viewport!.stage, frame = ctx.game.frame, spot = (e: DragEvent) => { const r = frame.getBoundingClientRect(), k = r.width / (frame.clientWidth || 1), v = ctx.game.kit?.view; return v ? v.groundAt((e.clientX - r.left) / k, (e.clientY - r.top) / k) : null; }, aim = (at: { x: number; z: number } | null) => ctx.game.kit?.part<AssetPart>('assets').aim(at);
  acceptAssets(stage, { accept: placeable, drop: (l, e) => { const at = spot(e); aim(null); if (at) for (const i of l) placeAsset(ctx, i, at).catch((x) => refuse(ctx, x)); } }); stage.addEventListener('dragover', (e) => { if (carriedAssets().some(placeable)) aim(spot(e)); }); stage.addEventListener('dragleave', () => aim(null)); addEventListener('dragend', () => aim(null), true);
  // Jedes beschreibbare Textfeld eines Inspektors nimmt den Verweis an, wie getippt.
  const field = (e: Event) => (e.target as Element | null)?.closest?.<HTMLInputElement>('.ed-fields .ed-field input[type=text]:not(.num):not([readonly]):not(:disabled)') ?? null;
  document.addEventListener('dragover', (e) => { const f = field(e); if (f && carriedAssets().length && !e.defaultPrevented) { e.preventDefault(); e.dataTransfer!.dropEffect = 'copy'; f.classList.add('as-over'); setTimeout(() => f.classList.remove('as-over'), 160); } }); document.addEventListener('drop', (e) => { const f = field(e), i = carriedAssets()[0]; if (!f || !i || e.defaultPrevented) return; e.preventDefault(); f.value = i.ref; f.dispatchEvent(new Event('change', { bubbles: true })); });
  // Eine danebengefallene Datei soll nicht den Editor verlassen.
  for (const t of ['dragover', 'drop'] as const) addEventListener(t, (e) => { if (e.dataTransfer?.types.includes('Files') && !e.defaultPrevented) { e.preventDefault(); e.dataTransfer.dropEffect = 'none'; } });
}
