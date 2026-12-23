/**
 * Formularbausteine fürs Konto. Geheimes steht nur im Wert der Felder: nie in Attributen, Meldungen oder im Speicher,
 * und wird geleert, sobald es gebraucht wurde oder das Blatt sich schließt.
 */
import type { AccountResult } from '../../contracts/app';
import { LIMITS, type ApiErrorCode } from '../../contracts/net';
import type { Ui } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { loadRing } from '../core/ring';
import { icon } from '../icons/icon';
import { blamed, formatRecovery, waitText, type FieldId, type FormId } from './logic';

export interface Field { readonly id: FieldId; el: HTMLElement; input: HTMLInputElement; error(text: string | null): void; /** Passwort verdecken, Eingabe sperren */ hold(v: boolean): void; clear(): void }
let serial = 0;
interface FieldOpts { label: string; autocomplete: string; enter?: 'next' | 'go' | 'done'; first?: boolean; hint?: string; mode?: string }
function shell(id: FieldId, type: string, o: FieldOpts, extra?: Child, cls = ''): Field {
  const uid = `acc-${++serial}`, err = h('p.acc-error', { id: uid + '-e', hidden: true });
  const input = h<HTMLInputElement>('input.field', {
    id: uid, name: o.autocomplete === 'username' ? 'username' : id, type, autocomplete: o.autocomplete, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: o.enter ?? 'next', inputmode: o.mode, 'aria-required': 'true', 'data-autofocus': o.first,
    'aria-describedby': o.hint ? `${uid}-e ${uid}-h` : uid + '-e', oninput: () => error(null),
  });
  const error = (t: string | null) => { if (!t && err.hidden) return; err.textContent = t ?? ''; err.hidden = !t; if (t) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); };
  const el = h('div.acc-field', { class: cls }, h('label', { for: uid }, o.label), h('div.acc-input', input, extra), err, o.hint ? h('p.acc-hint', { id: uid + '-h' }, o.hint) : null);
  return { id, el, input, error, hold: (v) => { input.readOnly = v; }, clear: () => { input.value = ''; error(null); } };
}
export const nameField = (o: Partial<FieldOpts> = {}) => shell('name', 'text', { label: 'Name', autocomplete: 'username', ...o });
/** Schalter „zeigen“: Der Fokus bleibt im Feld, auf dem Telefon also auch die Tastatur offen. */
export function secretField(ui: Ui, id: FieldId, o: FieldOpts): Field {
  const flip = (v: boolean) => { const i = f.input, at = i.selectionStart; i.type = v ? 'text' : 'password'; eye.setAttribute('aria-pressed', String(v)); eye.replaceChildren(icon('eye')); if (document.activeElement === i && at !== null) requestAnimationFrame(() => i.setSelectionRange(at, at)); };
  const eye = h<HTMLButtonElement>('button.acc-eye', { type: 'button', 'aria-label': 'Passwort zeigen', 'aria-pressed': 'false', onpointerdown: (e: Event) => e.preventDefault(), onmousedown: (e: Event) => e.preventDefault(), onclick: () => { ui.click(); flip(f.input.type === 'password'); } }, icon('eye'));
  const f = shell(id, 'password', o, eye), hold = f.hold; f.hold = (v) => { if (v) flip(false); hold(v); }; const clear = f.clear; f.clear = () => { clear(); flip(false); };
  return f;
}
/** Der Code gliedert sich beim Tippen von selbst; mitten im Text bleibt der Cursor in Ruhe. */
export function recoveryField(o: Partial<FieldOpts> = {}): Field {
  const f = shell('code', 'text', { label: 'Wiederherstellungscode', autocomplete: 'off', ...o }, undefined, 'code'), i = f.input; i.placeholder = 'XXXXX-XXXXX-XXXXX-XXXXX'; i.setAttribute('autocapitalize', 'characters');
  const tidy = () => { const v = formatRecovery(i.value); if (v !== i.value) i.value = v; };
  i.addEventListener('input', () => { if (i.selectionStart === i.value.length) tidy(); }); i.addEventListener('blur', tidy); return f;
}

