import { askWhen, whenText } from './when';
import { isOwn } from '../../../../pack/shape/cutscenes';
import * as L from '../../../core/layout';
import type { PanelDef } from '../../../core/module';
import { button, clear, h, iconButton } from '../../../ui/dom';
import { icon } from '../../../ui/icons';
import { type MenuItem, openMenu } from '../../../ui/menu';
import type { Editor } from '../editor';
import { cutIndex } from '../model';
import { board, coverOf } from './board';
import { type Column, cards, column, poseSeat } from './cards';
import type { CardTools, PoseSeat } from './contract';
import * as F from './frame';

export type Look = 'einfach' | 'genau'; /** Anordnungen; „bewegen“ gibt der Zeitleiste einer Figur mehr Höhe */ type Place = Look | 'bewegen';
const KEY = 'eclipse-editor-film', CARDS = 'cutscene.cards';
/** Gemerkte Ansicht und die selbst gezogenen Größen je Ansicht */
interface Kept { look: Look; sizes: Partial<Record<Place, number[]>> }
const read = (): Kept => { try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Kept> | null, ok = (l: unknown) => Array.isArray(l) && l.length === 2 && l.every((x) => typeof x === 'number' && x > 0.05 && x < 0.95), s = o?.sizes ?? {}; return { look: o?.look === 'genau' ? 'genau' : 'einfach', sizes: { ...(ok(s.einfach) ? { einfach: s.einfach! } : {}), ...(ok(s.genau) ? { genau: s.genau! } : {}), ...(ok(s.bewegen) ? { bewegen: s.bewegen! } : {}) } }; } catch { return { look: 'einfach', sizes: {} }; } };
const write = (k: Kept) => { try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* gilt dann nur bis zum Schließen */ } };

/** Platz für die Karten rechts neben dem Bild. Ihr Inhalt gehört dem Filmfenster und zieht hierher um, solange beide offen sind. */
const slot: { host: HTMLElement | null; tell: (() => void) | null } = { host: null, tell: null };
export const cardsPanel = (): PanelDef => ({ id: CARDS, title: 'Gestalten', icon: 'edit', group: 'create', home: 'right', min: { w: 220, h: 160 }, hint: 'Karten der einfachen Filmbearbeitung: Kamera, Figuren, Text, Klang, Stimmung', mount(host, view) { slot.host = host; host.append(h('p.ed-empty.fi-idle', 'Öffne einen Film im Fenster „Film“. Hier stellst du dann Kamera, Figuren, Text, Klang und Stimmung ein.')); slot.tell?.(); view.tidy.add(() => { slot.host = null; slot.tell?.(); }); } });

