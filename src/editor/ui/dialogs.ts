import { button, h, type Child } from './dom';

export interface Dialogs {
  /** Rückfrage vor Folgenreichem; `false` bei Abbruch */ confirm(o: { title: string; text: string; ok?: string; danger?: boolean }): Promise<boolean>;
  /** Texteingabe; null = abgebrochen */ prompt(o: { title: string; /** Erklärung über dem Feld */ text?: string; label: string; value?: string; ok?: string; check?(v: string): string | null }): Promise<string | null>;
  /** Auswahl unter mehreren Wegen; null = abgebrochen */ choose<T extends string>(o: { title: string; text?: string; options: { value: T; label: string; danger?: boolean }[] }): Promise<T | null>;
  /** eigener Inhalt; `close` beendet ihn */ show(title: string, body: (close: () => void) => Child, wide?: boolean): Promise<void>;
  toast(text: string, tone?: 'info' | 'good' | 'bad'): void;
}
export function createDialogs(): Dialogs {
  const tray = h('div.ed-toasts', { role: 'status' }); document.body.append(tray);
  const open = <T>(title: string, build: (done: (v: T) => void) => Child, none: T, wide = false) => new Promise<T>((ok) => {
    let over = false; const d = h<HTMLDialogElement>('dialog.ed-dialog', { class: wide ? 'wide' : '' }), done = (v: T) => { if (over) return; over = true; d.close(); d.remove(); ok(v); }; d.append(h('h2', title), h('div.ed-dialog-body', build(done))); d.addEventListener('cancel', (e) => { e.preventDefault(); done(none); }); d.addEventListener('close', () => done(none)); d.addEventListener('keydown', (e) => { /* Safari behält Esc im Suchfeld für sich, auch wenn es leer ist: Der Dialog ginge nicht zu */ const t = e.target as HTMLInputElement; if (e.key === 'Escape' && t.type === 'search' && !t.value) { e.preventDefault(); done(none); } }); document.body.append(d); d.showModal(); d.querySelector<HTMLElement>('[autofocus]')?.focus();
  });
  return {
    confirm: (o) => open<boolean>(o.title, (done) => [h('p', o.text), h('div.ed-row.end', button('Abbrechen', () => done(false)), button(o.ok ?? 'Weiter', () => done(true), { primary: !o.danger, danger: o.danger }))], false),
    prompt: (o) => open<string | null>(o.title, (done) => {
      const i = h<HTMLInputElement>('input.ed-in', { type: 'text', autofocus: true, 'aria-label': o.label }), bad = h('p.ed-bad'); i.value = o.value ?? ''; const go = () => { const why = o.check?.(i.value) ?? (i.value.trim() ? null : 'Hier fehlt eine Angabe.'); if (why) { bad.textContent = why; i.focus(); } else done(i.value.trim()); };
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } }); /* gleich beim Fokus: Wer sofort tippt, ersetzt den Vorschlag, statt ihn zu ergänzen */ i.addEventListener('focus', () => i.select(), { once: true }); return [o.text ? h('p.ed-dim', o.text) : null, h('label.ed-label', o.label, i), bad, h('div.ed-row.end', button('Abbrechen', () => done(null)), button(o.ok ?? 'Übernehmen', go, { primary: true }))];
    }, null),
    choose: <T extends string>(o: { title: string; text?: string; options: { value: T; label: string; danger?: boolean }[] }) => open<T | null>(o.title, (done) => [o.text ? h('p', o.text) : null, h('div.ed-col', ...o.options.map((x) => button(x.label, () => done(x.value), { danger: x.danger }))), h('div.ed-row.end', button('Abbrechen', () => done(null)))], null),
    show: (title, body, wide) => open<void>(title, (done) => body(() => done()), undefined, wide),
    toast(text, tone = 'info') { const t = h(`div.ed-toast.${tone}`, text); tray.append(t); while (tray.children.length > 4) tray.firstChild!.remove(); setTimeout(() => t.remove(), tone === 'bad' ? 9000 : 4000); },
  };
}
