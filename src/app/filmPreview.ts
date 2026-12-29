/** Vorschau über die Adresse, nur mit ?debug: `?debug&film=kette`, `film=laterne` ein Kapitelende wie `film=k_woods` oder jeder andere Film, auch ein noch nicht freigegebener, dazu `cls=guardian|shade|arcanist|soulcaller`. */
import type { FilmApi, FilmCast } from '../contracts/film';
import type { ClassId } from '../contracts/ids';
import type { RenderApi } from '../contracts/app';
import { theDeck } from '../film/deck';
import { isFilm } from '../film/late';

const WEAPON: Record<ClassId, string> = { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff' };
export function previewCast(cls: ClassId): FilmCast {
  const mate = cls === 'guardian' ? 'arcanist' : 'guardian', look = (c: ClassId, tint: string) => ({ weapon: WEAPON[c], armorTier: 1, weaponTier: 1, tint }) as unknown as FilmCast['hero']['look'];
  return { hero: { classId: cls, look: look(cls, '#7a3040') }, mate: { defId: `c_${mate}`, look: look(mate, '#3a5a8a') } };
}
export function previewFilm(film: FilmApi, render: Pick<RenderApi, 'setBackdrop'>, root: HTMLElement, search = location.search) {
  const q = new URLSearchParams(search), id = q.get('film'); if (!q.has('debug') || !isFilm(id)) return;
  const c = q.get('cls') as ClassId, cast = previewCast(WEAPON[c] ? c : 'guardian'), b = document.createElement('button'); b.type = 'button'; b.textContent = 'Film starten'; b.style.cssText = 'position:fixed;z-index:9999;left:50%;top:50%;transform:translate(-50%,-50%);padding:1rem 1.6rem;font:600 1.2rem system-ui;color:#fbf3df;background:#000c;border:1px solid #ffd58a'; document.body.append(b); film.prepare(id, cast); (window as { __deckNow?: unknown }).__deckNow = () => theDeck.now;
  b.addEventListener('click', async () => {
    b.hidden = true; const others = [...root.children] as HTMLElement[]; for (const e of others) e.style.visibility = 'hidden'; const t0 = performance.now(), end = await film.play(id, cast);
    console.info('Film', id, end, ((performance.now() - t0) / 1000).toFixed(1) + ' s'); (window as { __film?: string }).__film = end; for (const e of others) e.style.visibility = ''; render.setBackdrop({ kind: 'title' }); b.hidden = false;
  });
}
