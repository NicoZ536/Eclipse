/** Auslöser eigener Filme in den Regeln: nach dem Sieg immer, an einer Stelle und nach einem anderen Film nur in gemeinsamen Missionen. Allein erkennt beides das Bild (motion/cues), denn dort hält der Film das Spiel selbst an. */
import { hypot } from '../../../core/math';
import type { World } from '../../../sim/World';
import { story, storyOf } from '../../../sim/world/api';
import type { CutsceneData, UseDoc } from '../../shape/cutscenes';
import { playFilm } from './act';

type Cue = Extract<UseDoc, { on: 'near' }> | { on: 'win'; region: string; once: boolean } | { on: 'after'; film: string };
let cues: [id: string, use: Cue][] = [];
export function setCues(d: Readonly<CutsceneData>): void { cues = Object.entries(d.films).flatMap(([id, { own, use: u }]): [string, Cue][] => (own && u && (u.on === 'near' || u.on === 'win' || u.on === 'after') ? [[id, u as Cue]] : [])); }
/** Merker im Spielstand, derselbe wie im Bild (motion/cues) */ const seenFlag = (id: string) => `film_${id}`;
const here = (u: Cue, region: string) => u.on === 'after' || u.region === region;
export const hasCues = (w: World): boolean => cues.some(([, u]) => here(u, w.state.spec.regionId));
/** Beginn (s), längstes Warten auf Mitspieler, die noch laden, und Atempause nach dem Sieg */ const BEGIN = 0.8, PATIENCE = 20, BREATH = 3;
interface Memory { t: number; /** seit dem Sieg */ won: number; /** in dieser Welt schon gezeigt */ shown: string[]; /** läuft gerade bei jemandem */ now?: string }

const memory = (w: World) => (w.mem.packCues ??= { t: 0, won: 0, shown: [] }) as Memory;
/** Geschafft: der Auftrag, ohne Auftrag der Boss, ohne Boss das Gebiet */
const won = (w: World): boolean => { const q = w.state.run.quest; return q ? q.complete : !!w.mem.bossDown || !!(w.mem.packLand as { won?: boolean } | undefined)?.won; };
/** Merkt sich den Film, der gerade läuft. Auch während die Welt ruht. */
export function watchFilm(w: World): void { if (!cues.length) return; const film = w.mem.skripte?.rest?.film ?? (w.players.find((p) => typeof p.mem.film === 'string')?.mem.film as string | undefined); if (film) memory(w).now = film; }
export function stepCues(w: World, dt: number): void {
  if (!cues.length || !w.players.length || w.state.run.phase !== 'active') return; const m = memory(w), ready = w.players.filter((p) => !p.mem.absent), group = w.players.some((p) => p.mem.absent !== undefined); if (!ready.length) return;
  if ((m.t += dt) < BEGIN || (ready.length < w.players.length && m.t < PATIENCE)) return; if (won(w)) m.won += dt;
  const playing = w.mem.skripte?.rest || ready.some((p) => typeof p.mem.film === 'string'); if (playing) return; const ended = m.now; delete m.now;
  for (const [id, u] of cues) {
    if (m.shown.includes(id) || !here(u, w.state.spec.regionId) || (u.on !== 'win' && !group)) continue;
    if (u.on === 'after' ? ended !== u.film : u.on === 'win' ? m.won < BREATH : !ready.some((p) => w.isAlive(p) && !p.downed && hypot(p.x - u.x, p.z - u.z) <= u.r)) continue;
    /* Wer ihn schon kennt, sieht ihn mit, solange noch einer dabei ist, der ihn nicht kennt */ if (u.on !== 'after' && u.once) { if (w.players.every((p) => storyOf(w, p.id).has(seenFlag(id)))) { m.shown.push(id); continue; } for (const p of w.players) story(w, p.id, seenFlag(id)); }
    m.shown.push(id); playFilm(w, id); return;
  }
}