export interface Shell { readonly look: Look; /** Umschalter für die Leiste der jeweiligen Ansicht */ toggle(): HTMLElement; /** läuft der Film gerade im Spiel? */ readonly showing: boolean; /** Fehler neben dem Bild statt nur in der Konsole */ go(f: () => unknown): void; run(id: string): Promise<void>; draw(): void; time(): void; frame(): void; pick(): void; dispose(): void; column: Column }
export interface ShellOptions { root: HTMLElement; /** Ansicht „Genau“ */ exact: HTMLElement; newFilm(): unknown; elsewhere(): unknown; /** Menü eines Films in der Startansicht */ filmMenu(id: string): MenuItem[]; more(): MenuItem[]; load(): unknown; wide(): void; useText(id: string): string; /** Ansicht gewechselt */ changed(): void }
/** Rahmen der Filmbearbeitung: Umschalter, Anordnung mit großem Bild, Startansicht, Bilderleiste, Karten und alles, was über dem Bild steht. */
export function shell(ed: Editor, o: ShellOptions): Shell {
  const { ctx } = ed, fail = (e: unknown) => ctx.log('error', e instanceof Error ? e.message : String(e)), go = (f: () => unknown) => { try { const r = f(); if (r instanceof Promise) r.catch(fail); } catch (e) { fail(e); } };
  const kept = read(); let showing = false, gone = false;

  // ---- Über dem Bild: Fehler, Hinweise, Rückweg zur Filmkamera
  const note = h('div.fi-note', { role: 'status', hidden: true }), alarm = h('div.fi-alarm', { role: 'alert', hidden: true }), over = h('div.fi-over', note, alarm); let saidAt = ed.doc, asking: { text: string; cancel?: () => void } | null = null, noted = ''; ctx.viewport?.stage.append(over);
  const seen = () => !!ed.id || showing || !!ed.busy, say = (text: string) => { clear(alarm, icon('warn'), h('span', text), iconButton('close', 'Meldung schließen', () => { alarm.hidden = true; }, { cls: 'small' })); alarm.hidden = false; saidAt = ed.doc; };
  const offLogs = ctx.logs.on((l) => { if (!l || l.level !== 'error' || !seen()) return; say(l.from === 'Spiel' ? `Im Spiel ist ein Fehler aufgetreten: ${l.text}` : l.text); /* Die Meldung steht jetzt am Bild, zweimal braucht sie niemand */ if (document.querySelector('[data-panel=viewport]')?.isConnected) setTimeout(() => { for (const t of document.querySelectorAll('.ed-toast.bad')) if (t.textContent === l.text) t.remove(); }); });
  const esc = (e: KeyboardEvent) => { if (e.key !== 'Escape' || !asking) return; e.preventDefault(); e.stopImmediatePropagation(); const { cancel } = asking; prompt(null); go(() => cancel?.()); }; let heard: Window[] = [];
  function prompt(text: string | null, cancel?: () => void) { for (const w of heard) w.removeEventListener('keydown', esc, true); heard = []; asking = text === null ? null : { text, cancel }; if (asking) { heard = [window, ...(ctx.game.kit ? [ctx.game.kit.window as unknown as Window] : [])]; for (const w of heard) w.addEventListener('keydown', esc, true); } drawNote(); }
  function drawNote() {
    const p = ed.part, busy = ed.busy ? 'Der Film wird geladen …' : p?.busy ?? '', free = !!p?.free && kept.look === 'einfach' && !!ed.id, key = JSON.stringify([asking?.text, showing, busy, free]); if (key === noted) return; noted = key;
    if (asking) clear(note, h('span', asking.text), button('Abbrechen', () => { const c = asking?.cancel; prompt(null); go(() => c?.()); })); else if (showing) clear(note, h('span', 'So läuft der Film im Spiel.'), button('Zurück zum Film', () => go(() => ctx.game.need().film.stop()), { icon: 'back' })); else if (busy) clear(note, h('span', busy)); else if (free) clear(note, h('span', 'Du siehst dich frei um. Der Film selbst ist unverändert.'), button('Zurück zur Filmkamera', () => { if (ed.part) ed.part.free = false; drawNote(); }, { icon: 'film' })); note.hidden = !asking && !showing && !busy && !free;
  }

  // ---- Karten
  const tools: CardTools = { go, prompt, show: (id) => col.show(id) }, col = column(ed, tools); let carded = '';
  const home = () => { const to = slot.host?.isConnected ? slot.host : el; if (col.el.parentElement !== to) to.append(col.el); el.classList.toggle('beside', to === el && cards().length > 0); slot.host?.classList.toggle('used', !!ed.id && kept.look === 'einfach'); };
  const drawCards = () => { const id = kept.look === 'einfach' ? ed.id : null; home(); col.el.hidden = !id; /* In „Genau“ gehört das Bild wieder den Griffen dort: offene Karten hielten es sonst fest */ if (!id) { if (carded) { carded = ''; prompt(null); col.close(); } return; } if (ed.busy) return; if (carded !== id) { carded = id; go(() => col.open()); } else col.draw(); };

  // ---- Umschalter
  const set = (look: Look) => { if (look === kept.look) return; sizes(); kept.look = look; write(kept); const p = ed.part; if (p && ed.id && look === 'einfach') { /* Was es nur in „Genau“ einzustellen gibt, darf hier nicht unsichtbar weiterwirken */ p.range = null; p.loop = false; p.speed = 1; p.sound = p.frame = true; p.free = false; if (p.format !== 'wide') o.wide(); } o.changed(); };
  const toggle = () => h('div.ed-seg.fi-look', { role: 'group', 'aria-label': 'Ansicht' }, ...([['einfach', 'Einfach', 'Bilderleiste und Karten: alles, was ein Film braucht'], ['genau', 'Genau', 'Zeitleiste mit allen Spuren']] as const).map(([id, label, title]) => h('button', { type: 'button', title, 'aria-pressed': String(kept.look === id), onclick: () => set(id) }, label)));

  // ---- Figur bewegen: Der untere Bereich gehört dann ihrer Zeitleiste
  let posing: { role: string; view: ReturnType<PoseSeat['mount']> } | null = null; const poseHost = h('div.fi-pose', { hidden: true });
  /** gewählte Figur, die sich bewegen lässt; `part` = gehört noch zum Schauplatz und wird beim Bewegen übernommen */
  const mover = (): { role?: string; part?: string; name: string } | null => { const seat = poseSeat(), p = ed.part; if (!seat || !p) return null; const r = p.picked.role ? ed.reel?.roles.find((x) => x.id === p.picked.role) : undefined; if (r) return (r.kind === 'figure' || (r.kind === 'part' && !!ed.figure(r))) && seat.fits(ed, r.id) ? { role: r.id, name: r.name } : null; return p.offered?.figure ? { part: p.offered.ref, name: p.offered.name } : null; };
  const endPose = () => { const was = posing; posing = null; try { was?.view.dispose?.(); } catch (e) { fail(e); } clear(poseHost); }, back = () => { endPose(); draw(); };
  const pose = (role: string) => { const seat = poseSeat(); if (!seat || posing?.role === role) return; endPose(); posing = { role, view: seat.mount(ed, poseHost, role, { ...tools, back }) }; draw(); };
  const startPose = () => { const m = mover(); if (m) pose(m.role ?? ed.adopt(m.part!)); };

  // ---- Einfach
  const strip = board(ed, { go, elsewhere: o.elsewhere }), bar = h('div.fi-bar'), row = h('div.fi-tools'), film = h('div.fi-film', bar, row, strip.el, poseHost), start = h('div.fi-start'), el = h('div.fi', film, start); o.root.append(el); let barred = '', timed = '', begun = '';
  const watch = h('span.fi-time', { title: 'Stelle und Länge des Films' });
  function drawBar() {
    const p = ed.part, r = ed.reel, id = ed.id; if (!id || !r) { barred = ''; return; } const n = cutIndex(r, Math.min(ed.t, r.dur - 1e-3)), key = JSON.stringify([id, ed.name(), !!ed.doc, ed.doc?.use, ed.playing, n, r.cuts.length, kept.look, p?.sound, mover(), posing?.role]); if (key === barred) return; barred = key;
    const play = button(ed.playing ? 'Anhalten' : 'Abspielen', () => go(() => ed.play()), { icon: ed.playing ? 'pause' : 'play', primary: true, title: 'Leertaste' }); play.classList.add('fi-play');
    clear(bar, play, button('Von vorn', () => go(() => { ed.play(false); ed.seek(0); ed.play(true); }), { icon: 'reload', title: 'Spielt den Film von Anfang an' }), watch, h('div.fi-title', { title: ed.name() }, h('b', ed.name()), h('small', isOwn(id) ? 'eigener Film' : ed.doc ? 'verändert' : 'aus dem Spiel')), h('span.sf-ask', button('Wann läuft er?', () => go(() => askWhen(ed)), { icon: 'trigger', title: whenText(ed, id) })), h('span.ed-grow'), toggle(), button('Im Spiel ansehen', () => go(() => run(id)), { icon: 'gameplay', title: 'Zeigt den Film so, wie der Spieler ihn sieht. Danach geht es hier weiter.' }), iconButton('more', 'Weitere Befehle', (e) => openMenu(moreMenu(), e.clientX, e.clientY)), button('Fertig', () => done(), { icon: 'check', title: 'Film schließen. Deine Änderungen bleiben im Projekt.' }));
    const who = mover(), whom = posing && r.roles.find((x) => x.id === posing!.role); if (whom) { clear(row, button('Zurück zu den Einstellungen', back, { icon: 'back' }), h('b', `${whom.name} bewegen`), who && who.role !== whom.id ? button(`Stattdessen ${who.name}`, () => go(startPose), { icon: 'person' }) : null); return; }
    clear(row, who ? button(`${who.name} bewegen`, () => go(startPose), { icon: 'person', primary: true, title: 'Haltung und Bewegung dieser Figur auf ihrer eigenen Zeitleiste' }) : null, h('b', `Einstellung ${n + 1} von ${r.cuts.length}`), button('Teilen', () => go(strip.split), { icon: 'cut', title: 'Macht zwei daraus: dort, wo der Film gerade steht' }), button('Verdoppeln', () => go(strip.double), { icon: 'copy' }), button('Löschen', () => go(strip.remove), { icon: 'trash', disabled: r.cuts.length < 2, title: r.cuts.length < 2 ? 'Eine Einstellung bleibt immer übrig' : 'Löscht die Einstellung samt ihrem Text und Klang' }), h('span.ed-grow'), h('small', 'Karten ziehen: umstellen · am rechten Rand ziehen: Dauer'));
  }
  const moreMenu = (): MenuItem[] => { const p = ed.part; return [...(p ? [{ label: p.sound ? 'Ton ausschalten' : 'Ton einschalten', icon: 'audio', run: () => { p.sound = !p.sound; if (p.playing) { p.play(false); p.play(true); } barred = ''; drawBar(); } }] : []), ...o.more()]; };
  const done = () => { ed.last = ed.id; ed.close(); ctx.dialogs.toast(ctx.project.dirty ? 'Der Film liegt im Projekt. Strg+S speichert es.' : 'Film geschlossen.'); };
  function drawTime() { const r = ed.reel; if (!r) return; const text = `${F.clock(ed.t)} / ${F.clock(r.dur)}`; if (text !== timed) { timed = text; watch.textContent = text; } }

  // ---- Startansicht
  const find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Film suchen …', 'aria-label': 'Filme durchsuchen' }), shelf = h('div.fi-shelf'), head = h('div.fi-start-head'); start.append(head, shelf); find.addEventListener('input', () => { begun = ''; drawStart(); });
  function drawStart() {
    const p = ed.part, films = ed.section.data.films, words = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean), key = JSON.stringify([!!p, words, Object.entries(films).map(([id, d]) => [id, d.name, d.use]), ed.last, ed.busy, showing, kept.look]); if (key === begun) return; begun = key;
    if (!head.firstChild || head.dataset.look !== kept.look) { head.dataset.look = kept.look; clear(head, h('div', h('b', 'Welchen Film möchtest du bearbeiten?'), h('small', 'Beginne einen neuen oder öffne einen vorhandenen. Das Original geht dabei nie verloren.')), h('span.ed-grow'), h('div.ed-row', find, toggle())); }
    if (!p) { clear(shelf, h('p.ed-dim', 'Das Spiel lädt noch …')); return; } const has = (s: string) => words.every((w) => s.toLowerCase().includes(w)), own = Object.keys(films).filter(isOwn).reverse(), game = p.films();
    if (showing) { clear(shelf, h('p.ed-dim', 'Der Film läuft gerade im Spiel. Danach geht es hier weiter.')); return; }
    const tile = (id: string, note_: string) => { const name = ed.name(id), pic = coverOf(id, !!films[id]), card = h('div.fi-tile', { 'data-film': id }, h('button.fi-open', { type: 'button', title: `„${name}“ öffnen`, disabled: !!ed.busy, onclick: () => go(() => ed.open(id)) }, h('span.fi-pic', pic ? h('img', { src: pic, alt: '', draggable: 'false' }) : icon('film')), h('b', name), h('small', note_)), iconButton('more', `Weitere Befehle für „${name}“`, (e) => openMenu(o.filmMenu(id), e.clientX, e.clientY), { cls: 'small' })); card.addEventListener('contextmenu', (e) => { e.preventDefault(); openMenu(o.filmMenu(id), e.clientX, e.clientY); }); return card; };
    const mine = own.filter((id) => has(ed.name(id))), theirs = game.filter((f) => has(`${ed.name(f.id)} ${f.when} ${f.id}`)), group = (title: string, l: HTMLElement[]) => (l.length ? h('section', h('h3', title), h('div.fi-tiles', ...l)) : null), last = ed.last && ed.last !== ed.id && (!isOwn(ed.last) || films[ed.last]) ? ed.last : null;
    const fresh = [h('button.fi-new', { type: 'button', onclick: () => go(o.newFilm) }, h('span.fi-pic', icon('plus')), h('b', 'Neuer Film'), h('small', 'Von vorn anfangen')), ...(last ? [tile(last, 'zuletzt offen')] : [])];
    const first = [...(words.length ? [] : fresh), ...mine.filter((id) => words.length || id !== last).map((id) => tile(id, o.useText(id)))], rest = theirs.filter((f) => words.length || f.id !== last).map((f) => tile(f.id, films[f.id] ? 'verändert' : f.when)); /* Ohne eigene Filme eine einzige Reihe: So ist auch im niedrigen Fenster gleich etwas zu sehen */ const one = !words.length && first.length === 1;
    clear(shelf, one ? group('Neu beginnen oder einen Film aus dem Spiel öffnen', [...first, ...rest]) : [group('Deine Filme', first), group('Filme aus dem Spiel', rest)], words.length && !mine.length && !theirs.length ? h('p.ed-dim', `Kein Film passt zu „${find.value.trim()}“.`) : null, words.length ? null : h('div.fi-start-foot', button('Film aus einer Datei laden …', () => go(o.load), { icon: 'import' })));
  }

  // ---- Anordnung: großes Bild, solange ein Film offen ist
  let arranged: Place | null = null, given: number[] = [];
  const outer = (): L.Split | null => { const r = ctx.dock.layout.root; return r.type === 'split' ? r : null; }, inner = (): L.Split | null => { const r = outer(), k = r?.dir === 'col' ? r : r?.kids[0]; return k?.type === 'split' && k.dir === 'col' && k.kids.length === 2 ? k : null; };
  /** Merkt sich Größen, die der Benutzer selbst gezogen hat */ const sizes = () => { if (!arranged) return; const a = inner()?.sizes[1], r = outer(), b = r?.dir === 'row' && r.kids.length === 2 ? r.sizes[1] : given[1]; if (a === undefined || b === undefined || (Math.abs(a - given[0]!) < 0.004 && Math.abs(b - given[1]!) < 0.004)) return; kept.sizes[arranged] = [a, b]; write(kept); };
  function layout(look: Place): L.Layout {
    const { clientWidth: w, clientHeight: hh } = ctx.dock.el, side = cards().length > 0 && look !== 'genau', fit = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)); given = kept.sizes[look] ?? (look === 'einfach' ? [fit(222 / Math.max(1, hh), 0.2, 0.5), fit(300 / Math.max(1, w), 0.18, 0.34)] : look === 'bewegen' ? [fit(340 / Math.max(1, hh), 0.36, 0.56), fit(300 / Math.max(1, w), 0.18, 0.34)] : [fit(430 / Math.max(1, hh), 0.42, 0.56), 0.24]); const low = given[0]!, right = given[1]!;
    const main: L.Split = { ...L.split('col', [1 - low, low], L.tabs(['viewport'], 'center'), L.tabs(['cutscene'], 'bottom')), held: true }; return { root: side ? L.split('row', [1 - right, right], main, L.tabs([CARDS], 'right')) : main, floats: [] };
  }
  function arrange() {
    /* Schwebt das Filmfenster, hat der Benutzer es bewusst so gestellt */ const want = seen() && !ctx.dock.floating('cutscene') ? (posing && kept.look === 'einfach' ? 'bewegen' : kept.look) : null; const wide = want !== null; if (want !== arranged) { sizes(); arranged = want; ctx.arrange?.(want && layout(want)); /* Löst eine Bewegung den Film auf der Bühne ab, bleibt ihr Fenster stehen, auch wenn es vor dem Film nicht offen war */ if (!want) { const moved = ctx.dock.isOpen('animation'); setTimeout(() => { if (!gone && !moved && ctx.game.kit && ed.anim.showing && ctx.dock.has('animation')) ctx.dock.open('animation'); }); } }
    const page = ctx.dock.el.closest<HTMLElement>('#editor'); if (page && page.classList.contains('filming') !== wide) { page.classList.toggle('filming', wide); requestAnimationFrame(() => ctx.viewport?.fit()); }
  }
  /** Neues Fenstermaß: Leiste und Karten behalten ihre Größe in Punkten, das Bild bekommt den Rest. Wer selbst gezogen hat, behält seine Anteile. */ let sizing = 0; const resized = () => { clearTimeout(sizing); sizing = window.setTimeout(() => { if (gone || !arranged || kept.sizes[arranged]) return; sizes(); if (kept.sizes[arranged] || !inner()) return; ctx.arrange?.(layout(arranged)); }, 160); }; addEventListener('resize', resized);
  /** Zeigt den Film im echten Ablauf und kommt danach an dieselbe Stelle zurück. */
  async function run(id: string) {
    const back = ed.id === id, t = ed.t; if (showing) return; showing = true; alarm.hidden = true; let end = ''; try { ed.close(); end = await ed.need().run(id); } finally { showing = false; if (!gone && back && !ed.id && ctx.game.mode === 'edit' && ctx.game.kit) { await ed.open(id); ed.seek(t); } else draw(); } if (end === 'failed') throw new Error('Der Film ließ sich nicht abspielen.');
  }

  let failed = '';
  function draw() {
    if (gone) return; const simple = kept.look === 'einfach', open = !!ed.id; if (posing && (!simple || !open || !ed.reel?.roles.some((x) => x.id === posing!.role))) endPose(); arrange(); el.hidden = !simple; o.exact.hidden = simple; film.hidden = !open; start.hidden = open; drawCards(); drawNote(); /* Die nächste gelungene Änderung räumt die Meldung weg */ if (!seen() || ed.doc !== saidAt) alarm.hidden = true; strip.show(simple && open && !posing); strip.el.hidden = !!posing; poseHost.hidden = !posing; if (posing) go(() => posing!.view.draw()); if (!simple) return;
    if (!open) { drawStart(); return; } drawBar(); drawTime(); strip.draw(); const p = ed.part, bad = JSON.stringify(p?.failed ?? {}); if (bad !== failed) { failed = bad; for (const [id, why] of Object.entries(p?.failed ?? {})) say(`„${ed.reel?.roles.find((x) => x.id === id)?.name ?? 'Jemand'}“ lässt sich nicht zeigen: ${why}`); }
  }
  slot.tell = () => { if (!gone) queueMicrotask(() => { if (!gone) { home(); drawCards(); } }); };
  let at = -1, was = '';
  return {
    get look() { return kept.look; }, toggle, get showing() { return showing; }, go, run, draw, column: col, pick() { if (kept.look !== 'einfach' || !ed.id || ed.busy) return; const m = posing && mover(); /* Wer beim Bewegen eine andere Figur des Films anklickt, bewegt diese */ if (m?.role && m.role !== posing!.role) go(() => pose(m.role!)); else if (posing) go(() => posing!.view.draw()); drawBar(); col.draw(); },
    time() { if (kept.look !== 'einfach' || !ed.reel) return; drawTime(); strip.time(); if (posing) go(() => posing!.view.time?.()); const n = cutIndex(ed.reel, Math.min(ed.t, ed.reel.dur - 1e-3)); if (n !== at) { at = n; drawBar(); if (!ed.busy) col.draw(); } },
    frame() { const p = ed.part, k = p ? `${p.free}|${p.busy}|${p.playing}|${showing}` : ''; if (k === was) return; was = k; drawNote(); if (kept.look === 'einfach') drawBar(); },
    dispose() { gone = true; clearTimeout(sizing); removeEventListener('resize', resized); slot.tell = null; endPose(); prompt(null); offLogs(); strip.dispose(); col.close(); over.remove(); const page = ctx.dock.el.closest('#editor'); page?.classList.remove('filming'); if (arranged) { arranged = null; ctx.arrange?.(null, 'cutscene'); } requestAnimationFrame(() => ctx.viewport?.fit()); },
  };
}
