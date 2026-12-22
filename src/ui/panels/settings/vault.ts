import type { BackupInfo } from '../../../contracts/meta';
import { MOVED_TO, moveLink } from '../../../app/move';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import { btn } from '../../core/widgets';
import type { Page } from './folio';
import { heading } from './fields';

/** Prüft eine Adresse für den Vermittlungsserver; leer ist erlaubt. Liefert die Fehlermeldung oder null. */
export function signalingProblem(url: string, secure: boolean): string | null {
  const t = url.trim(); if (!t) return null; let u: URL; try { u = new URL(t); } catch { return 'Das ist keine vollständige Adresse. Beispiel: wss://mein-server.de/peerjs'; }
  if (u.protocol !== 'wss:' && u.protocol !== 'ws:') return 'Die Adresse muss mit wss:// beginnen.';
  return secure && u.protocol === 'ws:' && !['localhost', '127.0.0.1'].includes(u.hostname) ? 'Diese Seite ist verschlüsselt. Der Server muss über wss:// erreichbar sein.' : null;
}
/** Technische Meldungen des JSON-Lesers helfen niemandem; eigene Meldungen des Speichers bleiben stehen. */
export const importProblem = (message: string | undefined) => (message && !/json|unexpected|undefined|not a |cannot/i.test(message) ? message : 'Dieser Text enthält keinen gültigen Spielstand.');
export const saveFileName = (d: Date) => `rogue-duo-eclipse-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`;

