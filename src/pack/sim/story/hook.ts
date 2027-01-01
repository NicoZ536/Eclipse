import type { World } from '../../../sim/World';
import { LANDS } from '../../../data/lands';
import { story, storyOf } from '../../../sim/world/api';
import { resting } from '../../scripting/rest';
import { live as scripts, stateOf } from '../../scripting/state';
import { adoptFights } from '../scene/folk';
import { playFilm } from './act';
import { hasCues, stepCues, watchFilm } from './cues';
import { liveLand, openLand } from './lands';
import { live } from './people';
import { stock } from './stock';

/** Hängt die Geschichte an eine Welt: Bewohner, eigene Gebiete, Filme der Kapitel, Tempo. Nur, wenn es dort etwas zu tun gibt. */
const hooked = new WeakSet<World>();
const busy = (w: World): boolean => { const { regions, quests, dialogue, campaign } = stock, id = w.state.spec.regionId; return LANDS.has(id) || w.state.spec.quest?.kind === 'own' || Object.values(dialogue.people).some((p) => p.spots.some((s) => s.region === id)) || Object.keys(dialogue.talks).length + Object.keys(dialogue.changed).length > 0 || !!campaign.films[chapterOf(w)] || Object.keys(quests.own).length > 0 || Object.keys(regions.own).length > 0 || hasCues(w); };
const chapterOf = (w: World): string => w.state.spec.quest?.chapter ?? w.state.spec.regionId;
export function hook(w: World): void {
  if (w.map.scene) return; openLand(w); const { xp } = stock.campaign.pace; if (xp && !w.mem.packPace) { w.mem.packPace = xp; w.mem.xpRate = ((w.mem.xpRate as number | undefined) ?? 1) * xp; }
  if (hooked.has(w) || !busy(w)) return; hooked.add(w); const step = w.step.bind(w), catchUp = w.catchUp.bind(w);
  w.step = (dt = 1 / 60) => { watchFilm(w); /* Während eines gemeinsamen Films ruht die Welt; hat ein Skript ihn gestartet, wacht dessen eigener Haken darüber */ if (w.mem.skripte && resting(w, stateOf(w), dt)) return; step(dt); adoptFights(w); live(w, dt); liveLand(w, dt); films(w, dt); stepCues(w, dt); /* Ohne Blaupausen holt niemand die Ereignisse ab */ if (!scripts.scripts.length && w.mem.skripte?.raised.length) w.mem.skripte.raised = []; };
  w.catchUp = (a, dt) => { if (!w.mem.skripte?.rest) catchUp(a, dt); };
}
/** Filme zwischen den Kapiteln: jeder einmal je Spielstand */
function films(w: World, dt: number): void {
  const f = stock.campaign.films[chapterOf(w)], m = (w.mem.packFilms ??= { t: 0 }) as { t: number }; if (!f || !w.players.length || w.state.run.phase !== 'active') return; if ((m.t += dt) < 1.2) return; const q = w.state.run.quest, last = q?.step === 'boss', over = last && (q.complete || w.mem.bossDown);
  const show = (film: string | undefined, key: string): boolean => { const flag = `x_film_${chapterOf(w)}_${key}`; if (!film || w.players.every((p) => storyOf(w, p.id).has(flag))) return false; for (const p of w.players) story(w, p.id, flag); playFilm(w, film); return true; };
  if (over) { if ((w.mem.packOver = ((w.mem.packOver as number | undefined) ?? 0) + dt) > 3) show(f.after, 'after'); return; } if (!w.mem.packBegun) { w.mem.packBegun = true; if (!show(f.first, 'first') && last) show(f.before, 'before'); }
}