/** Überdauert das Formular, solange die Seite offen ist. Nie Eingaben außer dem Namen einer laufenden Anmeldung. */
export interface Memory { /** Ende der Wartezeit, die der Server verlangt */ until: number; /** ihr Grund */ text: string; /** laufende Anfrage */ flight: Promise<AccountResult<unknown>> | null; user: string }
/** Steht außer dem Namen schon etwas in den Feldern? Gilt auch für ein sichtbar geschaltetes Passwort. */
export const filled = (f: Form | null) => !!f && [...f.el.querySelectorAll<HTMLInputElement>('input:not([name="username"])')].some((i) => !!i.value);

export interface FormSpec<T> {
  id: FormId; fields: Field[]; /** Beschriftung des Knopfs */ submit: string; busy: string; tone?: 'primary' | 'danger'; label: string;
  /** erste Prüfung im Browser */ check(): Partial<Record<FieldId, string | null>>;
  send(): Promise<AccountResult<T>>; done(r: { ok: true } & T): void; /** nach jeder Ablehnung, wenn die Meldung steht */ failed?(code: ApiErrorCode): void;
  memory: Memory; /** Ein neues Formular übernimmt die laufende Anfrage des vorigen, statt eine zweite zuzulassen. */ resume?: boolean;
  /** während der Anfrage */ hold?(v: boolean): void;
  /** Enter sendet nicht, sondern führt nur zum Knopf (Endgültiges) */ careful?: boolean;
  /** Kontoname für die Passwortverwaltung, wo kein Namensfeld steht */ user?: string | null;
}
export interface Form { el: HTMLFormElement; fields: HTMLElement; side: HTMLElement; button: HTMLButtonElement; dispose(): void }
const SLOW_MS = 3000;

