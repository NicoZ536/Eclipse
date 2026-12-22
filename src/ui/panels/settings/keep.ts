/**
 * Aufbewahrung des Spielstands und Startart des Spiels: alle Texte dazu, einmalige Hinweise und das Sichern einer Kopie an einem Ort.
 * Safari trennt den Speicher von Tab und Home-Bildschirm und darf den des Tabs nach längerer Pause löschen.
 */
import type { AccountStatus, AppApi } from '../../../contracts/app';
import type { StorageState } from '../../../contracts/meta';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';

export const KEEP = {
  expires: 'Safari kann deinen Spielstand löschen, wenn du das Spiel länger nicht öffnest. Sichere eine Kopie. Auf dem Home-Bildschirm hat das Spiel einen eigenen Speicher: Übertrage den Stand dorthin als Text.',
  tight: 'Dein Browser kann den Spielstand löschen, wenn der Speicherplatz knapp wird. Sichere ab und zu eine Kopie.',
  afterRun: 'Safari kann deinen Spielstand löschen, wenn du das Spiel länger nicht öffnest.',
  install: 'So spielst du ohne Adressleiste: „Teilen“, dann „Zum\u00a0Home-Bildschirm“.', installAccount: 'Dort meldest du dich wieder an.', installGuest: 'Kopiere vorher deinen Stand oder melde dich an.', installCopy: 'Kopiere vorher deinen Stand.',
  turn: 'Im Querformat siehst du mehr vom Kampf.',
  mute: 'Hörst du nichts? Auf dem iPhone bleibt das Spiel stumm, solange der Lautlosmodus (Stummschalter) an ist.',
} as const;

// ---- einmalige Hinweise, gemerkt neben den Einführungshinweisen des Kampfes
export type TipId = 'tip_install' | 'tip_turn' | 'tip_keep';
export const tipSeen = (app: Pick<AppApi, 'settings'>, id: TipId) => !!app.settings.seenHints?.includes(id);
export const markTip = (app: Pick<AppApi, 'settings' | 'updateSettings'>, id: TipId) => { if (!tipSeen(app, id)) app.updateSettings((s) => { s.seenHints = [...(s.seenHints ?? []), id]; }); };

/** Was der Browser über sich verrät; für Tests austauschbar. */
export interface Env { ua: string; /** Web-App: vom Home-Bildschirm gestartet */ app: boolean }
export const env = (): Env => ({ ua: navigator.userAgent, app: (navigator as { standalone?: boolean }).standalone === true || ['standalone', 'fullscreen'].some((m) => matchMedia(`(display-mode: ${m})`).matches && !document.fullscreenElement) });
/** Safari auf dem iPhone als gewöhnlicher Tab. Andere Browser und eingebettete Ansichten bieten den Weg zum Home-Bildschirm nicht verlässlich an. */
export const inIphoneTab = (e: Env) => !e.app && /iPhone|iPod/.test(e.ua) && /Version\/[\d.]+.* Safari\//.test(e.ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\//.test(e.ua);
/**
 * Welcher Hinweis auf dem Titel ansteht, höchstens einer. Hochkant zählt zuerst das Drehen. Der Weg zum Home-Bildschirm wartet, bis feststeht, wo der Stand liegt,
 * und tritt zurück, solange eine erloschene Anmeldung wichtiger ist.
 */
export function titleTip(o: { iphoneTab: boolean; tall: boolean; hints: boolean; seen: (id: TipId) => boolean; status?: AccountStatus }): 'tip_turn' | 'tip_install' | null {
  if (!o.hints) return null; if (o.tall && !o.seen('tip_turn')) return 'tip_turn'; return o.iphoneTab && !o.seen('tip_install') && o.status !== 'checking' && o.status !== 'expired' ? 'tip_install' : null;
}
/** Der Home-Bildschirm hat einen eigenen Speicher: Mit Konto liegt der Stand dort nach dem Anmelden bereit, als Gast muss er mit. */
export function tipText(tip: 'tip_turn' | 'tip_install', status: AccountStatus, hero: boolean): { lines: string[]; copy: boolean } {
  if (tip === 'tip_turn') return { lines: [KEEP.turn], copy: false }; if (status === 'active') return { lines: [KEEP.install, KEEP.installAccount], copy: false };
  return hero ? { lines: [KEEP.install, status === 'unavailable' ? KEEP.installCopy : KEEP.installGuest], copy: true } : { lines: [KEEP.install], copy: false };
}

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
