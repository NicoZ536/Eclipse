/** Assistent „Neuer Film“: drei Fragen in einem Fenster, alles schon sinnvoll vorbelegt. Ein Klick auf „Film anlegen“ genügt. */
import { button, clear, h, iconButton } from '../../../ui/dom';
import { icon } from '../../../ui/icons';
import type { Editor } from '../editor';
import type { ShotPlan } from './contract';
import { readLandCut } from '../../../../pack/shape/cutscenes';
import { PLACES, type Place, placeOf, setLands } from './places';
import { MOST, type Person, TEMPLATES, type Template, type TemplateId, type Tone, compose } from './templates';
import { personOf, utterOf } from './voices';
import './story.css';

/** Bilder der Orte, aufgenommen im Filmsystem (node e2e/editor-film-f3.mjs orte) */
const PICTURES = import.meta.glob<string>('./places/*.jpg', { eager: true, query: '?url', import: 'default' }), picture = (p: Place) => PICTURES[`./places/${p.id}.jpg`];
/** Keine Darsteller: Dinge und Wirkungen, die nur zufällig als Figur gebaut sind, und wer ohne seinen Stuhl in der Luft säße */
const NOBODY = /^(war_banner|tonic_flask|ward_fire|ward_site|beat_core)$|_sit$/;
export interface NewFilm { id: string; /** einfache Beschreibung jeder Einstellung, leer bei Kopien */ plans: Record<string, ShotPlan> }
interface Folk { id: string; name: string; group: string; /** selbst gebaut: steht in seiner Gruppe oben */ own?: boolean }

/** Alle, die mitspielen können */
export function folk(ed: Editor): Folk[] { return [{ id: 'hero', name: 'Held des Spielers', group: 'Deine Gruppe' }, { id: 'mate', name: 'Begleiter des Spielers', group: 'Deine Gruppe' }, ...ed.anim.cast().filter((f) => !NOBODY.test(f.id)).map((f) => ({ id: f.id, name: f.name, group: f.group, ...(f.wears ? { own: true } : {}) }))]; }
const personFrom = (f: Folk): Person => ({ ref: f.id, name: f.id === 'hero' ? 'Held' : f.id === 'mate' ? 'Begleiter' : f.name });
/** Wer tritt als Boss auf? Der letzte Boss der Auswahl, sonst der letzte Gegner, sonst der zuletzt Gewählte */
/** Wen eine Vorlage vorschlägt: beim Auftritt eines Bosses den des gewählten eigenen Gebiets (`boss`), sonst den zuletzt angelegten eigenen */
export function castFor(t: Template, people: readonly Folk[], boss = ''): string[] { const own = people.filter((f) => f.own && f.group === 'Bosse').map((f) => f.id), known = new Set(people.map((f) => f.id)), pick = known.has(boss) ? boss : own.at(-1); return t.cast.map((id) => (t.id === 'boss' && pick && id !== 'hero' && id !== 'mate' ? pick : id)).filter((id) => known.has(id)); }
export function withBoss(cast: readonly Person[], group: (ref: string) => string): Person[] { const last = (f: (p: Person) => boolean) => cast.map(f).lastIndexOf(true), i = [last((p) => group(p.ref) === 'Bosse'), last((p) => group(p.ref) === 'Gegner'), cast.length - 1].find((n) => n >= 0); return cast.map((p, n) => ({ ...p, ...(n === i ? { boss: true } : {}) })); }

/** Baut den Film und öffnet ihn */
export async function create(ed: Editor, o: { template: TemplateId; place: string; cast: readonly Person[]; name: string }): Promise<NewFilm> {
  await ed.hub.start(); const p = ed.need(), tones: Tone[] = ['neutral', 'think', 'happy', 'laugh', 'sad', 'surprised', 'angry', 'threat'], utters = new Map<string, Awaited<ReturnType<typeof utterOf>>>(), music = new Set(p.tracks()), cues = new Set(p.sounds()), beds = new Set(p.beds());
  await Promise.all([...new Set(o.cast.map((c) => c.ref))].filter((ref) => personOf(ed, ref)).flatMap((ref) => tones.map(async (t) => { utters.set(`${ref}/${t}`, await utterOf(ed, ref, t)); })));
  const { reel, plans } = compose({ template: o.template, place: placeOf(o.place), cast: o.cast, id: ed.newId, sounds: { utter: (ref, tone) => utters.get(`${ref}/${tone}`) ?? null, music: (x) => music.has(x), cue: (x) => cues.has(x), bed: (x) => beds.has(x) } });
  const id = ed.put({ own: true, name: o.name, reel }, `Film „${o.name}“ anlegen`); await ed.open(id); return { id, plans };
}

/** Zuletzt gewählte Karte je gewürfeltem Gebiet */ const seeds: Record<string, number> = {}, MAPS = 999_999;

