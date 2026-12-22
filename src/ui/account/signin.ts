/** Anmelden, Registrieren und Einlösen des Wiederherstellungscodes in einem Fenster. */
import type { Ui } from '../core/ctx';
import { h } from '../core/dom';
import { tabs } from '../core/widgets';
import { accountForm, filled, nameField, PASSWORD_HINT, recoveryField, secretField, type Form } from './form';
import { cleanName, cleanRecovery, nameProblem, newPasswordProblem, passwordProblem, recoveryProblem } from './logic';
import { plate, plateHead, type Desk, type PlateOpts, type Sheet } from './desk';
import { codeSheet } from './code';
import { keepFocus } from './focus';

type Mode = 'login' | 'register' | 'recover';
export interface SignInOpts { /** wofür das Konto gerade gebraucht wird */ why?: string; mode?: Mode }
const PLAIN = 'Du brauchst keine Mailadresse, nur Name und Passwort. Vergisst du das Passwort, hilft nur dein Wiederherstellungscode.';
const LIST = [{ id: 'login' as Mode, label: 'Anmelden', icon: 'character' }, { id: 'register' as Mode, label: 'Registrieren', icon: 'quill' }];

export function signInSheet(ui: Ui, desk: Desk, o: SignInOpts, done: () => void): Sheet {
  const { account } = ui.app, host = h('div.acc-swap'), login = desk.memory('login'), shut = h('p.acc-plain', 'Zurzeit kann man keine neuen Konten anlegen.');
  let mode: Mode = o.mode ?? 'login', form: Form | null = null, win: HTMLElement | null = null, open = account.state.registration, name = login.flight ? login.user : account.state.name ?? '';
  /** Anfrage läuft: Reiter und Verweise ruhen. */ let busy = false; /** Ihr Ausgang darf nicht ins Leere laufen: Das Blatt bleibt. Eine Anmeldung darf man verlassen. */ let held = false; /** war hier schon ohne offenes Konto zu sehen */ let away = false;
  const link = (label: string, to: Mode) => h('button.acc-link', { type: 'button', onclick: () => { if (busy) return; ui.click(); show(to); } }, label);
  const back = () => { if (held) return false; if (mode === 'recover') { show('login'); return false; } return true; };
  const finish = (code?: string, reset = false) => { const user = account.state.name ?? name; if (code) desk.show(codeSheet(ui, desk, { code, name: user, reset }), done); else { ui.audio.ui('success'); desk.close(); } };
  const lock = () => { host.toggleAttribute('data-wait', busy); for (const b of host.querySelectorAll('.tab,.acc-link,[data-fk="acc-back"]')) if (busy) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };

  const build = (): Form => {
    const user = nameField({ first: !name }); user.input.value = name; user.input.addEventListener('input', () => { name = user.input.value; });
    const hold = (v: boolean) => { busy = v; held = v && mode !== 'login'; lock(); }, failed = () => sync();
    if (mode === 'recover') {
      const code = recoveryField({ first: !!name }), pw = secretField(ui, 'password', { label: 'Neues Passwort', autocomplete: 'new-password', enter: 'go', hint: PASSWORD_HINT });
      return accountForm(ui, { id: 'recover', label: 'Passwort neu setzen', fields: [user, code, pw], submit: 'Passwort setzen', busy: 'Wird geprüft …', hold, failed, memory: desk.memory('recover'),
        check: () => ({ name: nameProblem(name), code: recoveryProblem(code.input.value), password: newPasswordProblem(pw.input.value, name) }), send: () => account.recover(cleanName(name), cleanRecovery(code.input.value), pw.input.value), done: (r) => finish(r.recoveryCode, true) },
      null, h('p.acc-plain', 'Danach erhältst du einen neuen Code. Alle anderen Geräte werden abgemeldet.'));
    }
    if (mode === 'register') {
      const pw = secretField(ui, 'password', { label: 'Passwort', autocomplete: 'new-password', enter: 'go', first: !!name, hint: PASSWORD_HINT });
      return accountForm(ui, { id: 'register', label: 'Registrieren', fields: [user, pw], submit: 'Konto anlegen', busy: 'Wird angelegt …', hold, failed, memory: desk.memory('register'), check: () => ({ name: nameProblem(name), password: newPasswordProblem(pw.input.value, name) }), send: () => account.register(cleanName(name), pw.input.value), done: (r) => finish(r.recoveryCode) }, h('p.acc-plain', PLAIN));
    }
    const pw = secretField(ui, 'password', { label: 'Passwort', autocomplete: 'current-password', enter: 'go', first: !!name }); shut.hidden = open;
    return accountForm(ui, { id: 'login', label: 'Anmelden', fields: [user, pw], submit: 'Anmelden', busy: 'Wird geprüft …', hold, failed, memory: login, resume: true, check: () => ({ name: nameProblem(name), password: passwordProblem(pw.input.value) }), send: () => { login.user = cleanName(name); return account.login(login.user, pw.input.value); }, done: () => finish() },
      h('p.acc-plain', PLAIN), [link('Passwort vergessen', 'recover'), shut]);
  };
  const face = (): PlateOpts => ({ cls: 'acc-signin', close: () => desk.back(), about: o.why && mode !== 'recover' ? 'acc-why' : undefined, ...(mode === 'recover' ? { title: 'Passwort vergessen', glyph: 'lock', back: () => { if (!busy) show('login'); } } : { title: open ? 'Konto' : 'Anmelden', glyph: 'character', tabs: open ? tabs(ui, LIST, mode, show) : undefined }) });
  const show = (m: Mode) => {
    if (busy) return; const swapped = !!form; mode = m === 'register' && !open ? 'login' : m; form?.dispose(); form = build(); if (o.why && mode !== 'recover') form.fields.prepend(h('p.acc-why', { id: 'acc-why' }, o.why));
    win = plate(ui, face(), form.el); host.replaceChildren(win); lock(); if (!swapped) return;
    const at = (q: string) => host.querySelector<HTMLElement>(q), start = at(ui.input.device === 'touch' ? '.window-title h2' : '[data-autofocus]'); (mode === 'recover' ? start : at(`[data-fk="tab-${mode}"]`) ?? start)?.focus({ preventScroll: true });
  };
  /** Anderswo angemeldet: Das Blatt hat sich erübrigt. Öffnet oder schließt nur das Registrieren, wechselt der Kopf, die Eingaben bleiben. */
  const sync = () => {
    if (account.state.status !== 'active') away = true; else if (away && !busy) return desk.close();
    if (busy || open === account.state.registration) return; open = account.state.registration; shut.hidden = open; if (mode === 'register') return show('login'); if (mode === 'recover' || !win) return;
    const w = win, f = face(); w.setAttribute('aria-label', f.title); keepFocus(ui, w, () => w.querySelector('.window-head')!.replaceWith(plateHead(ui, f)));
  };
  show(mode); sync();
  return { el: host, back, outside: () => !held && !filled(form), sync, dispose: () => form?.dispose() };
}
