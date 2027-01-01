import type { Ctx, PanelView } from '../../core/module';
import { selectInput } from '../../ui/controls';
import { button, chooseFile, clear, download, h, iconButton, keyed } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { LINE, contextMenu, type MenuItem, openMenu } from '../../ui/menu';
import { type Deck } from './deck';
import { ghosts } from './ghosts';
import { TINT, lanes } from './lanes';
import { readFile, reportHtml } from './report';
import { type Happening, KINDS, type Kind, Tape, timeText } from './tape';
import { valueAt } from './watch';
import { pressing } from '../../ui/press';

const ALL = Object.keys(KINDS) as Kind[], LIVE = 'jetzt';
/** So viele Zeilen zeigt die Liste um die Marke herum */ const ROWS = 400;
/** Aus einer Aufnahme wird eine Prüfung; das Prüfzentrum hängt sich hier ein. */ export const hooks: { toTest: ((tape: Tape, id: string | null) => Promise<void>) | null } = { toTest: null };
/** Zeigt im offenen Fenster einen Zeitpunkt der laufenden Szene (Sprung vom Wächter). */ export let showLive: (t: number) => void = () => {};
/** Öffnet eine gesicherte Aufzeichnung im Fenster. */ export let showSaved: (id: string) => void = () => {};
const fileName = (s: string) => s.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'Aufzeichnung';

