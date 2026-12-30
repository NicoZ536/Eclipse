import { isPrivatePath } from '../../../pack/shape/assets';
import type { Ctx } from '../../core/module';
import type { AssetPart } from './game';
import { assetStore } from './store';
import type { AssetItem } from './transfer';

/** Taugt Gezogenes als Bild? Auch Symbole, Texturen und Partikelbilder, die das Spiel selbst zeichnet. */
export const isPicture = (i: AssetItem): boolean => (i.kind === 'image' && !!i.ref) || i.kind === 'sprite';
const SVG_SIDE = 512;

const png = (c: HTMLCanvasElement, name: string) => new Promise<File>((ok, no) => c.toBlob((b) => (b ? ok(new File([b], `${name}.png`, { type: 'image/png' })) : no(new Error('Das Bild ließ sich nicht zeichnen.'))), 'image/png'));
/** Zeichnungen haben keine festen Bildpunkte: Sie werden so groß gerechnet, dass sie auch auf Flächen scharf bleiben. */
async function drawn(svg: Blob, name: string): Promise<File> {
  const url = URL.createObjectURL(svg), img = new Image(); img.src = url;
  try { await img.decode(); const k = SVG_SIDE / Math.max(1, img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((img.naturalWidth || 1) * k)); c.height = Math.max(1, Math.round((img.naturalHeight || 1) * k)); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); return await png(c, name); } finally { URL.revokeObjectURL(url); }
}
/** Holt das Bild hinter einem Eintrag des Asset Browsers als Datei, damit Material und Oberfläche es ins Projekt nehmen können. */
export async function pictureOf(ctx: Ctx, i: AssetItem): Promise<File> {
  const part = ctx.game.need().part<AssetPart>('assets'), { ref, name } = i;
  if (i.kind === 'sprite') { const c = document.createElement('canvas'); part.drawSprite(ref, c); return png(c, name); }
  if (ref.startsWith('textur:')) { const id = ref.slice(7), c = document.createElement('canvas'); part.drawTexture(id, c, id === 'detail' || id.startsWith('ground/') ? 0 : -1); return png(c, name); }
  if (ref.startsWith('symbol:')) { const text = part.glyph(ref.slice(7)); if (!text) throw new Error(`Das Symbol „${name}“ gibt es nicht mehr.`); return drawn(new Blob([text.includes('xmlns=') ? text : text.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')], { type: 'image/svg+xml' }), name); }
  if (ref.startsWith('asset:')) { const store = assetStore(ctx), e = store.files[ref.slice(6)]; if (e?.kind !== 'image') throw new Error(`„${name}“ ist kein Bild.`); const f = new File([await store.bytes(ref.slice(6))], `${e.name}.${e.ext}`, { type: e.mime }); return e.ext === 'svg' ? drawn(f, e.name) : f; }
  if (isPrivatePath(ref)) throw new Error('Private Aufnahmen sind gesperrt.'); const url = ref.startsWith('public/') ? new URL(ref.slice(7), document.baseURI).href : part.address(ref); if (!url) throw new Error(`Das Bild „${name}“ ist nicht zu finden.`); const r = await fetch(url); if (!r.ok) throw new Error(`Das Bild „${name}“ ließ sich nicht laden.`); const b = await r.blob(); return /svg/.test(b.type) || ref.endsWith('.svg') ? drawn(new Blob([await b.text()], { type: 'image/svg+xml' }), name) : new File([b], `${name}${/\.\w+$/.exec(ref)?.[0] ?? ''}`, { type: b.type });
}
