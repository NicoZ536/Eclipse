import { PRIO, type Cue } from '../../audio/desk';
import { MANIFEST } from '../../audio/manifest';
import type { GameSession } from '../../contracts/app';
import type { SimEvent } from '../../contracts/sim';
import type { Applier, ViewHost } from '../section';
import { type EffectsData, type Whole, NORMAL, isOwn, shape } from '../shape/effects';
import type { At, Sound } from './effects/calls';
import { type Watch, engage, keyOf, placeOf, watchOf, within } from './effects/hook';

/** Für Objekte der Karte, Filme und den Editor: eigene Effekte abspielen */
export interface EffectsView { /** Spielt einen eigenen Effekt; `scene` ohne Angabe = die laufende Karte. false = es gibt ihn nicht */ play(id: string, at: At, w?: Watch | null): boolean; every(id: string): number; /** eigene Effekte mit Namen */ list(): { id: string; name: string }[]; noise(s: Sound): void }
export const effectsView: { now: EffectsView | null } = { now: null };
interface Picture { scene: object; handle(e: SimEvent, s: GameSession): void; levelUp(id: number): void }
interface Sounds { ctx: AudioContext | null; play(c: Cue): void; bank: { load(name: string): Promise<unknown>; has(name: string): boolean } }
/** So lange (s) gehört ein Treffer noch zur zuletzt ausgelösten Fähigkeit, wenn sie schon vorbei ist (Geschosse) */ const TRAIL = 2.5;

/** Eigene und geänderte Effekte. Nur Bild und Klang: Die Regeln merken nichts davon, und auf dem Spielserver läuft nichts mit. */
export const mount = (host: ViewHost) => {
  let data: Readonly<EffectsData> = shape.empty(), leave: (() => void) | null = null, wired = false; const picture = host.render as unknown as Picture, cast = new Map<number, { id: string; at: number }>();
  const noise = (s: Sound) => { const a = host.audio as unknown as Sounds; if (!a.ctx || !Object.hasOwn(MANIFEST.sfx, s.name)) return; const cue = { name: s.name, bus: 'world', prio: PRIO.key, db: s.db, rate: s.rate, limits: [], at: { x: s.x, z: s.z } } as Cue; if (a.bank.has(s.name)) a.play(cue); else void a.bank.load(s.name).then(() => a.play(cue), () => {}); };
  const kasten = () => { const w = watchOf(picture.scene); if (w) w.sound = noise; return w; };
  const play = (id: string, at: At, w = kasten()): boolean => { const e = Object.hasOwn(data.own, id) ? data.own[id] : undefined; if (!e) return false; w?.play(e, at); return true; };
  /** Eigener Effekt an einer Fähigkeit: am Ereignis selbst oder am Treffer, den sie auslöst */
  const used = (e: SimEvent, s: GameSession) => {
    if (e.type === 'cast') { if (e.phase === 'active') cast.set(e.actorId, { id: e.ability, at: s.state.time }); const u = data.abilities[e.ability]; return u && { id: u[e.phase], instead: !!u.instead }; }
    if (e.type !== 'hit' || e.dot) return undefined; const now = s.state.actors.find((a) => a.id === e.srcId)?.action?.id, was = cast.get(e.srcId), id = now && data.abilities[now]?.hit ? now : was && s.state.time - was.at < TRAIL ? was.id : undefined, u = id ? data.abilities[id] : undefined; return u?.hit ? { id: u.hit, instead: !!u.instead } : undefined;
  };
  /** Führt das Rezept des Spiels aus, geregelt oder stumm. */
  const guided = (at: At, all: Whole, mute: boolean, work: () => void) => within({ at, all, mute, born: kasten()?.time ?? 0 }, work);
  const wire = () => {
    if (wired) return; wired = true; const handle = picture.handle.bind(picture), rise = picture.levelUp.bind(picture);
    picture.handle = (e, s) => {
      if (!leave) return handle(e, s); const own = e.type === 'fx' && isOwn(e.fx), change = own ? undefined : data.changed[keyOf(e) ?? ''], use = Object.keys(data.abilities).length ? used(e, s) : undefined, at = own || change || use?.id || use?.instead ? placeOf(e, s) : null; if (!at) return handle(e, s);
      const mine = own ? (e as { fx: string }).fx : use?.id, mute = own || !!change?.layers || !!(use?.instead && (use.id || e.type === 'cast')); guided(at, change?.all ?? NORMAL, mute, () => handle(e, s)); if (change?.layers && !use?.instead) kasten()?.play({ layers: change.layers, all: change.all, r: change.r, reach: change.reach }, at); if (mine) play(mine, at);
    };
    picture.levelUp = (id) => { const c = leave ? data.changed.level : undefined, a = c && host.app.session?.state.actors.find((q) => q.id === id); if (!c || !a) return rise(id); const at = { x: a.x, z: a.z, dir: a.facing }; guided(at, c.all, !!c.layers, () => rise(id)); if (c.layers) kasten()?.play({ layers: c.layers, all: c.all, r: c.r }, at); };
  };
  effectsView.now = { play, every: (id) => data.own[id]?.every ?? 1.5, noise, list: () => Object.entries(data.own).map(([id, e]) => ({ id, name: e.name })) }; host.on('world', () => { cast.clear(); });
  return { set(d: Readonly<EffectsData>) { data = d; const need = shape.count(d as EffectsData) > 0; if (need && !leave) { wire(); leave = engage(); } else if (!need && leave) { leave(); leave = null; cast.clear(); } } };
};
export default { shape, mount } satisfies Applier<EffectsData>;
