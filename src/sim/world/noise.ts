/**
 * Regel der Unterstadt: Alle Gegner sind blind und richten sich nach dem, was sie hören.
 * Wie weit ein Held zu hören ist, hängt davon ab, was er tut und worauf er läuft. Sichtbar und übers Netz ist nur die Stufe als Zustand `loud`.
 * Gegner merken sich in `mem.ear`, wann sie wen zuletzt gehört haben; `mem.hunch` ist die Stelle, die sie absuchen, `mem.lure` eine läutende Glocke.
 */
import { exact } from '../../core/exact';
import { GROUND } from '../../contracts/ids';
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../World';
import type { Carry } from './carry';
import type { Fight } from './encounters'; // nur der Typ: Als Wert schlösse sich ein Kreis der Module
import { dist, hypot } from '../../core/math';
import { InteractableHandlers } from '../registry';
import { fv } from '../combat/effects';
import { walkTo } from '../ai/nav';
import { doneFlag } from '../../data/chapters/flags';

/** Hörweiten in Metern */
export const DIN = { still: 0, sneak: 2, soft: 3, step: 7, water: 11, dodge: 8, light: 9, heavy: 13 } as const;
/** Grenzen der drei Stufen; die Darstellung zeichnet die Ringe so groß */ export const LOUD = [3, 7, 11] as const;
/** So lange behält ein Gegner jemanden, der still geworden ist */ export const KEEP_EAR = 2;
/** Näher als das spürt er jeden */ export const TOUCH = 1.1;
/** Glocke: Reichweite, Läuten, Nachklang */ export const CHIME = { r: 26, ring: 6, rest: 14 } as const;
/** Ein Geräusch bringt sie nur zum Suchen. Erst nach dieser Zeit reicht ein zweites zum Angriff */ const SECOND = 1.1;
/** Wer so nah ist, verrät sich mit dem ersten Geräusch */ const CLOSE = 4;
/** Spitzen klingen so lange nach, damit die Anzeige nicht flackert */ const HOLD = 0.45;

/** Kleine Belohnungen der Abschnitte dieses Kapitels (data/chapters/undercity, `perk`): Socken, Trick, Klöppel, Brot, Mantel. Wirken nur hier und nur bei dem, der sie hat. */
const PERK = { socks: 'cellar_knocks', trick: 'cellar_crier', clapper: 'cellar_bell', bread: 'cellar_oven', coat: 'cellar_walk' } as const;
/** So viel leiser machen die Socken, der Mantel das Ausweichen */ const SOCKS = 0.75, COAT = 0.5; /** so viel länger klingt die Glocke, s */ const CLAPPER = 3; /** Brot: Heilung je Sekunde, nach so langer Ruhe, s */ const BREAD = 0.01, REST = 1;
function perk(w: World, a: Actor, k: keyof typeof PERK): boolean {
  if (!isStill(w) || a.kind !== 'player') return false; const has = (a.mem.hush ??= Object.fromEntries(Object.entries(PERK).map(([n, id]) => [n, !!a.setup?.story?.includes(doneFlag(id))]))) as Record<string, boolean>; return has[k]!;
}
export const isStill = (w: World) => w.state.spec.regionId === 'undercity';
export const isBlind = (w: World, a: Actor) => isStill(w) && a.team === 'foes' && a.kind === 'enemy' && !a.boss && !a.midboss;
export const chimes = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'chime');

