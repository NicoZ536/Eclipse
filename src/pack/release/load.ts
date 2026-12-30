/** Holt beim Start die veröffentlichte Fassung, die der Server in die Startseite geschrieben hat, und setzt sie ein. Gelingt das nicht, läuft das Spiel ohne sie weiter. */
import { CONTENT_ROOT, type ContentFile, type ContentMark } from '../../contracts/release';
import { chartWith } from '../../app/charts';
import { addNotes } from '../../data/patchnotes';
import type { ViewParts } from '../live';
import { markApplied } from './mark';

/** So lange wartet der Start höchstens auf die Fassung, ms */ const PATIENCE = 15_000;
async function fetchFile(sum: string, base: string, send: typeof fetch): Promise<ContentFile> {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), PATIENCE);
  try { const r = await send(new URL(`${CONTENT_ROOT}${sum}.json`, base), { credentials: 'same-origin', signal: stop.signal }); if (!r.ok) throw new Error(`Antwort ${r.status}`); const f = (await r.json()) as ContentFile; if (f?.format !== 1 || f.sum !== sum || typeof f.sections !== 'object' || !f.sections) throw new Error('unlesbar'); return f; } finally { clearTimeout(t); }
}
/** Vor dem Laden des Spielstands rufen: Er wird mit den Regeln geprüft, die dann gelten. Liefert, was nach dem Aufbau der Oberfläche noch zu tun ist, oder null. */
export async function startRelease(mark: ContentMark, base = document.baseURI, send: typeof fetch = (...a) => fetch(...a)): Promise<((parts: ViewParts) => Promise<void>) | null> {
  try {
    const [file, rules] = await Promise.all([fetchFile(mark.sum, base, send), import('./rules')]); rules.useRules(file.sections); chartWith(file.sections); markApplied(mark.sum); addNotes(mark.notes);
    return async (parts) => { const { useView } = await import('./view'); useView(parts, file.sections, Object.fromEntries(Object.entries(file.files).map(([id, name]) => [id, new URL(CONTENT_ROOT + name, base).href]))); };
  } catch (e) { chartWith(null); markApplied(null); console.error('Veröffentlichter Inhalt', e); return null; }
}
