import { type Reel, starts } from '../../../../pack/shape/cutscenes';
import { clear, drag, h } from '../../../ui/dom';
import { icon } from '../../../ui/icons';
import { LINE, type MenuItem, openMenu } from '../../../ui/menu';
import type { Editor } from '../editor';
import { cutIndex } from '../model';
import * as F from './frame';
import { isKey } from '../../../core/keys';

/** Bilder der Filme für die Startansicht: von den Filmen des Spiels mitgeliefert, von eigenen und veränderten das letzte gesehene. */
const STILLS = import.meta.glob<string>('./bilder/*.webp', { eager: true, query: '?url', import: 'default' }), KEY = 'eclipse-editor-filmbilder', MOST = 40;
const stored = (): Record<string, string> => { try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown; return o && typeof o === 'object' ? (o as Record<string, string>) : {}; } catch { return {}; } };
export const coverOf = (id: string, changed: boolean): string | null => { const own = changed ? stored()[id] : undefined; return own?.startsWith('data:image/') ? own : STILLS[`./bilder/${id}.webp`] ?? null; };
function keepCover(id: string, picture: string) { const o = stored(); if (o[id] === picture) return; delete o[id]; o[id] = picture; for (const k of Object.keys(o).slice(0, -MOST)) delete o[k]; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* Speicher voll: Die Startansicht zeigt dann ein Zeichen */ } }

