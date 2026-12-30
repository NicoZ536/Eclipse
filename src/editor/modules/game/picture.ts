/** Verkleinert ein gewähltes Bild und bettet es ein. Nichts daran kann später aus dem Netz laden. */
export async function shrink(f: Blob, most: number, bytes: number): Promise<{ url: string; w: number; h: number }> {
  let b: ImageBitmap; try { b = await createImageBitmap(f); } catch { throw new Error('Diese Datei ist kein lesbares Bild. Es gehen PNG, JPEG und WebP.'); }
  for (let k = Math.min(1, most / Math.max(b.width, b.height)); k > 0.02; k *= 0.75) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height); const png = c.toDataURL('image/png'), webp = c.toDataURL('image/webp', 0.9), url = webp.startsWith('data:image/webp') && webp.length < png.length ? webp : png; if (url.length <= bytes) return { url, w: c.width, h: c.height }; } throw new Error('Dieses Bild ist zu groß.');
}
