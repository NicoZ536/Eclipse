import { PRIO, type Cue } from '../../audio/desk';
import { MANIFEST, SOUNDS } from '../../audio/manifest';
import { partyOf } from '../../app/chapterFilm';
import type { AnimClip } from '../../contracts/ids';
import type { FilmId } from '../../contracts/film';
import type { Actor, SimEvent } from '../../contracts/sim';
import { setAction } from '../../sim/combat/actions';
import { swaps } from '../../core/swap';
import { packFiles } from '../files';
import type { Applier, ViewHost } from '../section';
import { type ScriptsData, shape } from '../shape/scripts';
import { motionOf } from './clips';
import { stageView } from './scripting/stage';

/** Innenteile von Klang und Kamera, an die ein Skript sonst nicht herankommt */
interface Sounds { ctx: AudioContext | null; play(c: Cue): void; bank: { load(name: string): Promise<unknown>; has(name: string): boolean }; decks: { music?: Deck } }
interface Deck { want(file: string | undefined, loop: boolean, ...rest: unknown[]): void; scripted?: true }
interface Rig { cam: ViewHost['THREE']['PerspectiveCamera']['prototype']; focus: { x: number; z: number }; update(s: unknown, dt: number): void; scripted?: true }
/** Vorhersage der eigenen Figur in einer gemeinsamen Mission (src/net/ClientSession). Allein gibt es sie nicht. */ interface Foresight { localId: number; me?: Actor; hostNow?(): number; state: { actors: Actor[] } }
/** Bewegt die eigene Figur auch in der Vorhersage, für den Rest der Zeit, die auf dem Spielserver noch bleibt. Sonst liefe sie auf dem eigenen Gerät weiter und spränge zurück. */
function poseOwn(s: Foresight | null, id: number | undefined, clip: AnimClip, sec: number) {
  const me = s?.me; if (!me || !s.hostNow || id !== s.localId || me.dead || me.downed) return; const ac = s.state.actors.find((a) => a.id === id)?.mem.ac as { id: string; start: number } | undefined, t = ac?.id === 'interact' ? Math.max(0, s.hostNow() - ac.start) : 0; if (t >= sec) return;
  setAction(me, 'interact', 0, sec, 0, clip); me.action!.t = me.anim.t = t;
}
/** Ansagen der Skripte an Klang, Musik, Kamera und Film. Solange kein Skript und kein Ablauf der Werkbank läuft, ist nichts davon angemeldet. */
export interface Ears { /** `who` braucht die Ansagen, solange `on` gilt */ use(who: string, on: boolean): void; /** beendet einen Film, den ein Skript gestartet hat */ hush(): void }
const listening = new WeakMap<object, Ears>();
export function earsOf(host: ViewHost): Ears { let e = listening.get(host.app); if (!e) listening.set(host.app, (e = listen(host))); return e; }
/** Eingeführter Klang (`asset:<Datei>`) als gewöhnlicher Effekt; seine Lautheit gilt als üblich */
function lendSound(name: string): boolean { const id = name.startsWith('asset:') ? name.slice(6) : '', url = id && packFiles.get(id); if (!url) return false; swaps.set(`audio/eigen/${id}`, url); MANIFEST.sfx[name] = [`eigen/${id}`]; SOUNDS[name] = { pack: 'kern', load: 'demand', rate: 48000, level: 0, lufs: [-16] }; return true; }
function listen(host: ViewHost): Ears {
    const users = new Set<string>(); let off: (() => void)[] | null = null, piece = '', /** Film, den ein Skript gestartet hat */ shown = ''; const pan = { x: 0, z: 0, t: 0, s: 0 };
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
    /** Wie jeder Zwischenfilm des Spiels: Die Welt ruht so lange, ohne Pausenmenü und Spielanzeige. In der Gruppe läuft er gemeinsam, und die Welt ruht auf dem Spielserver (scripting/rest). */
    const film = async (id: string) => {
      const { app } = host, s = app.session, cast = s && partyOf(s); if (host.film.playing || !cast) return; shown = id;
      try { if (app.prolog) { app.prolog.interlude(id as FilmId, cast); while (host.film.playing) await new Promise((ok) => { setTimeout(ok, 200); }); } else await host.film.play(id as FilmId, cast); } finally { shown = ''; }
    };
    const play = (name: string, db: number, at?: { x: number; z: number }) => { const a = sounds(); if (!a.ctx || (!MANIFEST.sfx[name] && !lendSound(name))) return; const cue: Cue = { name, bus: 'world', prio: PRIO.key, db, limits: [], ...(at ? { at } : {}) }; if (a.bank.has(name)) a.play(cue); else void a.bank.load(name).then(() => a.play(cue), () => {}); };
    const stage = stageView(host, play);
    const hear = (e: SimEvent) => {
      if (e.type !== 'script' || (e.playerId !== undefined && e.playerId !== host.app.session?.localId)) return;
      switch (e.what) {
        case 'sound': play(e.name, e.v ?? 0, e.x === undefined ? undefined : { x: e.x, z: e.z! }); return;
        case 'music': music(e.name); return; case 'camera': camera(e.x ?? 0, e.z ?? 0, e.v ?? 3); return; case 'film': void film(e.name); return;
        case 'pose': poseOwn(host.app.session as unknown as Foresight | null, e.actorId, e.name as AnimClip, e.v ?? 1); return;
        case 'clip': if (e.actorId === undefined) motionOf(host).call(e.name); else motionOf(host).perform(e.actorId, e.name, e.v ?? 1); return;
        default: stage.hear(e);
      }
    };
    host.on('world', () => { piece = ''; pan.t = pan.s = 0; stage.clear(); });
    return { hush() { if (shown && host.film.playing === shown) host.film.stop(); }, use(who, on) { if (on) users.add(who); else users.delete(who); if (users.size && !off) off = [host.on('sim', hear), host.on('frame', (e) => stage.frame(e.dt))]; else if (!users.size && off) { for (const f of off) f(); off = null; piece = ''; pan.s = 0; stage.dispose(); } } };
}
const applier: Applier<ScriptsData> = {
  shape, view: true,
  mount(host) { const ears = earsOf(host); return { set(data) { /* Wer am Skript arbeitet, will nicht den Film von eben zu Ende sehen */ ears.hush(); ears.use('scripts', data.scripts.some((s) => s.on)); } }; },
};
export default applier;
