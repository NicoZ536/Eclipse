import { PRIO, type Cue } from '../../audio/desk';
import { MANIFEST } from '../../audio/manifest';
import type { FilmCast, FilmId } from '../../contracts/film';
import type { ClassId } from '../../contracts/ids';
import type { SimEvent } from '../../contracts/sim';
import type { Applier, ViewHost } from '../section';
import { type ScriptsData, shape } from '../shape/scripts';
import { motionOf } from './clips';

/** Innenteile von Klang und Kamera, an die ein Skript sonst nicht herankommt */
interface Sounds { ctx: AudioContext | null; play(c: Cue): void; bank: { load(name: string): Promise<unknown>; has(name: string): boolean }; decks: { music?: Deck } }
interface Deck { want(file: string | undefined, loop: boolean, ...rest: unknown[]): void; scripted?: true }
interface Rig { cam: ViewHost['THREE']['PerspectiveCamera']['prototype']; focus: { x: number; z: number }; update(s: unknown, dt: number): void; scripted?: true }
/** Ansagen der Skripte an Klang, Musik, Kamera und Film. Solange kein Skript läuft, ist nichts davon angemeldet. */
const applier: Applier<ScriptsData> = {
  shape, view: true,
  mount(host) {
    let off: (() => void) | null = null, piece = ''; const pan = { x: 0, z: 0, t: 0, s: 0 };
    const sounds = () => host.audio as unknown as Sounds;
    /** Setzt sich vor den Plattenteller: Solange ein Skript ein Stück wünscht, läuft dieses. */
    const music = (name: string) => { piece = name; const d = sounds().decks?.music; if (!d || d.scripted) return; const want = d.want.bind(d); d.scripted = true; d.want = (file, loop, ...rest) => (piece && MANIFEST.music[piece] ? want(MANIFEST.music[piece], true, ...rest) : want(file, loop, ...rest)); };
    /** Schwenkt in weichem Bogen hin und zurück, die Blickrichtung bleibt. Die freie Kamera des Editors bleibt unberührt. */
    const camera = (x: number, z: number, s: number) => {
      Object.assign(pan, { x, z, s, t: 0 }); const rig = (host.render as unknown as { rig?: Rig }).rig; if (!rig || rig.scripted) return; rig.scripted = true; const update = rig.update.bind(rig);
      rig.update = (session, dt) => {
        update(session, dt); if (pan.t >= pan.s || (host as { view?: { free: boolean } }).view?.free) return; pan.t += dt; const ramp = Math.min(0.9, pan.s / 3), k = Math.min(1, pan.t / ramp, (pan.s - pan.t) / ramp), e = k <= 0 ? 0 : k * k * (3 - 2 * k), dx = (pan.x - rig.focus.x) * e, dz = (pan.z - rig.focus.z) * e;
        rig.cam.position.x += dx; rig.cam.position.z += dz; rig.focus.x += dx; rig.focus.z += dz; rig.cam.updateMatrixWorld();
      };
    };
    const film = async (id: string) => {
      if (host.film.playing) return; const s = host.app.session, me = s?.state.actors.find((a) => a.id === s.localId); if (!s || !me?.look) return; const others = s.state.actors.filter((a) => a.kind === 'player' && a !== me && a.look), mate = s.state.actors.find((a) => a.kind === 'companion' && !a.dead);
      const cast: FilmCast = { hero: { classId: me.defId as ClassId, look: me.look }, mate: mate?.look ? { defId: mate.defId, look: mate.look } : null, ...(others.length ? { more: others.map((a) => ({ classId: a.defId as ClassId, look: a.look! })) } : {}) };
      const rest = host.app.alone && !host.app.paused; if (rest) host.app.setPaused(true); try { await host.film.play(id as FilmId, cast); } finally { if (rest) host.app.setPaused(false); }
    };
    const hear = (e: SimEvent) => {
      if (e.type !== 'script') return;
      if (e.what === 'sound') { const a = sounds(); if (!a.ctx || !MANIFEST.sfx[e.name]) return; const cue: Cue = { name: e.name, bus: 'world', prio: PRIO.key, db: e.v ?? 0, limits: [], ...(e.x !== undefined ? { at: { x: e.x, z: e.z! } } : {}) }; if (a.bank.has(e.name)) a.play(cue); else void a.bank.load(e.name).then(() => a.play(cue), () => {}); }
      else if (e.what === 'music') music(e.name); else if (e.what === 'camera') camera(e.x ?? 0, e.z ?? 0, e.v ?? 3); else if (e.what === 'film') void film(e.name);
      else if (e.actorId === undefined) motionOf(host).call(e.name); else motionOf(host).perform(e.actorId, e.name, e.v ?? 1);
    };
    host.on('world', () => { piece = ''; pan.t = pan.s = 0; });
    return { set(data) { const need = data.scripts.some((s) => s.on); if (need && !off) off = host.on('sim', hear); else if (!need && off) { off(); off = null; piece = ''; pan.s = 0; } } };
  },
};
export default applier;
