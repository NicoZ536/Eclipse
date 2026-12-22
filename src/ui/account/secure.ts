/** Blätter hinter dem Passwort: Passwort ändern, neuer Wiederherstellungscode, Konto löschen. */
import type { Ui } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { btn } from '../core/widgets';
import { accountForm, filled, PASSWORD_HINT, secretField, type Form, type FormSpec } from './form';
import { newPasswordProblem, passwordProblem } from './logic';
import { plate, type Desk, type Sheet } from './desk';
import { codeSheet } from './code';

type Shared = Pick<FormSpec<unknown>, 'hold' | 'failed' | 'memory'> & { user: string };
/** Solange eine Anfrage läuft, bleibt das Blatt stehen: Ihr Ausgang, etwa ein neuer Code, darf nicht ins Leere laufen. */
function sheet(ui: Ui, desk: Desk, o: { title: string; glyph: string; cls?: string }, make: (s: Shared) => Form, above?: Child): Sheet {
  const { account } = ui.app, user = account.state.name ?? ''; let held = false;
  /** Ohne Anmeldung hilft hier kein Passwort mehr: gleich zum Anmelden. */
  const lost = () => void desk.signIn({ why: 'Deine Anmeldung ist abgelaufen. Melde dich neu an.' });
  const sync = () => { const s = account.state.status; if (held) return; if (s === 'expired') lost(); else if (s === 'guest' || s === 'unavailable') desk.close(); };
  // Der Server zählt Fehlversuche über alle Passwortabfragen eines Kontos gemeinsam, also gilt auch die Wartezeit für alle drei Blätter.
  const form = make({ user, memory: desk.memory('secret|' + user), hold: (v) => { held = v; }, failed: (code) => { if (code === 'unauthorized') lost(); else sync(); } }); if (above) form.fields.prepend(...[above].flat() as Node[]);
  return { el: plate(ui, { ...o, close: () => desk.back() }, form.el), back: () => !held, outside: () => !held && !filled(form), sync, dispose: () => form.dispose() };
}

export function passwordSheet(ui: Ui, desk: Desk, /** gelungen, andere Geräte sind abgemeldet */ done: () => void): Sheet {
  const { account } = ui.app;
  return sheet(ui, desk, { title: 'Passwort ändern', glyph: 'lock' }, (s) => {
    const now = secretField(ui, 'current', { label: 'Bisheriges Passwort', autocomplete: 'current-password', first: true }), next = secretField(ui, 'next', { label: 'Neues Passwort', autocomplete: 'new-password', enter: 'go', hint: PASSWORD_HINT });
    const same = () => (now.input.value && now.input.value === next.input.value ? 'Das ist dein bisheriges Passwort.' : null);
    return accountForm(ui, { ...s, id: 'password', label: 'Passwort ändern', fields: [now, next], submit: 'Passwort ändern', busy: 'Wird geändert …', check: () => ({ current: passwordProblem(now.input.value), next: newPasswordProblem(next.input.value, s.user) ?? same() }),
      send: () => account.changePassword(now.input.value, next.input.value), done: () => { ui.audio.ui('success'); desk.close(); ui.toast('Dein neues Passwort gilt. Alle anderen Geräte sind abgemeldet.', 'good'); done(); } }, null, h('p.acc-plain', 'Alle anderen Geräte werden dabei abgemeldet. Dein Wiederherstellungscode bleibt gültig.'));
  });
}

export function newCodeSheet(ui: Ui, desk: Desk): Sheet {
  const { account } = ui.app;
  return sheet(ui, desk, { title: 'Neuer Wiederherstellungscode', glyph: 'scroll' }, (s) => {
    const pw = secretField(ui, 'password', { label: 'Passwort', autocomplete: 'current-password', enter: 'go', first: true });
    return accountForm(ui, { ...s, id: 'code', label: 'Neuer Wiederherstellungscode', fields: [pw], submit: 'Code ausstellen', busy: 'Wird geprüft …', check: () => ({ password: passwordProblem(pw.input.value) }), send: () => account.newRecoveryCode(pw.input.value), done: (r) => desk.show(codeSheet(ui, desk, { code: r.recoveryCode, name: s.user })) },
      h('p.acc-plain', 'Der bisherige Code gilt dann nicht mehr. Der neue wird nur einmal angezeigt.'));
  });
}

export function deleteSheet(ui: Ui, desk: Desk): Sheet {
  const { account } = ui.app;
  const fate = h('div.acc-fate', h('div', h('h3', 'Das wird gelöscht'), h('ul', h('li', `Dein Konto und der Name ${account.state.name ?? ''}`), h('li', 'Alle Spielstände auf dem Server, auch die älteren'), h('li', 'Die Anmeldung auf jedem Gerät'))), h('div', h('h3', 'Das bleibt'), h('ul', h('li', 'Der Spielstand auf diesem Gerät, dann ohne Konto'))));
  return sheet(ui, desk, { title: 'Konto löschen', glyph: 'warn', cls: 'acc-delete' }, (s) => {
    const pw = secretField(ui, 'password', { label: 'Passwort zur Bestätigung', autocomplete: 'current-password', enter: 'done', first: true });
    return accountForm(ui, { ...s, id: 'delete', label: 'Konto löschen', fields: [pw], submit: 'Endgültig löschen', busy: 'Wird gelöscht …', tone: 'danger', careful: true, check: () => ({ password: passwordProblem(pw.input.value) }), send: () => account.deleteAccount(pw.input.value),
      done: () => { desk.close(); ui.toast('Dein Konto ist gelöscht. Der Spielstand auf diesem Gerät bleibt.', 'info'); } }, null, btn(ui, 'Behalten', () => desk.back(), { tone: 'ghost', cls: 'acc-stay' }));
  }, fate);
}
