/**
 * Aufbewahrung des Spielstands und Startart des Spiels: alle Texte dazu, einmalige Hinweise und das Sichern einer Kopie an einem Ort.
 * Safari trennt den Speicher von Tab und Home-Bildschirm und darf den des Tabs nach längerer Pause löschen.
 */
import type { AppApi } from '../../../contracts/app';
import type { StorageState } from '../../../contracts/meta';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';

export const KEEP = {
  expires: 'Safari kann deinen Spielstand löschen, wenn du das Spiel länger nicht öffnest. Sichere eine Kopie. Auf dem Home-Bildschirm hat das Spiel einen eigenen Speicher: Übertrage den Stand dorthin als Text.',
  tight: 'Dein Browser kann den Spielstand löschen, wenn der Speicherplatz knapp wird. Sichere ab und zu eine Kopie.',
  afterRun: 'Safari kann deinen Spielstand löschen, wenn du das Spiel länger nicht öffnest.',
  turn: 'Im Querformat siehst du mehr vom Kampf.',
  mute: 'Hörst du nichts? Auf dem iPhone bleibt das Spiel stumm, solange der Lautlosmodus (Stummschalter) an ist.',
} as const;

// ---- einmalige Hinweise, gemerkt neben den Einführungshinweisen des Kampfes
export type TipId = 'tip_turn' | 'tip_keep' | /** erster Besuch einer Station oder eines ihrer Bereiche */ `tip_at_${string}`;
export const tipSeen = (app: Pick<AppApi, 'settings'>, id: TipId) => !!app.settings.seenHints?.includes(id);
export const markTip = (app: Pick<AppApi, 'settings' | 'updateSettings'>, id: TipId) => { if (!tipSeen(app, id)) app.updateSettings((s) => { s.seenHints = [...(s.seenHints ?? []), id]; }); };

/** Hinweis auf dem Titel, höchstens einer: hochkant auf dem Telefon das Drehen. Den Weg zum Home-Bildschirm erklärt ein eigenes Fenster (panels/install.ts). */
export const titleTip = (o: { tall: boolean; hints: boolean; seen: (id: TipId) => boolean }): 'tip_turn' | null => (o.hints && o.tall && !o.seen('tip_turn') ? 'tip_turn' : null);

// ---- Aufbewahrung
/** Fehlt die Auskunft (ältere Fassung, Fehler im Browser), bleibt es beim allgemeinen Text. */
export const storageOf = (app: AppApi): StorageState | null => { try { return (app as Partial<AppApi>).storage?.() ?? null; } catch { return null; } };
export const storageNote = (s: StorageState | null): string | null => (s?.mayExpire ? KEEP.expires : s?.persistence === 'denied' ? KEEP.tight : null);

export const saveFileName = (d: Date) => `rogue-duo-eclipse-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`;
function download(ui: Ui, file: File) { const url = URL.createObjectURL(file), a = h<HTMLAnchorElement>('a', { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); ui.toast('Spielstand als Datei gesichert.', 'good'); }
/** Kopie als Datei. Auf dem Telefon über das Teilen-Blatt („In Dateien sichern“): In der App vom Home-Bildschirm führt ein Download nirgendwohin. */
export async function saveCopy(ui: Ui): Promise<void> {
  const file = new File([ui.app.exportSave()], saveFileName(new Date()), { type: 'text/plain' }), data = { files: [file] };
  if (!ui.input.touch || !navigator.canShare?.(data)) return download(ui, file);
  try { await navigator.share(data); ui.toast('Spielstand gesichert.', 'good'); } catch (e) { if ((e as Error)?.name !== 'AbortError') download(ui, file); }
}