/** Schrittgeräusch auf dem Boden unter (x, z) */
function footfall(w: World, x: number, z: number): number {
  const g = w.map.ground[Math.floor(z) * w.map.w + Math.floor(x)];
  return g === GROUND.shallow ? DIN.water : g === GROUND.moss || g === GROUND.dirt || g === GROUND.grass ? DIN.soft : DIN.step;
}
/** Wie weit dieser Held in diesem Augenblick zu hören ist */
export function dinOf(w: World, a: Actor): number {
  const act = a.action, v = hypot(a.vx, a.vz), soles = (a.mem.softSoles ?? 1) * (fv(a, 'lg_felt_soles') ? 0.5 : 1) * (perk(w, a, 'socks') ? SOCKS : 1); let r: number = DIN.still;
  if (v > 0.5) { r = a.guarding || v < 2.2 ? DIN.sneak : footfall(w, a.x, a.z); if (r > DIN.sneak && v > a.stats.moveSpeed * 1.25 && act?.id !== 'dodge') r += 2; r *= soles; }
  if (act?.id === 'dodge') return Math.max(r, DIN.dodge * soles * (perk(w, a, 'coat') ? COAT : 1));
  if (act && (act.phase === 'active' || (act.phase === 'windup' && act.t > act.windup * 0.6))) { const anim = a.anim.clip as string; if (anim !== 'interact' && anim !== 'stagger' && anim !== 'spawn' && anim !== 'revive') r = Math.max(r, /^attack|^thrust/.test(anim) ? DIN.light : DIN.heavy); }
  return r;
}
/** Geräusch an einem Ort, zu dem niemand gehört: ruhige Gegner sehen dort nach */
export function noiseAt(w: World, x: number, z: number, r: number) {
  if (!isStill(w)) return; for (const f of w.state.actors) if (!f.dead && isBlind(w, f) && !f.mem.alert && dist(f.x, f.z, x, z) < r) f.mem.hunch = { x, z, t: w.state.time };
}
/** Hat dieser Gegner den Helden in den letzten zwei Sekunden gehört, oder berührt er ihn fast? */
export const hears = (w: World, a: Actor, b: Actor): boolean => w.state.time - (a.mem.ear?.[b.id] ?? -99) < KEEP_EAR * (perk(w, b, 'trick') ? 0.5 : 1) || dist(a.x, a.z, b.x, b.z) < a.radius + b.radius + TOUCH;
/** Ein ruhiger Gegner greift an, wenn jemand sehr nah zu hören ist oder nach dem ersten Geräusch noch einmal. */
export function startles(w: World, a: Actor, b: Actor): boolean {
  if (!hears(w, a, b)) return false; const h = a.mem.hunch as { t: number; from?: number } | undefined; return dist(a.x, a.z, b.x, b.z) < CLOSE || (!!h && w.state.time - (h.from ?? h.t) > SECOND && w.state.time - a.mem.ear[b.id] < 0.3);
}

/** Der Zustand trägt die Stufe; seine Zeit steht still, damit er nicht in jedem Abbild neu übertragen wird. */
function show(w: World, a: Actor, r: number) {
  const n = r > LOUD[1] + 0.5 ? 3 : r > LOUD[0] + 0.5 ? 2 : r > DIN.sneak + 0.1 ? 1 : 0, cur = a.statuses.find((s) => s.id === 'loud');
  if (!n) { if (cur) w.clearStatus(a, 'loud'); return; } if (!cur) { w.status(a, 'loud', 4, { stacks: n }); return; } cur.t = cur.dur = 4; cur.stacks = n;
}
/** Lässt eine Glocke läuten: Alles in Hörweite läuft hin, auch mitten im Kampf. */
export function ringChime(w: World, i: Interactable, by?: Actor): boolean {
  if (i.state !== 0) return false; i.state = 1; i.prompt = ''; i.progress = 0; const ring = CHIME.ring + (by && perk(w, by, 'clapper') ? CLAPPER : 0); i.data.t = ring; w.state.run.bells = (w.state.run.bells ?? 0) + 1;
  w.emit({ type: 'fx', fx: 'chime_ring', x: i.x, z: i.z, r: 9, element: 'spirit' });
  for (const f of w.state.actors) if (!f.dead && isBlind(w, f) && dist(f.x, f.z, i.x, i.z) < CHIME.r) f.mem.lure = { x: i.x, z: i.z, until: w.state.time + ring, hp: f.hp };
  return true;
}
/** Läuft gerade zu einer Glocke. Wer getroffen wird, kommt wieder zu sich. */
export function lured(w: World, a: Actor): boolean {
  const l = a.mem.lure as { x: number; z: number; until: number; hp: number } | undefined; if (!l) return false;
  if (w.state.time > l.until || a.hp < l.hp - a.stats.maxHp * 0.04) { a.mem.lure = undefined; a.mem.target = 0; return false; }
  const d = dist(a.x, a.z, l.x, l.z); if (d > a.radius + 1.8) walkTo(w, a, l.x, l.z, 1); else a.intent.face = exact.atan2(l.x - a.x, l.z - a.z) + exact.sin(w.state.time * 5 + a.id) * 0.6; return true;
}
/** Geht zum Geräusch und tastet dort eine Weile. false = nichts gehört, der Gegner darf umherstreifen. */
export function grope(w: World, a: Actor): boolean {
  const h = a.mem.hunch as { x: number; z: number; t: number } | undefined; if (!h) return false; if (w.state.time - h.t > 5) { a.mem.hunch = undefined; return false; }
  if (dist(a.x, a.z, h.x, h.z) > 0.8) walkTo(w, a, h.x, h.z, 0.62); else a.intent.face = a.facing + exact.sin(w.state.time * 2.4 + a.id) * 0.9; return true;
}

