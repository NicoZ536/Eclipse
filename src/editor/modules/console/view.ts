import type { Command } from '../../core/commands';
import type { Ctx, PanelView } from '../../core/module';
import { jsonView } from '../../ui/controls';
import { button, clear, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { LINE, contextMenu, type MenuItem, openMenu } from '../../ui/menu';
import { commandForm } from './form';
import { argText, copyText, match, signature, toPlain, wants } from './lines';
import { chordOf, chordText } from '../../core/keys';
import { SHORTCUT_NAME, type Shortcut } from './memory';
import { type Row, type Shell } from './shell';
import { type Offer, type Suggestion, suggest } from './suggest';

const LEVELS = [['error', 'Fehler', 'warn'], ['warn', 'Warnungen', 'info'], ['info', 'Meldungen', 'console']] as const;
/** So viele Zeilen stehen höchstens im Dokument; ältere holt ein Knopf. */ const PAGE = 300;
const clockText = (at: number) => new Date(at).toLocaleTimeString('de-DE');

export function mountConsole(ctx: Ctx, shell: Shell, host: HTMLElement, view: PanelView): void {
  host.classList.add('co');
  const hidden = new Set<string>(['Bedienung']), off = new Set<Row['level']>(), open = new Set<number>(), drawn = new Map<number, { el: HTMLElement; key: string }>();
  let most = PAGE, stale = false, follow = true;

  // ---- Kopf
  const find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Meldungen durchsuchen …', 'aria-label': 'Meldungen durchsuchen' });
  const levels = LEVELS.map(([level, title, sign]) => { const n = h('span'), b = h<HTMLButtonElement>('button.co-lv', { type: 'button', class: level, title: `${title} ein- oder ausblenden`, 'aria-pressed': 'true', onclick: () => { if (!off.delete(level)) off.add(level); b.setAttribute('aria-pressed', String(!off.has(level))); draw(); } }, icon(sign), n); return { level, n, b }; });
  const say = (text: string) => ctx.dialogs.toast(text, 'good'), copy = (text: string) => navigator.clipboard.writeText(text).then(() => say('Kopiert'), () => ctx.dialogs.toast('Der Browser erlaubt das Kopieren gerade nicht.', 'bad'));
  const sources = (): MenuItem[] => [...new Set(['Eingabe', 'Editor', 'Spiel', 'Browser', 'Bedienung', ...shell.rows.map((r) => r.from)])].map((s) => ({ label: s === 'Bedienung' ? 'Bedienung (Befehle aus Menüs und Tasten)' : s, checked: !hidden.has(s), run: () => { if (!hidden.delete(s)) hidden.add(s); draw(); } }));
  const taping = h('button.co-tape', { type: 'button', hidden: true, title: 'Aufnahme beenden und als Kurzbefehl sichern', onclick: () => void endTape() }, icon('stop'), h('span'));
  const more = (): MenuItem[] => [
    { label: 'Neuer Kurzbefehl …', icon: 'plus', run: () => void editShortcut() }, { label: shell.tape ? 'Aufnahme beenden' : 'Makro aufnehmen', icon: 'record', run: () => { if (shell.tape) void endTape(); else { shell.tape = []; ctx.dialogs.toast('Alles, was du jetzt tust, wird zum Makro. Beenden oben in der Konsole.'); refresh(); } } },
    ...(shell.memory.shortcuts.length ? [LINE, ...shell.memory.shortcuts.map((s): MenuItem => ({ label: s.name, icon: 'pin', key: s.key, items: [{ label: 'Ausführen', icon: 'play', run: () => { if (wants(s.text)) put(`${s.name} `); else void enter(s.name); } }, { label: 'Bearbeiten …', icon: 'edit', run: () => void editShortcut(s) }, { label: 'Löschen', icon: 'trash', danger: true, run: () => shell.dropShortcut(s.name) }] }))] : []),
    LINE, { label: 'Alles Sichtbare kopieren', icon: 'copy', run: () => void copy(visible().map(rowText).join('\n')) }, { label: 'Eingaben vergessen', run: () => shell.memory.forget() }, { label: 'Leeren', icon: 'trash', run: () => shell.clear() },
  ];
  const at = (e: MouseEvent, items: MenuItem[]) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); openMenu(items, r.left, r.bottom + 2); };
  const list = h('div.co-list', { role: 'log', 'aria-live': 'off', tabindex: '-1' }), down = h('button.co-down', { type: 'button', hidden: true, title: 'Zu den neuesten Meldungen', onclick: () => { follow = true; list.scrollTop = list.scrollHeight; down.hidden = true; } }, icon('down'), 'Neueste');
  const browser = h('div.co-cmds', { hidden: true });
  host.append(h('div.ed-bar-row', find, ...levels.map((l) => l.b), taping, iconButton('filter', 'Herkunft wählen', (e) => at(e, sources())), iconButton('info', 'Alle Befehle ansehen', () => showCommands(!!browser.hidden)), iconButton('more', 'Kurzbefehle, Makros, Kopieren, Leeren', (e) => at(e, more()))), h('div.co-main', h('div.co-view', list, down), browser));

  // ---- Zeilen
  const shown = (r: Row) => !hidden.has(r.from) && !(r.kind === 'log' && off.has(r.level)) && !(r.kind === 'out' && r.level === 'error' && off.has('error'));
  const visible = () => { const q = find.value.trim().toLowerCase(); return shell.rows.filter((r) => shown(r) && (!q || `${r.text} ${r.from} ${r.stack ?? ''} ${r.has ? short(r.value) : ''}`.toLowerCase().includes(q))); };
  const short = (v: unknown): string => { const p = toPlain(v, 2); return typeof p === 'string' ? p : JSON.stringify(p)?.slice(0, 240) ?? ''; };
  const rowText = (r: Row) => `${clockText(r.at)} ${r.kind === 'in' ? '> ' : ''}${r.text}${r.has ? copyText(r.value) : ''}${r.count > 1 ? ` (${r.count}×)` : ''}${r.stack ? `\n${r.stack}` : ''}`;
  const build = (r: Row): HTMLElement => {
    const deep = !!r.has && typeof r.value === 'object' && r.value !== null, can: boolean = !!r.stack || deep, wide = open.has(r.id), flip = () => { if (!open.delete(r.id)) open.add(r.id); draw(); };
    const body = r.kind === 'out' && r.level !== 'error' ? (r.has ? (deep ? h('span.co-short', short(r.value)) : h('span.co-val', String(r.value))) : h('span.ed-dim', 'erledigt')) : h('span', r.text);
    const el = h('div.co-row', { class: `${r.kind} ${r.level}`, 'data-row': r.id }, h('i.co-sign', can ? h('button.ed-tw', { type: 'button', 'aria-expanded': String(wide), title: r.stack ? 'Stapel zeigen' : 'Aufklappen', onclick: flip }, icon(wide ? 'down' : 'right')) : r.kind === 'in' ? '›' : ''),
      h('div.co-text', body, r.count > 1 ? h('b.co-count', { title: 'So oft hintereinander gemeldet' }, `${r.count}×`) : null, r.has && !deep && r.kind === 'log' ? h('span.ed-dim', ` ${short(r.value)}`) : null,
        r.hints?.length ? h('div.co-hints', 'Meintest du ', ...r.hints.map((x) => h('button', { type: 'button', onclick: () => put(ctx.commands.get(x)?.args?.length ? `${x}()` : x, ctx.commands.get(x)?.args?.length ? 1 : 0) }, x))) : null,
        wide && r.stack ? h('pre.co-stack', r.stack) : null, wide && deep ? tree(r) : null),
      h('small.co-from', r.from === 'Eingabe' ? '' : r.from), h('time', clockText(r.at)), iconButton('copy', 'Kopieren', () => void copy(r.kind === 'out' && r.has ? copyText(r.value) : r.kind === 'in' ? r.text : rowText(r)), { cls: 'small co-copy' }));
    contextMenu(el, () => [{ label: 'Kopieren', icon: 'copy', run: () => void copy(r.has ? copyText(r.value) : r.text) }, ...(r.stack ? [{ label: 'Mit Stapel kopieren', run: () => void copy(rowText(r)) }] : []), ...(r.kind === 'in' || r.kind === 'menu' ? [LINE, { label: 'Noch einmal ausführen', icon: 'reload', run: () => void enter(r.text) }, { label: 'In die Eingabe übernehmen', icon: 'edit', run: () => put(r.text) }, { label: 'Als Kurzbefehl sichern …', icon: 'pin', run: () => void editShortcut({ name: '', text: r.text }) }] : [])]);
    return el;
  };
  const tree = (r: Row) => { const plain = toPlain(r.value); return jsonView(() => plain).el; };
  const draw = () => {
    stale = false; const all = visible(), l = all.slice(-most), keep = new Set(l.map((r) => r.id)), kids: Node[] = [];
    const count = { error: 0, warn: 0, info: 0 }; for (const r of shell.rows) if (r.kind === 'log' || r.level === 'error') count[r.level] += r.count;
    for (const x of levels) x.n.textContent = count[x.level] > 999 ? '999+' : String(count[x.level]);
    taping.hidden = !shell.tape; taping.lastElementChild!.textContent = shell.tape ? `Makro · ${shell.tape.length}` : '';
    if (all.length > l.length) kids.push(h('button.co-older', { type: 'button', onclick: () => { most += PAGE; follow = false; const from = list.scrollHeight - list.scrollTop; draw(); list.scrollTop = list.scrollHeight - from; } }, `${all.length - l.length} ältere zeigen`));
    for (const r of l) { const key = `${r.count}/${open.has(r.id)}/${r.at}`, have = drawn.get(r.id); if (have?.key === key) kids.push(have.el); else { const el = build(r); drawn.set(r.id, { el, key }); kids.push(el); } }
    for (const id of drawn.keys()) if (!keep.has(id)) drawn.delete(id);
    if (!l.length) kids.push(shell.rows.length && (find.value || off.size) ? h('p.ed-empty', 'Keine Meldung passt zur Auswahl.') : welcome());
    else if (!shell.memory.past.length && !shell.rows.some((r) => r.kind === 'in') && !find.value) kids.push(welcome());
    const same = kids.length === list.childNodes.length && kids.every((k, i) => k === list.childNodes[i]); if (!same) { const was = list.scrollTop; list.replaceChildren(...kids); list.scrollTop = was; }
    list.scrollTop = !follow ? list.scrollTop : list.lastElementChild?.classList.contains('co-welcome') ? 0 : list.scrollHeight; down.hidden = follow;
  };
  const example = (line: string, what: string) => h('button', { type: 'button', onclick: () => put(line) }, h('code', line), h('span', what));
  const welcome = () => h('div.co-welcome', h('p', 'Tippe unten einen Befehl. Vorschläge erscheinen von selbst, Tab übernimmt sie.'), example('scene.start("woods")', 'eine Szene beginnen'), example('game.setTimeScale(0.25)', 'Zeitlupe'), example('debug.snapshot()', 'Zustand festhalten'), example('help', 'alle Befehle'));
  list.addEventListener('scroll', () => { follow = list.scrollHeight - list.scrollTop - list.clientHeight < 24; down.hidden = follow; }, { passive: true });
  find.addEventListener('input', () => { most = PAGE; follow = true; draw(); });

  // ---- Eingabe mit Vorschlägen
  const box = h<HTMLTextAreaElement>('textarea.co-in', { rows: 1, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', placeholder: 'Befehl eingeben, z. B. scene.info', 'aria-label': 'Befehl eingeben', role: 'combobox', 'aria-expanded': 'false', title: 'Eingabe führt aus · Umschalt+Eingabe neue Zeile · Pfeiltasten Verlauf · Tab ergänzt' });
  const pop = h('div.co-pop', { hidden: true }), offers = h('div', { role: 'listbox' }), help = h('div.co-help'); pop.append(offers, help);
  const formKey = iconButton('settings', 'Angaben im Formular ausfüllen', () => void openForm());
  host.append(h('div.co-foot', pop, h('b', '›'), box, formKey, iconButton('history', 'Frühere Eingaben', (e) => at(e, pastMenu())), iconButton('play', 'Ausführen (Eingabe)', () => void enter())));
  let sug: Suggestion | null = null, pick = -1, back = -1, draft = '', running = false;
  const grow = () => { box.style.height = 'auto'; box.style.height = `${Math.min(140, box.scrollHeight)}px`; };
  const closePop = () => { sug = null; pick = -1; pop.hidden = true; box.setAttribute('aria-expanded', 'false'); };
  const drawPop = () => {
    formKey.disabled = !currentCommand()?.args?.length;
    if (!sug || (!sug.offers.length && !sug.help)) { pop.hidden = true; box.setAttribute('aria-expanded', 'false'); return; }
    pop.hidden = false; box.setAttribute('aria-expanded', String(sug.offers.length > 0));
    clear(offers, sug.offers.map((o, i) => h('button', { type: 'button', role: 'option', 'aria-selected': String(i === pick), onpointerdown: (e: Event) => { e.preventDefault(); accept(o); } }, icon(o.icon), h('span', o.label), h('small', o.note))));
    // Das Fenster ist oft niedrig: Die Liste nimmt nur den Platz darüber, sonst wäre der beste Treffer abgeschnitten.
    const c = sug.help?.command, a = c?.args?.[sug.help!.index]; offers.style.maxHeight = `${Math.max(56, Math.min(260, box.getBoundingClientRect().top - host.getBoundingClientRect().top - (c ? 44 : 12)))}px`;
    offers.children[Math.max(0, pick)]?.scrollIntoView({ block: 'nearest' }); offers.hidden = !sug.offers.length;
    clear(help, c ? [h('code', `${c.id}(`, ...(c.args ?? []).flatMap((x, i) => [i ? ', ' : '', h(i === sug!.help!.index ? 'b' : 'span', x.optional ? `[${x.name}]` : x.name)]), ')'), h('span', a ? `${a.name}: ${argText(a)}` : c.title)] : null); help.hidden = !c;
  };
  const look = () => { sug = suggest(ctx, shell.memory, box.value, box.selectionStart ?? 0); pick = -1; drawPop(); };
  const accept = (o: Offer) => {
    if (!sug) return; const v = box.value, next = v.slice(0, sug.from) + o.insert + v.slice(sug.to), mark = sug.from + o.insert.length - o.back; box.value = next; box.focus(); box.setSelectionRange(mark, mark); grow();
    if (o.back) look(); else closePop(); formKey.disabled = !currentCommand()?.args?.length;
  };
  const put = (text: string, fromEnd = 0) => { box.value = text; box.focus(); box.setSelectionRange(text.length - fromEnd, text.length - fromEnd); grow(); back = -1; if (fromEnd) look(); else { closePop(); formKey.disabled = !currentCommand()?.args?.length; } };
  const enter = async (text = box.value) => { if (!text.trim() || running) return; if (text === box.value) { box.value = ''; grow(); } back = -1; closePop(); follow = true; running = true; host.classList.add('busy'); try { await shell.enter(text); } finally { running = false; host.classList.remove('busy'); } };
  const recall = (step: number) => { const past = shell.memory.past; if (!past.length) return; if (back < 0) { if (step > 0) return; draft = box.value; back = past.length; } back += step; if (back >= past.length) { back = -1; box.value = draft; } else { back = Math.max(0, back); box.value = past[back]!; } box.setSelectionRange(box.value.length, box.value.length); grow(); closePop(); };
  const pastMenu = (): MenuItem[] => { const l = shell.memory.past.slice(-25).reverse(); return l.length ? [{ label: 'Verlauf durchsuchen …', icon: 'search', run: () => void searchPast() }, LINE, ...l.map((t) => ({ label: t.replace(/\s*\n\s*/g, '; ').slice(0, 90), run: () => put(t) }))] : [{ label: 'Noch keine Eingaben', disabled: true }]; };
  const searchPast = () => ctx.dialogs.show('Frühere Eingaben', (close) => {
    const q = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Suchen …', autofocus: true, 'aria-label': 'Frühere Eingaben durchsuchen' }), l = h('div.ed-pal-list'), fill = () => { const hit = [...shell.memory.past].reverse().filter((t) => match(t, q.value) > 0); clear(l, hit.length ? hit.map((t) => h('button', { type: 'button', onclick: () => { close(); put(t); } }, h('span', t))) : h('p.ed-empty', 'Nichts gefunden.')); };
    q.addEventListener('input', fill); fill(); return [q, l];
  });
  const currentCommand = (): Command | undefined => { const line = box.value.slice(0, box.selectionStart ?? 0).split(/[;\n]/).pop()!.trim(); return ctx.commands.get(/^[\w.-]+/.exec(line)?.[0] ?? ''); };
  const openForm = async (c = currentCommand()) => { if (!c) return; const line = await commandForm(ctx, c); if (line) await enter(line); box.focus(); };
  box.addEventListener('input', () => { grow(); back = -1; look(); }); box.addEventListener('click', () => { if (box.value) look(); }); box.addEventListener('blur', closePop);
  box.addEventListener('keydown', (e) => {
    const n = sug?.offers.length ?? 0, one = !box.value.includes('\n');
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (pick >= 0 && sug) accept(sug.offers[pick]!); else void enter(); }
    else if (e.key === 'Tab' && !e.shiftKey && n) { e.preventDefault(); accept(sug!.offers[Math.max(0, pick)]!); }
    else if (e.key === 'Escape' && sug) { e.preventDefault(); e.stopPropagation(); closePop(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const s = e.key === 'ArrowDown' ? 1 : -1; if (n && back < 0) { e.preventDefault(); pick = pick < 0 ? (s > 0 ? 0 : n - 1) : (pick + s + n) % n; drawPop(); } else if (one || back >= 0) { e.preventDefault(); recall(s); } }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && box.value) setTimeout(look);
    else if ((e.key === ' ' || e.code === 'Space') && (e.ctrlKey || /* am Mac wechselt ctrl+Leertaste die Tastatur */ e.altKey)) { e.preventDefault(); look(); }
  });

  // ---- Alle Befehle
  const filter = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Befehl suchen …', 'aria-label': 'Befehl suchen' }), table = h('div.ed-scroll');
  browser.append(h('div.ed-bar-row', filter, iconButton('close', 'Liste schließen', () => showCommands(false))), table);
  const showCommands = (on: boolean) => { browser.hidden = !on; if (on) { fillCommands(); filter.focus(); } };
  const fillCommands = () => {
    const q = filter.value.trim(), by = new Map<string, Command[]>(); for (const c of ctx.commands.all) if (!q || match(`${c.id} ${c.title} ${c.group}`, q) >= 1 && `${c.id} ${c.title} ${c.group}`.toLowerCase().includes(q.toLowerCase())) by.set(c.group, [...(by.get(c.group) ?? []), c]);
    clear(table, by.size ? [...by].sort(([a], [b]) => a.localeCompare(b, 'de')).map(([g, l]) => h('section', h('h3', g), ...l.map((c) => h('button', { type: 'button', title: `${signature(c)}${ctx.keys.of(c) ? `\nTaste: ${chordText(ctx.keys.of(c))}` : ''}`, onclick: () => (c.args?.length ? void openForm(c) : put(`${c.id}()`)) }, h('span', c.title), h('code', c.id))))) : h('p.ed-empty', 'Kein Befehl gefunden.'));
  };
  filter.addEventListener('input', fillCommands);

  // ---- Kurzbefehle
  const editShortcut = async (s: Shortcut = { name: '', text: '' }) => {
    const name = h<HTMLInputElement>('input.ed-in', { type: 'text', placeholder: 'z. B. boss', 'aria-label': 'Name' }), text = h<HTMLTextAreaElement>('textarea.ed-in', { rows: 7, placeholder: 'scene.start("woods", $1)\ngame.setTimeScale(2)', 'aria-label': 'Befehle', spellcheck: 'false' }), key = h<HTMLInputElement>('input.ed-in', { type: 'text', placeholder: 'Taste drücken', readonly: true, 'aria-label': 'Tastenkürzel' }), bad = h('p.ed-bad'); name.value = s.name; text.value = s.text; key.dataset.key = s.key ?? ''; key.value = chordText(key.dataset.key);
    key.addEventListener('keydown', (e) => { if (['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); const k = e.key === 'Backspace' || e.key === 'Delete' ? '' : chordOf(e); key.dataset.key = k; key.value = chordText(k); });
    await ctx.dialogs.show(s.name ? 'Kurzbefehl bearbeiten' : 'Neuer Kurzbefehl', (close) => {
      const save = () => { const n = name.value.trim(), t = text.value.trim(), clash = key.dataset.key && ctx.commands.all.find((c) => ctx.keys.of(c) === key.dataset.key && c.title !== `Kurzbefehl „${s.name}“`); if (!SHORTCUT_NAME.test(n)) { bad.textContent = 'Der Name ist ein Wort aus Buchstaben und Ziffern.'; name.focus(); return; } if (!t) { bad.textContent = 'Es fehlt mindestens ein Befehl.'; text.focus(); return; } if (clash) { bad.textContent = `${key.value} gehört schon zu „${clash.title}“.`; return; } if (n !== s.name && shell.memory.find(n)) { bad.textContent = 'Diesen Namen gibt es schon.'; return; } try { shell.saveShortcut({ name: n, text: t, ...(key.dataset.key ? { key: key.dataset.key } : {}) }, s.name || undefined); } catch (e) { bad.textContent = (e as Error).message; return; } close(); say(`„${n}“ gesichert`); };
      return [h('label.ed-label', 'Name, den du in die Konsole tippst', name), h('label.ed-label', { style: 'margin-top:8px' }, 'Befehle, einer je Zeile', text), h('small.co-hint', { style: 'padding:0' }, '$1, $2 … stehen für Angaben hinter dem Namen, @ für das gewählte Objekt.'), h('label.ed-label', { style: 'margin-top:8px' }, 'Tastenkürzel, wenn gewünscht (Entf löscht es)', key), bad, h('div.ed-row.end', button('Abbrechen', close), button('Sichern', save, { primary: true }))];
    });
  };
  const endTape = async () => { const l = shell.tape; shell.tape = null; refresh(); if (!l?.length) { ctx.dialogs.toast('Es wurde kein Befehl aufgenommen.'); return; } await editShortcut({ name: '', text: l.join('\n') }); };

  // ---- Auffrischen höchstens einmal je Bild und nur, wenn man es sieht
  const refresh = () => { if (stale) return; stale = true; if (view.visible) requestAnimationFrame(() => { if (stale) draw(); }); }, onChange = (all: boolean) => { if (all) { drawn.clear(); open.clear(); most = PAGE; } refresh(); if (all && !browser.hidden) fillCommands(); };
  shell.changed.add(onChange); view.tidy.add(() => shell.changed.delete(onChange));
  view.onVisible((on) => { if (on) { draw(); setTimeout(() => { if (view.visible && follow) list.scrollTop = list.scrollHeight; }); } }); view.onResize(() => { if (follow) list.scrollTop = list.scrollHeight; });
  formKey.disabled = true; draw();
  focusInput = () => { box.focus(); };
}
/** Schreibmarke in die Eingabe, sobald das Fenster offen ist */
export let focusInput: () => void = () => {};