/** Öffnet den Assistenten; liefert den angelegten Film oder null */
export async function newFilm(ed: Editor): Promise<NewFilm | null> {
  let lands = setLands(ed.need().lands(seeds)); const people = folk(ed), byId = new Map(people.map((f) => [f.id, f])), group = (ref: string) => byId.get(ref)?.group ?? ''; let made: NewFilm | null = null;
  let what: Template | null = TEMPLATES[0]!, place = what!.place, cast = castFor(what!, people), copy = 'laterne', busy = false; const pictures = new Map<string, string>(), own = { place: false, cast: false, name: false };
  /** Boss des eigenen Gebiets, in dem gedreht wird */ const bossHere = () => { const at = readLandCut(place); return at ? (ed.ctx.project.raw<{ own?: Record<string, { boss?: string }> }>('regions').own?.[at.region]?.boss ?? '') : ''; }, propose = (t: Template) => castFor(t, people, bossHere());
  await ed.ctx.dialogs.show('Neuer Film', (close) => {
    const left = h('div.sf-what', { role: 'group', 'aria-label': 'Was passiert?' }), middle = h('div.sf-places'), chosen = h('div.sf-cast'), list = h('div.sf-folk'), scroll = h('div.sf-scroll', middle), find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Figur suchen …', 'aria-label': 'Figur suchen' }), name = h<HTMLInputElement>('input.ed-in', { type: 'text', maxlength: '80', 'aria-label': 'Name des Films' }), bad = h('span.ed-bad', { role: 'alert' }), midHead = h('h3'), who = h('section', h('h3', '3. Wer spielt mit?'), chosen, find, h('div.sf-scroll', list)), mid = h('section', midHead, scroll), root = h('div.sf-new');
    const team = () => withBoss(cast.map((id) => personFrom(byId.get(id)!)), group), okay = button('Film anlegen', () => void go(), { primary: true, icon: 'check' });
    async function go() {
      if (busy) return; busy = true; bad.textContent = ''; draw(); try { const title = name.value.trim() || auto(); if (what) made = await create(ed, { template: what.id, place, cast: team(), name: title }); else { await ed.duplicate(copy); const id = ed.id!; if (title !== ed.name()) ed.rename(title); made = { id, plans: {} }; } close(); } catch (e) { busy = false; draw(); bad.textContent = e instanceof Error ? e.message : String(e); }
    }
    const auto = () => (what ? what.title(team()) : `${ed.name(copy)} (Kopie)`);
    const films = () => [...Object.keys(ed.section.data.films).filter((id) => ed.section.data.films[id]!.own).map((id) => ({ id, name: ed.name(id), when: 'eigener Film' })), ...ed.need().films().map((f) => ({ id: f.id, name: ed.name(f.id), when: f.when }))];
    /** Aufgabe einer Figur in der gewählten Vorlage */
    function part(i: number): string | null { if (!what || cast.length < 2) return null; if (what.id === 'boss') return team()[i]!.boss ? 'kommt als Boss' : 'steht ihm gegenüber'; if (what.id === 'arrive') return i ? 'kommt an' : 'begrüßt sie'; if (what.id === 'farewell') return i ? 'bleibt da' : 'geht fort'; if (what.id === 'travel') return i ? 'geht mit' : 'geht voran'; if (what.id === 'talk') return i ? null : 'spricht zuerst'; return null; }
    /** Wer vorn steht, hat die erste Aufgabe */ const swaps = () => !!what && ['arrive', 'farewell', 'travel', 'talk'].includes(what.id);
    const drawWhat = () => { const b = (on: boolean, i: string, title: string, about: string, run: () => void) => h('button', { type: 'button', 'aria-pressed': String(on), onclick: run }, icon(i), h('b', title), h('small', about)); clear(left, ...TEMPLATES.map((t) => b(what === t, t.icon, t.name, t.about, () => { what = t; if (!own.place) place = t.place; if (!own.cast) cast = propose(t); drawPlaces(); draw(); show(); })), b(!what, 'copy', 'Kopie eines Films', 'Ein vorhandener Film als eigener.', () => { what = null; drawPlaces(); draw(); })); };
    const drawPlaces = () => {
      if (!what) { midHead.textContent = '2. Welcher Film?'; clear(middle, h('div.sf-what', { style: 'grid-column:1/-1' }, ...films().map((f) => h('button', { type: 'button', 'aria-pressed': String(f.id === copy), onclick: () => { copy = f.id; drawPlaces(); draw(); } }, icon('film'), h('b', f.name), h('small', f.when))))); return; }
      midHead.textContent = '2. Wo?'; const tile = (p: Place) => h('button.sf-place', { type: 'button', 'aria-pressed': String(p.id === place), 'data-place': p.id, onclick: () => { place = p.id; own.place = true; if (what && !own.cast) { cast = propose(what); draw(); show(); } for (const b of middle.querySelectorAll('.sf-place')) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.place === place)); } }, p.group === 'land' ? h('span.sf-land', { 'data-land': p.cut, ...(pictures.has(p.cut) ? { style: `background-image:url(${pictures.get(p.cut)})`, class: 'sf-land has' } : {}) }, icon('world')) : h('img', { src: picture(p) ?? '', alt: '', loading: 'lazy' }), h('b', p.name), h('small', p.about)); const regions = [...new Set(lands.map((l) => l.land!.id))];
      clear(middle, ...regions.flatMap((id) => { const l = lands.filter((x) => x.land!.id === id); return [h('h4.sf-region', `Eigenes Gebiet: ${l[0]!.about}`, mapPicker(id, l[0]!.land!.map)), ...l.map(tile)]; }), lands.length ? h('h4', 'Schauplätze des Spiels') : null, ...PLACES.filter((p) => p.group === 'set').map(tile), h('h4', 'Leere Bühnen'), ...PLACES.filter((p) => p.group === 'stage').map(tile));
    };
    /** Gewürfelte Gebiete: welche Karte im Film zu sehen ist. Dieselbe Zahl ergibt immer dieselbe Karte. */
    function mapPicker(id: string, map: number | null): HTMLElement | null {
      if (map === null) return null; const pick = (n: number) => { seeds[id] = Math.min(MAPS, Math.max(0, Math.round(n) || 0)); const was = lands.find((l) => l.id === place); lands = setLands(ed.need().lands(seeds)); if (was?.land!.id === id) { const l = lands.filter((x) => x.land!.id === id); place = (l.find((x) => x.name === was.name) ?? l[0])?.id ?? what!.place; } drawPlaces(); pictured(); };
      const box = h<HTMLInputElement>('input.ed-in', { type: 'number', min: '0', max: String(MAPS), value: String(map), 'aria-label': 'Karte', title: 'Jede Zahl ergibt eine andere Karte, dieselbe Zahl immer dieselbe', onchange: () => pick(Number(box.value)) });
      return h('span.sf-map', h('label.ed-inline', 'Karte', box), button('Andere Karte', () => pick(Math.floor(Math.random() * 9000) + 1000), { icon: 'reload' }));
    }
    /** Bilder der Räume kommen nach und nach */
    const pictured = () => ed.need().landStills(lands.map((l) => l.cut), (cut, url) => { pictures.set(cut, url); const el = middle.querySelector<HTMLElement>(`[data-land="${cut}"]`); if (el) { el.style.backgroundImage = `url(${url})`; el.classList.add('has'); } });
    /** Rollt den gewählten Ort ins Bild */ const show = () => requestAnimationFrame(() => middle.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }));
    const drawFolk = () => { const words = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean), l = people.filter((f) => words.every((w) => `${f.name} ${f.group}`.toLowerCase().includes(w))), full = cast.length >= MOST, groups = ['Deine Gruppe', 'Bewohner', 'Begleiter', 'Helden', 'Bosse', 'Gegner', 'Beschwörungen'], seen = [...new Set([...groups, ...l.map((f) => f.group)])]; clear(list, l.length ? null : h('p.ed-dim', 'Niemand heißt so.'), ...seen.flatMap((g) => { const m = l.filter((f) => f.group === g); if (g !== 'Deine Gruppe') m.sort((a, b) => Number(!!b.own) - Number(!!a.own) || a.name.localeCompare(b.name, 'de')); return m.length ? [h('h4', g), ...m.map((f) => h('button', { type: 'button', disabled: full || cast.includes(f.id), title: cast.includes(f.id) ? 'Spielt schon mit' : full ? `Höchstens ${MOST} Figuren; später lassen sich weitere hinzufügen` : '', onclick: () => { cast = [...cast, f.id]; own.cast = true; find.value = ''; draw(); } }, f.name, f.own ? h('small', ' eigen') : null))] : []; })); };
    const draw = () => {
      drawWhat(); who.hidden = !what; clear(chosen, ...cast.map((id, i) => { const note = part(i); return h('div', h('span', byId.get(id)!.name, note ? h('small', note) : null), i && swaps() ? iconButton('up', `${byId.get(id)!.name} nach vorn`, () => { cast = [id, ...cast.filter((x) => x !== id)]; own.cast = true; draw(); }) : null, iconButton('close', `${byId.get(id)!.name} spielt nicht mit`, () => { cast = cast.filter((x) => x !== id); own.cast = true; draw(); })); })); if (!cast.length) chosen.append(h('p.ed-dim', 'Noch niemand. Wähle unten eine Figur.')); drawFolk();
      if (!own.name) name.value = what && !cast.length ? what.name : auto(); const none = !!what && what.id !== 'empty' && !cast.length; okay.disabled = none || busy; okay.title = none ? 'Wähle zuerst mindestens eine Figur' : ''; okay.lastChild!.textContent = busy ? 'Film entsteht …' : 'Film anlegen';
    };
    find.oninput = drawFolk; name.oninput = () => { own.name = !!name.value.trim(); }; name.onkeydown = (e) => { if (e.key === 'Enter' && !okay.disabled) { e.preventDefault(); void go(); } };
    root.append(h('section', h('h3', '1. Was passiert?'), h('div.sf-scroll', left)), mid, who, h('div.sf-foot', h('label.ed-inline', 'Name', name), bad, h('span.ed-grow'), button('Abbrechen', close), okay)); drawPlaces(); draw(); show(); pictured(); return root;
  }, true); ed.part?.landStills([], () => {}); return made;
}