export function mountRecorder(ctx: Ctx, deck: Deck, host: HTMLElement, view: PanelView): void {
  host.classList.add('rc');
  let source = LIVE, tape: Tape | null = deck.tape, cursor = 0, follow = true, busy = false, stale = true, moved = -1; const hidden = new Set<Kind>(['anim', 'value']), failed = (e: unknown) => ctx.log('error', e instanceof Error ? e.message : String(e), e), replaying = () => (deck.replay && deck.replay.tape === tape ? deck.replay : null);
  const ghost = ghosts(ctx), find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Ereignisse suchen …', 'aria-label': 'Ereignisse suchen' });

  // ---- Zeitleiste
  const track = lanes({ tape: () => tape, kinds: () => ALL, cursor: () => cursor, now: () => (deck.replay?.world && deck.replay.tape === tape ? deck.replay.world.state.tick : null), split: () => replaying()?.split?.t ?? null, hidden: (k) => hidden.has(k), toggle: (k) => { if (!hidden.delete(k)) hidden.add(k); fillList(); }, seek: (t, end) => { seek(t); if (end) fillList(); } });
  const seek = (t: number) => { cursor = t; follow = source === LIVE && !!tape && t >= tape.ticks - 2; track.show(t); track.draw(); showState(); markRow(); };
  const showState = () => { if (tape && !follow && !replaying()) ghost.scene(tape, cursor); else ghost.clear(); ghost.map(tape, cursor); };

  // ---- Kopf: aufnehmen, melden, wählen
  const rec = h<HTMLButtonElement>('button.ed-btn.rc-rec', { type: 'button', onclick: () => { const was = deck.replay; if (deck.recording) deck.stop().then((id) => (id ? open(id, was) : undefined)).catch(failed); else { try { deck.start(); } catch (e) { failed(e); } } } }), oops = button('Das war ein Fehler', () => { const was = deck.replay; deck.catchIt().then((id) => { ctx.dialogs.toast('Die letzten Sekunden sind gesichert.', 'good'); return open(id, was); }).catch(failed); }, { icon: 'warn', title: 'Sichert die letzten Sekunden samt Bild und Meldungen (Strg+Umschalt+B)' });
  const pick = selectInput(() => [{ value: LIVE, label: deck.ready ? 'Laufende Szene' : 'Keine Szene' }, ...(source === 'fest' ? [{ value: 'fest', label: tape?.name || 'Eben aufgenommen' }] : []), ...deck.saved.map((d) => ({ value: d.id, label: d.name }))], () => source, (v) => void open(v), 'Aufzeichnung wählen'), state = h('span.rc-state');
  const act = (tapeNeeded: boolean, fn: () => unknown) => () => { if (tapeNeeded && !tape) return; Promise.resolve().then(fn).catch(failed); };
  const more = (): MenuItem[] => {
    const own = source !== LIVE; return [
      { label: 'Als Prüfung sichern', icon: 'test', disabled: !tape?.ticks || !hooks.toTest, run: act(true, () => hooks.toTest!(tape!, own ? source : null)) }, { label: 'Fehlerbericht sichern …', icon: 'export', disabled: !tape, run: act(true, saveReport) }, { label: 'Als Datei sichern', icon: 'save', disabled: !tape, run: act(true, () => download(`${fileName(tape!.name || tape!.place)}.aufnahme.json`, JSON.stringify(tape!.toFile()))) }, { label: 'Aus Datei laden …', icon: 'import', run: act(false, loadFile) },
      LINE, { label: 'Umbenennen …', icon: 'edit', disabled: !own, run: act(true, rename) }, { label: 'Bemerkung …', disabled: !own, run: act(true, note) }, { label: 'Löschen', icon: 'trash', danger: true, disabled: !own, run: act(false, drop) },
      LINE, { label: 'Rückschau', items: [10, 30, 60, 120, 300].map((s) => ({ label: s < 60 ? `${s} Sekunden` : `${s / 60} Minute${s > 60 ? 'n' : ''}`, checked: deck.settings.back === s, run: () => deck.set({ back: s }) })) }, { label: 'Bei Fehlern von selbst sichern', checked: deck.settings.auto, run: () => deck.set({ auto: !deck.settings.auto }) }, { label: 'Mitschreiben', checked: deck.settings.on, run: () => deck.set({ on: !deck.settings.on }) }, { label: 'Werte beobachten …', icon: 'eye', run: act(false, editPaths) },
    ];
  };
  const at = (e: MouseEvent, items: MenuItem[]) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); openMenu(items, r.left, r.bottom + 2); };
  host.append(h('div.ed-bar-row', rec, oops, h('span.rc-pick', pick.el), state, iconButton('more', 'Bericht, Datei, Prüfung, Einstellungen', (e) => at(e, more()))));

  // ---- Wiedergabe
  const go = (o: { to?: number; run?: boolean }) => { if (!tape) return; if (source === LIVE && o.to !== undefined && !deck.replay) { /* Die laufende Szene endet mit dem Neubeginn: Ihr Band bleibt hier offen. */ } const t = source === LIVE ? freeze() : tape; if (t) deck.play(t, o).catch(failed); };
  /** Macht aus dem laufenden Band eine feste Aufnahme, denn die Wiedergabe beginnt dieselbe Szene neu. */
  const freeze = (): Tape | null => { if (!tape?.ticks) return null; const t = Tape.fromFile(tape.toFile()); t.name = 'Laufende Szene'; tape = t; source = 'fest'; return t; };
  const time = h('span.ed-dim.rc-time'), transport = h('div.rc-transport'), banner = h('div.rc-banner', { role: 'status', hidden: true });
  let drawnBar = '';
  const drawTransport = () => {
    const r = replaying(), k = ctx.game.kit, paused = !!k?.clock.paused, n = tape?.ticks ?? 0, on = !!tape && n > 0;
    time.textContent = on ? `${timeText(cursor)} von ${timeText(n)}` : '';
    // Nur neu bauen, wenn sich ein Knopf ändert: Sonst verlöre das Suchfeld die Schreibmarke und ein Klick ginge ins Leere.
    const key = JSON.stringify([r?.state, r?.state === 'rushing' ? Math.floor(r.world!.state.tick / 600) : 0, !!r?.world, paused, on, r?.split?.t, r?.notes.length, n > 0 && r?.state === 'done' ? n : 0]); if (key === drawnBar) return; drawnBar = key;
    clear(transport,
      !r ? button('Im Spiel abspielen', () => go({ run: true }), { icon: 'play', primary: true, disabled: !on, title: 'Beginnt dieselbe Szene mit demselben Startwert neu und spielt die Eingaben Schritt für Schritt ein' })
        : r.state === 'loading' ? h('span.ed-dim', 'Szene entsteht …') : r.state === 'rushing' ? h('span.ed-dim', `Rechnet vor … ${timeText(r.world!.state.tick)}`)
          : h('div.ed-seg', iconButton('back', 'Einen Schritt zurück', () => go({ to: r.world!.state.tick - 1 })), iconButton(paused ? 'play' : 'pause', paused ? 'Weiter' : 'Anhalten', () => { if (paused && r.state === 'running') r.until = null; deck.toggle(); }, { disabled: r.state === 'done' }), iconButton('step', 'Einen Schritt weiter', () => { r.until = null; k!.clock.step(1); }, { disabled: r.state === 'done' })),
      button('Hierher springen', () => go({ to: cursor }), { disabled: !on || r?.state === 'loading', title: 'Rechnet die Szene schnell bis zur Marke nach und hält dort an' }),
      r && r.world && r.state !== 'rushing' ? button('Ab hier selbst spielen', () => { try { deck.takeOver(); } catch (e) { failed(e); } }, { icon: 'gameplay', title: 'Beendet die Wiedergabe; du steuerst ab diesem Schritt' }) : null, r ? iconButton('stop', 'Wiedergabe beenden', () => deck.quit()) : null,
      find, time);
    banner.hidden = !r || (r.state === 'loading' && !r.notes.length); if (r) { banner.className = `rc-banner ${r.split ? 'bad' : 'good'}`; clear(banner, icon(r.split ? 'warn' : 'check'), h('span', r.split ? `Abweichung ab Schritt ${r.split.t} (${timeText(r.split.t)}): ${r.split.parts.join(', ')}. ${r.split.text}` : r.state === 'done' ? `Alle ${n} Schritte stimmen mit der Aufnahme überein.` : 'Stimmt bisher mit der Aufnahme überein.', ...r.notes.map((x) => h('small', ` ${x}`))), r.split ? button('Zur Stelle', () => { seek(r.split!.t); go({ to: Math.max(0, r.split!.t - 1) }); }) : null); }
  };

  // ---- Liste
  const list = h('div.rc-list', { role: 'list' }), body = h('div.rc-body', list, ghost.el); let shown: Happening[] = [];
  host.append(transport, banner, track.el, body);
  const matches = () => { const q = find.value.trim().toLowerCase(); return (tape?.events ?? []).filter((e) => !hidden.has(e.k) && (!q || `${e.text} ${KINDS[e.k]}`.toLowerCase().includes(q))); };
  const row = (e: Happening) => { const el = h('div.rc-ev', { role: 'listitem', 'data-t': e.t, class: e.k, tabindex: '-1', onclick: () => { seek(e.t); pickActor(e); } }, h('time', timeText(e.t)), h('i', { style: `background:${TINT[e.k]}`, title: KINDS[e.k] }), h('span', e.text)); contextMenu(el, () => [{ label: 'Hierher springen', icon: 'play', run: () => { seek(e.t); go({ to: e.t }); } }, ...(e.x !== undefined ? [{ label: 'Stelle ansehen', icon: 'search', run: () => { ctx.game.mode = 'edit'; ctx.game.kit?.view.focus(e.x!, 1, e.z!, 3); } }] : []), { label: 'Einzelheiten …', icon: 'info', run: () => void ctx.dialogs.show(`${KINDS[e.k]} bei ${timeText(e.t)}`, (close) => [h('p', e.text), h('pre.co-stack', JSON.stringify({ schritt: e.t, figur: e.a, x: e.x, z: e.z, ...(e.d as object) }, null, 2)), h('div.ed-row.end', button('Schließen', close))]) }, { label: `Nur „${KINDS[e.k]}“ zeigen`, run: () => { for (const k of ALL) if (k !== e.k) hidden.add(k); hidden.delete(e.k); track.labels(); track.draw(); fillList(); } }, { label: 'Alles zeigen', run: () => { hidden.clear(); track.labels(); track.draw(); fillList(); } }]); return el; };
  const pickActor = (e: Happening) => { if (e.a !== undefined && ctx.game.kit?.world?.actor(e.a) && tape && ghost.fits(tape)) ctx.selection.set(`actor:${e.a}`); };
  const fillList = () => {
    const all = matches(); let i = all.length; if (!follow) { i = all.findIndex((e) => e.t > cursor); if (i < 0) i = all.length; } const from = Math.max(0, Math.min(all.length - ROWS, i - ROWS / 2)); shown = all.slice(from, from + ROWS);
    clear(list, shown.length ? shown.map(row) : h('p.ed-empty', !tape && deck.ready ? 'Das Spiel steht. Sobald es weiterläuft, wird von selbst mitgeschrieben.' : !tape ? (deck.settings.on ? 'Starte eine Szene, dann wird von selbst mitgeschrieben.' : 'Das Mitschreiben ist ausgeschaltet. Du findest es im Menü oben rechts.') : find.value || hidden.size === ALL.length ? 'Kein Ereignis passt zur Auswahl.' : deck.torn || 'Noch ist nichts geschehen.'));
    if (from > 0) list.prepend(h('small.rc-cut', `${from} frühere Ereignisse`)); if (follow) list.scrollTop = list.scrollHeight; else markRow(true);
  };
  const markRow = (centre = false) => { let best: Element | null = null; for (const r of list.querySelectorAll<HTMLElement>('.rc-ev')) { if (Number(r.dataset.t) <= cursor) best = r; r.classList.remove('on'); } if (follow || !best) return; best.classList.add('on'); best.scrollIntoView({ block: centre ? 'center' : 'nearest' }); };
  find.addEventListener('input', fillList);

  // ---- Handgriffe an Aufnahmen
  /** `was`: die Wiedergabe, als der Benutzer die Aufnahme verlangte */ const open = async (id: string, was = deck.replay) => { if (busy) return; busy = true; try { if (id === LIVE) { source = LIVE; tape = deck.tape; follow = true; cursor = tape?.ticks ?? 0; } else if (id !== 'fest') { const loaded = await deck.load(id); /* Wer inzwischen abspielt, sieht seine Wiedergabe: Das Fenster darf ihr das Band nicht unter der Anzeige wegtauschen. */ if (deck.replay && deck.replay !== was) { refresh(true); return; } tape = loaded; source = id; follow = false; cursor = tape.marks[tape.marks.length - 1]?.t ?? tape.from; } ghost.clear(); track.reset(); refresh(true); } catch (e) { failed(e); pick.refresh(); } finally { busy = false; } };
  const resave = async (label: string, change: (f: ReturnType<Tape['toFile']>) => void) => {
    const was = tape!.toFile(), now = structuredClone(was), id = source, go = async (f: typeof was) => { await deck.store(f, id); if (source === id && tape) { tape.name = f.name; tape.note = f.note; } pick.refresh(); }; change(now);
    if (now.name === was.name && now.note === was.note) return; await ctx.history.perform({ label: `Aufzeichnung „${was.name}“ ${label}`, scope: 'recorder', kind: 'store', redo: () => go(now), undo: () => go(was) });
  };
  const rename = async () => { const n = await ctx.dialogs.prompt({ title: 'Aufzeichnung umbenennen', label: 'Name', value: tape!.name }); if (n) await resave('umbenennen', (f) => { f.name = n; }); };
  const note = async () => { const n = await ctx.dialogs.prompt({ title: 'Bemerkung zur Aufzeichnung', label: 'Was ist passiert?', value: tape!.note, ok: 'Sichern' }); if (n !== null) await resave('beschreiben', (f) => { f.note = n; }); };
  const drop = async () => { const f = tape?.toFile(), id = source; if (!f) return; await ctx.history.perform({ label: `Aufzeichnung „${f.name}“ löschen`, scope: 'recorder', redo: () => deck.remove(id), undo: async () => { await deck.store(f, id); } }); await open(LIVE); ctx.dialogs.toast('Gelöscht. Strg+Z holt sie zurück.'); };
  const saveReport = async () => {
    const f = tape!.toFile(); if (source === LIVE) { f.picture = await deck.shot(); f.logs = ctx.logs.lines.slice(-60).map(({ at: a, level, from, text, count }) => ({ at: a, level, from, text, count })); } const words = await ctx.dialogs.prompt({ title: 'Fehlerbericht', label: 'Was war zu sehen, was hättest du erwartet?', value: f.note || f.marks[f.marks.length - 1]?.text || '', ok: 'Als Datei sichern' }); if (words === null) return;
    f.note = words; f.name ||= `Fehler in ${f.place}`; download(`${fileName(f.name)}.html`, reportHtml(f), 'text/html');
  };
  const loadFile = async () => { const f = await chooseFile('.json,.html,application/json,text/html'); if (!f) return; const t = Tape.fromFile(readFile(await f.text())), body_ = t.toFile(); body_.name ||= f.name.replace(/\.(aufnahme\.json|json|html)$/, ''); await open(await deck.store(body_)); };
  const editPaths = () => { const box = h<HTMLTextAreaElement>('textarea.ed-in', { rows: 6, 'aria-label': 'Werte', spellcheck: 'false', placeholder: 'player.hp\nrun.quest.done\nmood.danger' }), now = h('div.rc-now'); box.value = deck.settings.paths.join('\n'); const lines = () => [...new Set(box.value.split('\n').map((x) => x.trim()).filter(Boolean))], look = () => { const w = ctx.game.kit?.world, me = w?.actor(ctx.game.kit!.session!.localId); clear(now, w ? lines().map((p) => h('div', h('code', p), h('span', ` = ${JSON.stringify(valueAt(w.state, me, p)) ?? 'gibt es nicht'}`))) : null); }; box.addEventListener('input', look); look();
    return ctx.dialogs.show('Werte beobachten', (close) => [h('p', 'Jede Änderung dieser Werte erscheint in der Spur „Werte“. Einer je Zeile: player, run, mood oder actors.<Kennung>, dann Punkt und Feld.'), box, now, h('div.ed-row.end', button('Abbrechen', close), button('Übernehmen', () => { deck.set({ paths: lines() }); hidden.delete('value'); track.labels(); close(); }, { primary: true }))]); };

  // ---- Auffrischen
  let adopted: unknown = null;
  const refresh = (all = false) => {
    // Auch eine Wiedergabe, die an anderer Stelle begann (Belastungslauf, Konsole, Prüfung), gehört hierher.
    if (deck.replay && deck.replay !== adopted) { adopted = deck.replay; if (deck.replay.tape !== tape) { tape = deck.replay.tape; source = 'fest'; follow = false; track.reset(); all = true; } }
    if (source === LIVE && tape !== deck.tape) { tape = deck.tape; follow = true; track.reset(); all = true; } if (follow && tape) cursor = tape.ticks; const r = replaying(); // Die Marke läuft mit, solange die Wiedergabe sich bewegt; steht sie, gehört die Marke dem Benutzer.
    if (r?.world && r.state !== 'loading' && r.world.state.tick !== moved) { moved = r.world.state.tick; cursor = Math.min(tape!.ticks, moved); follow = false; } if (!r) moved = -1;
    rec.replaceChildren(icon(deck.recording ? 'stop' : 'record'), deck.recording ? `Beenden ${timeText((deck.tape?.ticks ?? 0) - deck.since!)}` : 'Aufnehmen'); rec.classList.toggle('on', deck.recording); rec.disabled = !deck.ready && !deck.recording; rec.title = keyed(deck.recording ? 'Beendet die Aufnahme und sichert sie (Strg+Umschalt+E)' : 'Zeichnet ab jetzt alles auf (Strg+Umschalt+E)'); oops.disabled = !deck.tape;
    state.textContent = deck.torn || (deck.tape && source === LIVE ? `Rückschau ${deck.settings.back} s läuft mit` : ''); state.title = deck.torn; pick.refresh(); drawTransport(); track.draw(); if (all) fillList(); else if (r) markRow(); showState();
  };
  const onChange = (what: 'state' | 'list') => { stale = true; if (what === 'list') pick.refresh(); }; deck.changed.add(onChange); view.tidy.add(() => { deck.changed.delete(onChange); ghost.clear(); track.dispose(); });
  let beat = 0, listed = 0; const timer = setInterval(() => { /* Knöpfe und Zeilen bleiben unter gedrückter Maus stehen, nur die Zeitleiste zeichnet weiter */ const grip = pressing(host); if (!view.visible || (grip && !grip.closest('canvas'))) return; beat++; const live = source === LIVE && follow, n = tape?.events.length ?? 0; if (stale || live || replaying()) { const list_ = stale || (live && n !== listed && beat % 4 === 0); stale = false; refresh(false); if (list_ && !(list.matches(':hover') && live)) { listed = n; fillList(); } } }, 120); view.tidy.add(() => clearInterval(timer));
  view.onVisible((on) => { if (on) { stale = true; refresh(true); } else ghost.clear(); }); showSaved = (id) => void open(id); showLive = (t) => { void open(LIVE).then(() => { follow = false; seek(t); fillList(); }); }; view.tidy.add(ctx.game.bus.on('gone', () => ghost.clear())); refresh(true);
}
