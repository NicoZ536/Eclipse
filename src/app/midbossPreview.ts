/**
 * Zwischengegner direkt öffnen, nur mit ?debug: `?debug&midboss=raven_hunter`, dazu `cls=guardian|shade|arcanist|soulcaller`,
 * `level=12` (sonst die Stufe des Gebiets), `turn` (beginnt verletzt und ohne Auftritt, kurz vor der Wendung). Ohne Figur entsteht eine Probefigur.
 */
import { CLASS_IDS, MIDBOSS_IDS, type ClassId, type MidbossId } from '../contracts/ids';
import { gainXp, xpForLevel } from '../meta/progress';
import { Enemies, Regions } from '../sim/registry';
import type { World } from '../sim/World';
import { startMidboss } from '../sim/world/midboss';
import type { App } from './App';
import { LocalSession } from './LocalSession';

/** Größter Kampfraum der Karte: dort hat er Platz */
const arenaOf = (w: World) => w.map.rooms.filter((r) => r.type !== 'start' && r.type !== 'boss').reduce((o, r) => (r.r > o.r ? r : o));
/** Stellt die Helden in den Raum und den Gegner dazu. Was dort sonst wartet, verschwindet. */
export function stageMidboss(w: World, id: MidbossId, turn = false, onDone?: () => void) {
  const r = arenaOf(w), heroes = w.state.actors.filter((a) => a.team === 'heroes'); for (const a of [...w.state.actors]) if (a.team === 'foes') w.removeActor(a.id);
  heroes.forEach((a, i) => { const at = w.freeSpot(r.x + i * 1.4, r.z + Math.min(r.r - 2, 8), a.radius); a.x = a.px = at.x; a.z = a.pz = at.z; });
  startMidboss(w, r.id, id, { onSpawn: (_w, a) => { if (turn) a.hp = a.stats.maxHp * 0.55; }, onDone });
}
export function previewMidboss(app: App, search = location.search) {
  const q = new URLSearchParams(search), id = q.get('midboss') as MidbossId; if (!q.has('debug') || !MIDBOSS_IDS.includes(id)) return;
  const cls = q.get('cls') as ClassId, region = Enemies.get(id).midboss!.region; if (!app.character) { const c = app.createCharacter('Probe', CLASS_IDS.includes(cls) ? cls : 'guardian'), level = Number(q.get('level')) || Regions.get(region).level; while (c.level < level) gainXp(app.profile, c, xpForLevel(c.level) - c.xp); }
  if (!app.profile.story.unlockedRegions.includes(region)) app.profile.story.unlockedRegions.push(region);
  const go = app.startExpedition(region, 'wanderer'); if (!go.ok) return console.warn(go.message);
  const wait = setInterval(() => { const s = app.session; if (!(s instanceof LocalSession) || s.state.spec.regionId !== region || app.screen !== 'game') return; clearInterval(wait); stageMidboss(s.world, id, q.has('turn')); }, 100);
}
