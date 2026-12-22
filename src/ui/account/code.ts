/** Blatt mit dem Wiederherstellungscode. Er erscheint nur hier und nur einmal; geschlossen wird erst nach dem Haken. */
import type { Ui } from '../core/ctx';
import { h } from '../core/dom';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { codeFile, codeGroups, formatRecovery, safeFile } from './logic';
import { plate, type Desk, type Sheet } from './desk';

/** Datei sichern. Als App vom Startbildschirm kennt das iPhone keine Downloads, dort hilft das Teilen-Menü. */
export async function saveFile(name: string, text: string): Promise<boolean> {
  const file = new File([text], name, { type: 'text/plain' }), alone = matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone;
  if (alone && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if ((e as DOMException).name === 'AbortError') return false; } }
  const url = URL.createObjectURL(file), a = h<HTMLAnchorElement>('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000); return true;
}

export function codeSheet(ui: Ui, desk: Desk, o: { code: string; name: string; /** nach „Passwort vergessen“ */ reset?: boolean }): Sheet {
  let kept = false; const groups = codeGroups(o.code);
  const go = btn(ui, 'Weiter', () => { if (kept) desk.close(); }, { tone: 'primary', disabled: true, cls: 'acc-submit' });
  const box = h<HTMLInputElement>('input', { type: 'checkbox', onchange: () => { kept = box.checked; go.disabled = !kept; ui.click(); } });
  const el = plate(ui, { title: 'Dein Wiederherstellungscode', glyph: 'scroll', cls: 'acc-code-sheet', alert: true, about: 'acc-code-lead acc-code-text acc-code-once' }, h('div.acc-code-body.scroll',
    h('p.acc-lead', { id: 'acc-code-lead' }, o.reset ? 'Dein neues Passwort gilt. Alle anderen Geräte sind abgemeldet. Der alte Code gilt nicht mehr, hier ist dein neuer.' : 'Wenn du dein Passwort vergisst, kommst du nur mit diesem Code wieder in dein Konto.'),
    h('div.acc-code', { id: 'acc-code-text' }, groups.map((g, i) => [i ? h('i', { 'aria-hidden': 'true' }, '-') : null, h('b', g)])),
    h('p.acc-once', { id: 'acc-code-once' }, icon('warn'), 'Du siehst diesen Code nur jetzt.'),
    h('div.acc-row', btn(ui, 'Kopieren', () => void ui.copy(formatRecovery(o.code), 'Code kopiert.'), { icon: 'copy', tone: 'quiet', fk: 'code-copy' }), btn(ui, 'Als Datei sichern', () => void saveFile(`eclipse-code-${safeFile(o.name) || 'konto'}.txt`, codeFile(o.name, o.code, Date.now())), { icon: 'save', tone: 'quiet', fk: 'code-file' })),
    h('div.acc-keep', h('label.acc-check', box, h('span.acc-tick', icon('check')), h('span', 'Ich habe ihn gesichert')), go)));
  const leave = (e: BeforeUnloadEvent) => { if (!kept) e.preventDefault(); }; addEventListener('beforeunload', leave);
  return { el, sudden: true, back: () => { if (!kept) { ui.audio.ui('error'); box.focus(); } return false; }, dispose: () => { removeEventListener('beforeunload', leave); el.replaceChildren(); } };
}