/** „heute, 14:05“, „gestern, 9:12“, sonst Datum mit Uhrzeit. */
export function backupTime(at: number, now: Date): string {
  const d = new Date(at), day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), days = Math.round((day(now) - day(d)) / 864e5), clock = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return days === 0 ? `heute, ${clock}` : days === 1 ? `gestern, ${clock}` : `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}, ${clock}`;
}
export function vaultPage(ui: Ui): Page {
  const { app } = ui, problem = h('p.set-error', { role: 'alert', hidden: true }), complain = (t: string | null) => { problem.textContent = t ?? ''; problem.hidden = !t; };
  const area = h<HTMLTextAreaElement>('textarea.field', { rows: 3, placeholder: 'Gesicherten Text hier einfügen', 'aria-label': 'Spielstand zum Laden', spellcheck: 'false', autocapitalize: 'off', oninput: () => complain(null) });
  const download = () => { const url = URL.createObjectURL(new Blob([app.exportSave()], { type: 'text/plain' })), a = h<HTMLAnchorElement>('a', { href: url, download: saveFileName(new Date()) }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); ui.toast('Spielstand als Datei gesichert.', 'good'); };
  const load = async (text: string) => {
    if (text.trim().length < 8) return complain('Füge zuerst einen gesicherten Spielstand ein.');
    if (!await ui.confirm({ title: 'Spielstand ersetzen?', text: 'Alle Wanderer, Vorräte und Gebäude auf diesem Gerät werden durch den eingefügten Stand ersetzt. Sichere den jetzigen vorher, wenn du ihn behalten willst.', yes: 'Ersetzen', danger: true })) return;
    const r = app.importSave(text.trim()); if (!r.ok) { ui.audio.ui('error'); return complain(importProblem(r.message)); }
    if (app.session || app.lobby.role) app.quitToTitle(); ui.audio.ui('success'); ui.toast('Spielstand geladen.', 'good');
  };
  const file = h<HTMLInputElement>('input', { type: 'file', accept: '.txt,.json,text/plain,application/json', hidden: true, onchange: () => { const f = file.files?.[0]; file.value = ''; if (!f) return; if (f.size > 8e6) return complain('Diese Datei ist zu groß für einen Spielstand.'); void f.text().then(load, () => complain('Die Datei ließ sich nicht lesen.')); } });
  const urlProblem = h('p.set-error', { role: 'alert', hidden: true }), url = h<HTMLInputElement>('input.field', { type: 'url', placeholder: 'Öffentlicher Dienst', 'aria-label': 'Adresse des Vermittlungsservers', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: 'url', enterkeyhint: 'done', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') url.blur(); },
    onchange: () => { const p = signalingProblem(url.value, location.protocol === 'https:'); urlProblem.textContent = p ?? ''; urlProblem.hidden = !p; if (p) return ui.audio.ui('error'); app.updateSettings((s) => { s.signalingUrl = url.value.trim(); }); ui.toast(url.value.trim() ? 'Eigener Server wird verwendet.' : 'Der öffentliche Dienst wird verwendet.', 'good'); } }); url.value = app.settings.signalingUrl;
  // ---- Frühere Spielstände: das Gerät hebt gestaffelte Sicherungen auf
  const shelf = h('ul.backups', { 'aria-label': 'Frühere Spielstände' }, h('li.dim', 'Wird gelesen …'));
  const fill = async () => {
    let list: BackupInfo[]; try { list = await app.backups(); } catch { return void shelf.replaceChildren(h('li.dim', 'Die Sicherungen lassen sich gerade nicht lesen.')); }
    shelf.replaceChildren(...(list.length ? list.map((b) => h('li', h('div', h('b', b.summary || 'Ohne Wanderer'), h('small', backupTime(b.savedAt, new Date()))), btn(ui, 'Wiederherstellen', () => void restore(b), { tone: 'quiet', fk: 'backup-' + b.id }))) : [h('li.dim', 'Noch keine. Das Spiel legt sie von selbst an, während du spielst.')]));
  };
  const restore = async (b: BackupInfo) => {
    if (!await ui.confirm({ title: 'Diesen Stand wiederherstellen?', text: `${b.summary || 'Ohne Wanderer'}, ${backupTime(b.savedAt, new Date())}\n\nAlles danach Erlebte wird ersetzt. Dein jetziger Stand wird zuvor gesichert und erscheint in dieser Liste.${app.session ? ' Die laufende Reise endet.' : ''}`, yes: 'Wiederherstellen', danger: true })) return;
    const r = await app.restoreBackup(b.id); if (!r.ok) { ui.audio.ui('error'); ui.toast(r.message ?? 'Diese Sicherung lässt sich nicht wiederherstellen.', 'bad'); return void fill(); }
    ui.audio.ui('success'); ui.toast('Früherer Spielstand wiederhergestellt.', 'good');
  };
  void fill();
  // ---- Umzug: nur in der letzten Fassung der bisherigen Seite
  const move = async () => { const link = await moveLink(app.profile, MOVED_TO).catch(() => null); if (link) return void location.assign(link); ui.audio.ui('error'); complain('Dein Stand passt nicht in den Link. Sichere ihn als Datei und lade ihn auf der neuen Seite.'); };
  const el = h('div.set-cols',
    h('section.set-group', heading('Sichern', 'Dein Fortschritt liegt nur auf diesem Gerät. Eine Kopie schützt ihn und bringt ihn auf ein anderes.'), h('div.set-actions', btn(ui, 'Als Datei sichern', download, { icon: 'save', tone: 'quiet' }), btn(ui, 'Text kopieren', () => void ui.copy(app.exportSave(), 'Spielstand kopiert.'), { icon: 'copy', tone: 'quiet' }), ...(MOVED_TO ? [btn(ui, 'Stand mitnehmen', () => void move(), { icon: 'portal', tone: 'primary' })] : [])),
      heading('Laden'), area, problem, h('div.set-actions', btn(ui, 'Text laden', () => void load(area.value), { tone: 'primary', cls: 'quiet' }), btn(ui, 'Datei wählen', () => file.click(), { icon: 'scroll', tone: 'quiet' }), file)),
    h('section.set-group', heading('Frühere Spielstände', 'Falls etwas schiefging: Kehre zu einem älteren Stand zurück.'), shelf, heading('Vermittlungsserver', 'Er hilft zwei Wanderern beim ersten Verbinden im Koop. Danach sprecht ihr direkt miteinander. Leer lassen, solange du keinen eigenen betreibst.'), url, urlProblem));
  return { el, sync: () => { if (document.activeElement !== url && urlProblem.hidden) url.value = app.settings.signalingUrl; } };
}