/** Punkte je Sekunde: So breit ist eine Karte, und so weit zieht man an ihrem Rand */ const PER = 22, SLIM = 118, WIDE = 300;
const widthOf = (dur: number) => Math.min(WIDE, Math.max(SLIM, 74 + dur * PER));
export interface Board { readonly el: HTMLElement; draw(): void; time(): void; /** `false`: nicht zu sehen, also auch keine neuen Vorschaubilder */ show(on: boolean): void; split(): void; double(): void; remove(): void; dispose(): void }
/** Bilderleiste: eine Karte je Einstellung, dazwischen die Übergänge. Sie zeigt und meldet; jede Änderung ist genau ein Schritt im Verlauf. */
export function board(ed: Editor, o: { go(f: () => unknown): void; /** Auswahl eines anderen Ortes für eine neue Einstellung */ elsewhere(): unknown }): Board {
  const { go } = o, strip = h('div.fi-strip', { role: 'list', 'aria-label': 'Einstellungen des Films', 'data-own-keys': 'Enter Delete ArrowLeft ArrowRight Alt+ArrowLeft Alt+ArrowRight' }), pictures = new Map<string, string>();
  let drawn = '', on = false, busy = false, late = 0, current = '', asked = 0, held: string | null = null, film = '';
  const index = (r: Reel) => { const i = held ? r.cuts.findIndex((c) => c.id === held) : -1; return i >= 0 ? i : cutIndex(r, Math.min(ed.t, r.dur - 1e-3)); };
  const jump = (id: string) => { const r = ed.reel, i = r?.cuts.findIndex((c) => c.id === id) ?? -1; if (r && i >= 0) ed.seek(F.sight(r, i)); };
  /** Ändert den Film und stellt den Abspielkopf auf die Einstellung, um die es geht */
  const change = (label: string, fn: (r: Reel) => unknown, to?: string) => { ed.edit(label, fn as (r: Reel) => void); if (to) jump(to); reveal(); };
  const here = () => { const r = ed.now(); return r.cuts[index(r)]!; };
  const remove = (id = here().id) => { const r = ed.now(), i = r.cuts.findIndex((c) => c.id === id); if (r.cuts.length < 2) throw new Error('Eine Einstellung bleibt immer übrig. Füge zuerst eine neue hinzu.'); change('Einstellung löschen', (x) => F.removeCut(x, id), (r.cuts[i + 1] ?? r.cuts[i - 1])!.id); };
  const double = (id = here().id) => { let made: string | null = null; ed.edit('Einstellung verdoppeln', (r) => { made = F.double(r, id, ed.newId); }); if (made) jump(made); reveal(); };
  const split = (id = here().id) => { const c = ed.now().cuts.find((x) => x.id === id)!; if (c.dur < F.SHORTEST) throw new Error('Diese Einstellung ist zu kurz zum Teilen.'); const fresh = ed.newId(); change('Einstellung teilen', (r) => F.splitAt(r, id, ed.t, fresh), fresh); };
  const move = (id: string, to: number) => { const r = ed.now(); if (!F.moveCut(structuredClone(r), id, to)) return; change('Einstellung umstellen', (x) => F.moveCut(x, id, to), id); };
  const goOn = (id: string) => { const fresh = ed.newId(); change('Neue Einstellung', (r) => F.goOn(r, id, fresh), fresh); };
  const more = (id: string): MenuItem[] => [{ label: 'Am selben Ort weiterdrehen', icon: 'plus', hint: 'Neue Einstellung dahinter: gleicher Ort, die Handlung geht weiter, die Kamera steht näher', run: () => go(() => goOn(id)) }, { label: 'An einem anderen Ort …', icon: 'world', hint: 'Leere Bühne oder eine Einstellung aus einem Film des Spiels', run: () => go(() => { jump(id); return o.elsewhere(); }) }];
  const menu = (id: string): MenuItem[] => { const r = ed.now(), i = r.cuts.findIndex((c) => c.id === id), n = r.cuts.length; return [{ label: 'Teilen', icon: 'cut', run: () => go(() => split(id)) }, { label: 'Verdoppeln', icon: 'copy', run: () => go(() => double(id)) }, { label: 'Weiter nach vorn', icon: 'back', key: 'Alt+ArrowLeft', disabled: !i, run: () => go(() => move(id, i - 1)) }, { label: 'Weiter nach hinten', icon: 'step', key: 'Alt+ArrowRight', disabled: i === n - 1, run: () => go(() => move(id, i + 1)) }, LINE, ...more(id), LINE, { label: 'Löschen', icon: 'trash', key: 'Delete', danger: true, disabled: n < 2, run: () => go(() => remove(id)) }]; };

  // ---- Ziehen
  /** Ordnet um: Die Karte folgt der Maus, ein Strich zeigt, wohin sie fällt. */
  function carry(e: PointerEvent, id: string, el: HTMLElement) {
    let going = false, to = -1, x = e.clientX, roll = 0; const line = h('i.fi-drop'), from = strip.scrollLeft, others = () => [...strip.querySelectorAll<HTMLElement>('.fi-shot')].filter((c) => c !== el);
    const place = () => { const dx = x - e.clientX + strip.scrollLeft - from; el.style.transform = `translate(${dx}px,-4px)`; const l = others(); to = l.findIndex((c) => { const r = c.getBoundingClientRect(); return x < r.left + r.width / 2; }); if (to < 0) to = l.length; const next = l[to], last = l.at(-1), box = strip.getBoundingClientRect(), at = next ? next.getBoundingClientRect().left - 5 : last ? last.getBoundingClientRect().right + 3 : 0; line.style.left = `${at - box.left + strip.scrollLeft}px`; };
    const drift = () => { const r = strip.getBoundingClientRect(), by = x < r.left + 40 ? -9 : x > r.right - 40 ? 9 : 0; if (by) { strip.scrollLeft += by; place(); } roll = requestAnimationFrame(drift); };
    drag(e, (dx, _dy, m) => { if (!going) { if (Math.abs(dx) < 6) return; going = busy = true; el.classList.add('carried'); strip.append(line); roll = requestAnimationFrame(drift); } x = m.clientX; place(); }, (canceled) => { cancelAnimationFrame(roll); busy = false; line.remove(); el.classList.remove('carried'); el.style.transform = ''; if (!going) { if (!canceled) go(() => jump(id)); } else if (!canceled) go(() => move(id, to)); drawn = ''; draw(); });
  }
  /** Zieht die Dauer: Das Bild rechnet mit, eingetragen wird erst beim Loslassen. */
  function stretch(e: PointerEvent, id: string) {
    e.preventDefault(); e.stopPropagation(); const was = ed.now().cuts.find((c) => c.id === id)!.dur; if (ed.playing) ed.play(false); let dur = was; held = id; strip.classList.add('stretching');
    drag(e, (dx, _dy, m) => { const next = Math.max(F.SHORTEST, Math.min(F.LONGEST, Math.round((was + dx / PER) * (m.shiftKey ? 20 : 10)) / (m.shiftKey ? 20 : 10))); if (next === dur) return; dur = next; go(() => ed.live((r) => F.setLength(r, id, dur))); }, (canceled) => { strip.classList.remove('stretching'); if (canceled || Math.abs(dur - was) < 1e-3) ed.cancel(); else go(() => { ed.edit('Dauer ändern', (r) => F.setLength(r, id, dur)); const r = ed.now(), i = r.cuts.findIndex((c) => c.id === id), a = starts(r.cuts)[i]!; if (ed.t < a || ed.t > a + dur - 0.05) ed.seek(Math.max(F.sight(r, i), a + dur - 0.3)); }); held = null; drawn = ''; draw(); });
  }
  const passMenu = (i: number): MenuItem[] => { const now = F.passage(ed.now(), i), id = ed.now().cuts[i]!.id, item = (to: F.Passage, hint: string): MenuItem => ({ label: F.PASSAGES[to], hint, checked: now === to, run: () => go(() => { if (now === to) return; ed.edit(`Übergang: ${F.PASSAGES[to]}`, (r) => F.setPassage(r, r.cuts.findIndex((c) => c.id === id), to)); }) }); return [item('cut', 'Das nächste Bild steht sofort da'), item('cross', 'Ein Bild geht weich ins nächste über'), item('black', 'Kurz dunkel, dann das nächste Bild')]; };

  // ---- Zeichnen
  const shot = (r: Reel, i: number, now: boolean): HTMLElement => {
    const c = r.cuts[i]!, pic = pictures.get(F.look(r, i, ed.part?.format ?? 'wide', ed.part?.cast)) ?? pictures.get(c.id), say = F.sentence(r, i), edge = h('i.fi-edge', { title: 'Ziehen: Dauer ändern' }), el = h('div.fi-shot', { role: 'listitem', tabindex: '0', 'data-cut': c.id, 'aria-current': String(now), 'aria-label': `Einstellung ${i + 1}, ${F.length(c.dur)}${say ? `, ${say}` : ''}`, title: 'Klicken: hierhin springen · Ziehen: umstellen · am rechten Rand ziehen: Dauer', style: `width:${widthOf(c.dur)}px` },
      h('div.fi-pic', pic ? h('img', { src: pic, alt: '', draggable: 'false' }) : h('span', 'Bild entsteht …'), h('b.fi-nr', String(i + 1)), h('span.fi-dur', F.length(c.dur)), h('u')), h('div.fi-say', { class: say ? '' : 'none' }, say || 'Noch kein Text'), edge);
    el.addEventListener('pointerdown', (e) => { if (e.button || e.target === edge) return; carry(e, c.id, el); }); edge.addEventListener('pointerdown', (e) => { if (!e.button) stretch(e, c.id); });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); go(() => { jump(c.id); openMenu(menu(c.id), e.clientX, e.clientY); }); });
    el.addEventListener('keydown', (e) => { const l = r.cuts, way = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (way && e.altKey) { if (l[i + way]) go(() => { move(c.id, i + way); focus(c.id); }); } else if (way) { const n = l[i + way]; if (n) go(() => { jump(n.id); focus(n.id); }); } else if (e.key === 'Enter') go(() => jump(c.id)); else if (isKey(e, 'Delete')) go(() => remove(c.id)); else return; e.preventDefault(); e.stopPropagation(); }); return el;
  };
  const focus = (id: string) => strip.querySelector<HTMLElement>(`[data-cut="${CSS.escape(id)}"]`)?.focus();
  const passed = (r: Reel, i: number) => { const k = F.passage(r, i); return h('button.fi-pass', { type: 'button', 'data-pass': r.cuts[i]!.id, title: 'Übergang zwischen diesen Einstellungen', 'aria-label': `Übergang zu Einstellung ${i + 1}: ${F.PASSAGES[k]}`, onclick: (e: MouseEvent) => { const b = (e.currentTarget as HTMLElement).getBoundingClientRect(); go(() => openMenu(passMenu(i), b.left, b.bottom + 2)); } }, h(`i.fi-mark.${k}`), h('span', F.PASSAGES[k])); };
  function draw() {
    if (!on) return; const r = ed.reel; if (!r) { drawn = ''; clear(strip); return; } if (film !== ed.id) { film = ed.id!; drawn = ''; strip.scrollLeft = 0; } if (busy) return;
    const n = index(r), p = ed.part, key = JSON.stringify([r.cuts.map((c, i) => [c.id, c.dur, F.sentence(r, i), F.passage(r, i), pictures.has(F.look(r, i, p?.format ?? 'wide', p?.cast))]), n, pictures.size]);
    if (key !== drawn) { drawn = key; const was = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('.fi-strip [data-cut]')?.dataset.cut, left = strip.scrollLeft; clear(strip, ...r.cuts.flatMap((_, i) => [i ? passed(r, i) : null, shot(r, i, i === n)]), h('button.fi-add', { type: 'button', onclick: (e: MouseEvent) => { const b = (e.currentTarget as HTMLElement).getBoundingClientRect(); go(() => openMenu(more(ed.now().cuts.at(-1)!.id), b.left, b.top)); } }, icon('plus'), h('span', 'Einstellung'))); strip.scrollLeft = left; if (was) focus(was); if (current !== r.cuts[n]?.id) { current = r.cuts[n]?.id ?? ''; reveal(); } }
    time(); clearTimeout(late); late = window.setTimeout(ask, 250);
  }
  /** Fehlende Vorschaubilder bestellen; was unverändert ist, bleibt. */
  function ask() {
    const r = ed.reel, p = ed.part, id = ed.id; if (!on || !r || !p || !id || p.id !== id) return; if (held || busy) { late = window.setTimeout(ask, 250); return; } const nr = ++asked, looks = r.cuts.map((_, i) => F.look(r, i, p.format, p.cast));
    r.cuts.forEach((c, i) => { const have = pictures.get(looks[i]!); if (have) { pictures.set(c.id, have); if (!i && ed.doc) keepCover(id, have); } });
    p.stills(r.cuts.flatMap((c, i) => (pictures.has(looks[i]!) ? [] : [{ key: `${c.id}\n${looks[i]}`, t: F.middle(r, i) }])), (k, picture) => { if (nr !== asked) return; const cut = k.slice(0, k.indexOf('\n')), first = ed.reel?.cuts[0]?.id === cut; pictures.set(k.slice(cut.length + 1), picture); /* zuletzt gesehen: steht da, bis das neue fertig ist */ pictures.set(cut, picture); for (const x of pictures.keys()) { if (pictures.size <= 400) break; pictures.delete(x); } if (first && ed.doc) keepCover(id, picture); draw(); });
  }
  /** Rückt nur die Leiste, nie das ganze Fenster */
  function reveal() { const c = strip.querySelector<HTMLElement>('[aria-current=true]'); if (!c || busy || held) return; const a = c.offsetLeft - 12, b = a + c.offsetWidth + 24; if (a < strip.scrollLeft || c.offsetWidth > strip.clientWidth) strip.scrollLeft = a; else if (b > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = b - strip.clientWidth; }
  function time() { const r = ed.reel; if (!on || !r) return; const i = index(r), c = r.cuts[i]; if (!c) return; if (c.id !== current && !busy) { drawn = ''; draw(); return; } const u = strip.querySelector<HTMLElement>('[aria-current=true] u'); if (u) u.style.left = `${Math.min(100, Math.max(0, ((ed.t - starts(r.cuts)[i]!) / c.dur) * 100))}%`; }
  strip.addEventListener('wheel', (e) => { if (strip.scrollWidth <= strip.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); strip.scrollLeft += e.deltaY; }, { passive: false });
  return { el: strip, draw, time, show(x) { if (x === on) return; on = x; drawn = ''; if (on) draw(); else { clearTimeout(late); asked++; ed.part?.stills([], () => {}); } }, split: () => split(), double: () => double(), remove: () => remove(), dispose() { clearTimeout(late); on = false; asked++; } };
}