/** Mitten im Kampf geben sie nicht auf: Wer sechs Sekunden nichts gehört hat, tastet sich zum nächsten Helden vor. Sonst stünden beide Seiten still, und der Kampf nähme kein Ende. An ruhigen Wachen, von denen noch keine gefallen ist, schleicht man weiter vorbei. */
const LULL = 6;
function creep(w: World) {
  for (const f of (w.mem.fights ?? []) as Fight[]) if (f.active && !f.done && (f.kind !== 'guard' || f.ids.some((id) => w.actor(id)?.dead ?? true))) for (const id of f.ids) {
    const a = w.actor(id); if (!a || a.dead || !isBlind(w, a)) continue; if (a.mem.alert || a.mem.hunch || a.mem.lure) { a.mem.lull = 0; continue; } if ((a.mem.lull = (a.mem.lull ?? 0) + 1) < LULL) continue;
    const h = w.players.filter((p) => w.isAlive(p) && !p.away).sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0]; if (h) a.mem.hunch = { x: h.x, z: h.z, t: w.state.time };
  }
}
/** Beim ersten Mal sagt das Spiel, wie man leise ist: noch bevor der Gegner angreift. */
function warn(w: World) { if (w.mem.noiseTold) return; w.mem.noiseTold = w.state.time + 1; /* wann, für sim/combat/unheard */ for (const p of w.players) w.toast(p.id, 'Jemand hat euch gehört! Auf Erde und Moos oder mit gehobener Deckung seid ihr leise.', 'info'); }
export function updateNoise(w: World, dt: number) {
  const now = w.state.time; let foes: Actor[] | null = null; if (w.state.tick % 60 === 0) creep(w);
  for (const f of w.state.actors) if (f.team === 'foes' && !f.mem.alert && !f.mem.caught && !f.dead && isBlind(w, f)) f.mem.calmT = now;
  for (const a of w.state.actors) {
    if (a.team !== 'heroes' || !w.isAlive(a) || a.away) continue; const m = a.mem; let r = dinOf(w, a);
    if (a.kind !== 'player' && r < DIN.light && a.defId !== 'ward_guest') r = 0; // Begleiter und Geister schleichen von selbst, Schützlinge nicht
    if (r >= (m.din ?? 0)) { m.din = r; m.dinAt = now; } else if (now - m.dinAt > HOLD) m.din = r;
    if (a.kind === 'player') { show(w, a, m.din); m.hushT = m.din > DIN.still ? 0 : (m.hushT ?? 0) + dt; if (m.hushT > REST && perk(w, a, 'bread') && a.hp < a.stats.maxHp) a.hp = Math.min(a.stats.maxHp, a.hp + a.stats.maxHp * BREAD * dt); }
    if (r <= 0 || (w.state.tick + a.id) % 3) continue;
    foes ??= w.state.actors.filter((f) => !f.dead && isBlind(w, f));
    for (const f of foes) {
      const reach = f.defId === 'wall_listener' ? r * 1.5 : f.defId === 'cave_bat' ? r * 1.25 : r; if (dist(f.x, f.z, a.x, a.z) > reach + f.radius) continue; (f.mem.ear ??= {})[a.id] = now;
      if (f.mem.alert) { f.mem.lastX = a.x; f.mem.lastZ = a.z; } else { if (a.kind === 'player') warn(w); const old = f.mem.hunch; f.mem.hunch = { x: a.x, z: a.z, t: now, from: old ? old.from ?? old.t : now }; }
    }
  }
  for (const i of w.state.interactables) if (i.kind === 'chime' && i.state > 0 && (i.data.t = (i.data.t as number) - dt) <= 0) {
    if (i.state === 1) { i.state = 2; i.data.t = CHIME.rest; } else { i.state = 0; i.prompt = 'Glocke läuten'; }
  }
}
InteractableHandlers.add('chime', { canUse: (_w, i) => i.state === 0, use(w, i, by) { ringChime(w, i, by); } });
/** Umzug: Glocken höchstens so viele, wie die Zeit hergibt; Filzsohlen nur, wenn das Ereignis sie hergab oder man durch einen Gang kam. */
export const noiseCarry: Carry = {
  id: 'noise', run: ['bells', 'heard'], mem: ['noiseTold'], hero: ['softSoles'], things: { chime: () => { /* klingt drüben aus */ } },
  give: (w, a) => { const r = w.state.run; return r.bells || r.heard || a.mem.softSoles || w.mem.noiseTold ? { ...(w.mem.noiseTold ? { told: true } : null), ...(r.bells ? { bells: r.bells } : null), ...(r.heard ? { heard: true } : null), ...(a.mem.softSoles ? { soles: true } : null) } : null; },
  take(w, a, raw, time) {
    const r = w.state.run; if (isStill(w)) { if (raw.told === true) w.mem.noiseTold = true; const n = Number.isInteger(raw.bells) ? Math.min(raw.bells as number, 3 + Math.floor(time / 3)) : 0; if (n > 0) r.bells = n; if (raw.heard === true) r.heard = true; }
    if (raw.soles === true && (w.state.spec.tunnel || w.state.interactables.some((i) => i.data.event === 'under_socks' && (w.mem.events as Record<string, unknown> | undefined)?.[`${i.id}:${a.id}`]))) a.mem.softSoles = 0.5;
  },
};
