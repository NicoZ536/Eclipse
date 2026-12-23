import type { AccountStatus } from '../../../contracts/app';
import type { BackupInfo } from '../../../contracts/meta';
import { MOVED_TO, moveLink } from '../../../app/move';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import { loadLine } from '../../core/ring';
import { btn } from '../../core/widgets';
import { icon } from '../../icons/icon';
import type { Page } from './folio';
import { heading } from './fields';
import { saveCopy, storageNote, storageOf } from './keep';

/** Technische Meldungen des JSON-Lesers helfen niemandem; eigene Meldungen des Speichers bleiben stehen. */
export const importProblem = (message: string | undefined) => (message && !/json|unexpected|undefined|not a |cannot/i.test(message) ? message : 'Dieser Text enthält keinen gültigen Spielstand.');

/** „heute, 14:05“, „gestern, 9:12“, sonst Datum mit Uhrzeit. */
export function backupTime(at: number, now: Date): string {
  const d = new Date(at), day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), days = Math.round((day(now) - day(d)) / 864e5), clock = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return days === 0 ? `heute, ${clock}` : days === 1 ? `gestern, ${clock}` : `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}, ${clock}`;
}
/** Ohne Anmeldung liegt alles nur hier; mit Konto ist die Kopie eine Zugabe. Ist noch unklar, ob jemand angemeldet ist, bleibt der Satz neutral. */
export const copyNote = (s: AccountStatus) => (s === 'active' || s === 'checking' ? 'Eine Kopie kannst du selbst aufbewahren oder auf ein anderes Gerät übertragen.' : 'Dein Fortschritt liegt nur auf diesem Gerät. Mit einer Kopie sicherst du ihn und kannst ihn auf ein anderes übertragen.');
export function vaultPage(ui: Ui): Page {
  const { app } = ui, problem = h('p.set-error', { role: 'alert', hidden: true }), complain = (t: string | null) => { problem.textContent = t ?? ''; problem.hidden = !t; };
  const area = h<HTMLTextAreaElement>('textarea.field', { rows: 3, placeholder: 'Gesicherten Text hier einfügen', 'aria-label': 'Spielstand zum Laden', spellcheck: 'false', autocapitalize: 'off', oninput: () => complain(null) });
  const load = async (text: string) => {
    if (text.trim().length < 8) return complain('Füge zuerst einen gesicherten Spielstand ein.');
    if (!await ui.confirm({ title: 'Spielstand ersetzen?', text: 'Alle Wanderer, Vorräte und Gebäude auf diesem Gerät werden durch den eingefügten Stand ersetzt. Dein jetziger Stand wird vorher gesichert und erscheint unter „Frühere Spielstände“.', yes: 'Ersetzen', danger: true })) return;
    const r = app.importSave(text.trim()); if (!r.ok) { ui.audio.ui('error'); return complain(importProblem(r.message)); }
    if (app.session || app.lobby.role) app.quitToTitle(); ui.audio.ui('success'); ui.toast('Spielstand geladen.', 'good');
  };
  const file = h<HTMLInputElement>('input', { type: 'file', accept: '.txt,.json,text/plain,application/json', hidden: true, onchange: () => { const f = file.files?.[0]; file.value = ''; if (!f) return; if (f.size > 8e6) return complain('Diese Datei ist zu groß für einen Spielstand.'); void f.text().then(load, () => complain('Die Datei ließ sich nicht lesen.')); } });
  // ---- Frühere Spielstände: das Gerät hebt gestaffelte Sicherungen auf
  const shelf = h('ul.backups', { 'aria-label': 'Frühere Spielstände' }, h('li.dim', loadLine('Wird geladen …')));
  const fill = async () => {
    let list: BackupInfo[]; try { list = await app.backups(); } catch { return void shelf.replaceChildren(h('li.dim', 'Die Sicherungen lassen sich gerade nicht lesen.')); }
    shelf.replaceChildren(...(list.length ? list.map((b) => h('li', h('div', h('b', b.summary || 'Ohne Wanderer'), h('small', backupTime(b.savedAt, new Date()))), btn(ui, 'Wiederherstellen', () => void restore(b), { tone: 'quiet', fk: 'backup-' + b.id }))) : [h('li.dim', 'Noch keine. Das Spiel legt sie von selbst an, während du spielst.')]));
  };
  const restore = async (b: BackupInfo) => {
    if (!await ui.confirm({ title: 'Diesen Stand wiederherstellen?', text: `${b.summary || 'Ohne Wanderer'}, ${backupTime(b.savedAt, new Date())}\n\nAlles, was du danach gespielt hast, wird ersetzt. Dein jetziger Stand wird vorher gesichert und erscheint in dieser Liste.${app.session ? ' Dein laufendes Spiel wird beendet.' : ''}`, yes: 'Wiederherstellen', danger: true })) return;
    const r = await app.restoreBackup(b.id); if (!r.ok) { ui.audio.ui('error'); ui.toast(r.message ?? 'Diese Sicherung lässt sich nicht wiederherstellen.', 'bad'); return void fill(); }
    ui.audio.ui('success'); ui.toast('Früherer Spielstand wiederhergestellt.', 'good');
  };
  void fill();
  // ---- Umzug: nur in der letzten Fassung der bisherigen Seite
  const move = async () => { const link = await moveLink(app.profile, MOVED_TO).catch(() => null); if (link) return void location.assign(link); ui.audio.ui('error'); complain('Dein Stand passt nicht in den Link. Sichere ihn als Datei und lade ihn auf der neuen Seite.'); };
  const el = h('div.set-cols',
    h('section.set-group', heading('Sichern', copyNote('guest')), h('div.set-actions', btn(ui, 'Als Datei sichern', () => void saveCopy(ui), { icon: 'save', tone: 'quiet' }), btn(ui, 'Text kopieren', () => void ui.copy(app.exportSave(), 'Spielstand kopiert.'), { icon: 'copy', tone: 'quiet' }), ...(MOVED_TO ? [btn(ui, 'Stand mitnehmen', () => void move(), { icon: 'portal', tone: 'primary' })] : [])),
      heading('Laden'), area, problem, h('div.set-actions', btn(ui, 'Text laden', () => void load(area.value), { tone: 'primary', cls: 'quiet' }), btn(ui, 'Datei wählen', () => file.click(), { icon: 'scroll', tone: 'quiet' }), file)),
    h('section.set-group', heading('Frühere Spielstände', 'Falls etwas schiefgegangen ist, kannst du zu einem älteren Stand zurück.'), shelf));
  // Bei jedem Öffnen neu gelesen: Die Antwort des Browsers trifft erst nach dem ersten Speichern ein.
  const warn = h('p.set-keep', { hidden: true }, icon('warn'), h('span')), head = el.firstElementChild!.firstElementChild!, lead = head.querySelector('p')!; head.after(warn);
  // Liegt alles auf dem Server, braucht es keine Warnung vor dem Löschen durch den Browser.
  const sync = () => { const { status, sync: state } = app.account.state, t = status === 'active' && state === 'saved' ? null : storageNote(storageOf(app)); lead.textContent = copyNote(status); warn.hidden = !t; lead.hidden = !!t; warn.lastElementChild!.textContent = t ?? ''; };
  sync(); return { el, sync };
}