/** Echtes Formular mit Sperre, Wartezeit und Fehlerzuordnung. `below` steht unter den Feldern, `beside` unter dem Knopf. */
export function accountForm<T>(ui: Ui, o: FormSpec<T>, below: Child = null, beside: Child = null): Form {
  const m = o.memory; let pending = false, gone = false, tick: ReturnType<typeof setInterval> | undefined, slow: ReturnType<typeof setTimeout> | undefined;
  const text = h('span', o.submit), ring = loadRing(), button = h<HTMLButtonElement>(`button.btn.${o.tone ?? 'primary'}.acc-submit`, { type: 'submit' }, ring, text); ring.hidden = true;
  const note = h('p.acc-note', { role: 'alert' }), calm = h('p.acc-calm', { role: 'status' });
  /** Steht der Fokus schon im fehlerhaften Feld, liest niemand die neue Beschreibung vor; dann spricht diese Zeile. */ const loud = h('p.sr', { role: 'alert' });
  const waiting = () => m.until > performance.now();
  /** Ein echtes `disabled` würde dem Knopf den Fokus nehmen; Sperre und Ansage tragen deshalb die ARIA-Werte. */
  const paint = () => { const off = pending || waiting(); ring.hidden = !pending; text.textContent = pending ? o.busy : waiting() ? `Warte ${waitText(m.until - performance.now())}` : o.submit; button.toggleAttribute('data-off', off); button.setAttribute('aria-disabled', String(off)); el.toggleAttribute('data-pending', pending); };
  const say = (t: string) => { note.textContent = t; };
  const pause = () => { clearInterval(tick); tick = setInterval(() => { if (!waiting()) { clearInterval(tick); say(''); } paint(); }, 250); };
  const hold = (v: boolean) => { pending = v; clearTimeout(slow); calm.textContent = ''; if (v) slow = setTimeout(() => { calm.textContent = 'Gerade ist viel los. Einen Moment noch.'; }, SLOW_MS); for (const f of o.fields) f.hold(v); el.setAttribute('aria-busy', String(v)); o.hold?.(v); paint(); };
  const point = (f: Field, t: string) => { f.error(t); loud.textContent = ''; if (document.activeElement === f.input) requestAnimationFrame(() => { loud.textContent = t; }); f.input.focus({ preventScroll: true }); if (f.input.type === 'password') f.input.select(); reveal(f.el); };
  const send = async () => {
    if (pending || waiting()) return; ui.click(); say(''); const found = o.check(), bad = o.fields.filter((f) => { f.error(found[f.id] ?? null); return !!found[f.id]; });
    if (bad.length) { ui.audio.ui('error'); return point(bad[0]!, found[bad[0]!.id]!); }
    await follow(launch());
  };
  /** Wartezeit und Ende merkt sich die Anfrage selbst, auch wenn das Formular inzwischen fort ist. */
  const launch = (): Promise<AccountResult<T>> => {
    const p = (async () => o.send())().catch((): AccountResult<T> => ({ ok: false, code: 'internal', message: 'Das hat nicht geklappt. Versuche es noch einmal.' })).then((r) => { m.flight = null; if (r.ok) m.until = 0; else if (r.retryAfter) { m.until = performance.now() + r.retryAfter * 1000; m.text = r.message; } return r; });
    if (o.resume) m.flight = p; return p;
  };
  const follow = async (p: Promise<AccountResult<T>>) => {
    hold(true); const r = await p; if (gone) return; hold(false); if (r.ok) { for (const f of o.fields) if (f.id !== 'name') f.clear(); return o.done(r); }
    ui.audio.ui('error'); if (waiting()) pause(); paint(); const id = blamed(o.id, r.code), f = id && o.fields.find((x) => x.id === id); if (f) point(f, r.message); else { say(r.message); reveal(note); } o.failed?.(r.code);
  };
  const fields = h('div.acc-fields.scroll', o.user ? h('input.acc-user', { type: 'text', name: 'username', autocomplete: 'username', value: o.user, readonly: true, tabindex: '-1', 'aria-hidden': 'true' }) : null, o.fields.map((f) => f.el), below);
  const side = h('div.acc-side', note, calm, button, beside);
  // `post`: Selbst wenn das Skript ausfiele, stünde nie ein Passwort in der Adresse.
  const el = h<HTMLFormElement>('form.acc-form.scroll', { method: 'post', novalidate: true, 'aria-label': o.label, onsubmit: (e: Event) => { e.preventDefault(); void send(); } }, fields, side, loud);
  if (o.careful) el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); button.focus(); } });
  // Enter führt zum ersten leeren Feld, bevor es sendet: So tippt man sich auf dem Telefon mit „Weiter“ durch.
  else el.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return; const at = o.fields.findIndex((f) => f.input === e.target), next = o.fields.slice(at + 1).find((f) => !f.input.value); if (next) { e.preventDefault(); next.input.focus(); } });
  if (waiting()) { say(m.text); pause(); } paint(); if (o.resume && m.flight) void follow(m.flight as Promise<AccountResult<T>>);
  return { el, fields, side, button, dispose: () => { gone = true; clearInterval(tick); clearTimeout(slow); for (const f of o.fields) f.clear(); } };
}
/** Neues Passwort: Längenhinweis steht vorab da, nicht erst als Fehler. */
export const PASSWORD_HINT = `Mindestens ${LIMITS.passwordMin}\u00a0Zeichen.`;

/** Rollt nur innerhalb des Blatts. `scrollIntoView` verschöbe auf dem iPhone auch die Seite darunter. */
export function reveal(el: HTMLElement, pad = 6) {
  for (let p = el.parentElement; p && !p.classList.contains('acc-veil'); p = p.parentElement) {
    if (p.scrollHeight - p.clientHeight < 2 || !/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
    const a = p.getBoundingClientRect(), b = el.getBoundingClientRect(); if (b.top < a.top + pad || b.height > a.height) p.scrollTop -= a.top + pad - b.top; else if (b.bottom > a.bottom - pad) p.scrollTop += b.bottom - a.bottom + pad;
  }
}
