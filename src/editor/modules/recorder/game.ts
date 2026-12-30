import type { Actor, GameCommand, MapSpec, SimEvent } from '../../../contracts/sim';
import type { ProfileSave } from '../../../contracts/meta';
import type { World } from '../../../sim/World';
import { resolveAt, solidAt } from '../../../sim/movement';
import { Abilities, Boons, Statuses } from '../../../sim/registry';
import type { Kit, Start } from '../../game/kit';
import type { GameplayPart } from '../gameplay/game';
import type { Mode } from '../gameplay/game/live';
import type { StatesPart } from '../states/game';
import type { SimPack } from '../states/game/sim';
import type { Origin, Patch } from './tape';

export interface RecorderPart {
  touch(a: Actor): 'wall' | 'gate' | null; /** Mittelpunkt in fester Umgebung oder außerhalb der Karte */ buried(a: Actor): 'wall' | 'outside' | null;
  /** Name aus dem Spiel */ title(what: 'ability' | 'status' | 'boon' | 'room', id: string | number): string | undefined;
  seed(w: World): number;
  /** Was nötig ist, um diese Szene wieder genauso zu beginnen */ origin(w: World, project: Record<string, unknown>): Origin;
  /** Beginnt eine aufgezeichnete Szene neu, mit demselben Helden. `armed` läuft, sobald die Welt steht, vor ihrem ersten Schritt. */ begin(o: Pick<Origin, 'start' | 'profile'> & { /** fehlt: wie die App sie heute bildet */ spec?: MapSpec }, armed: (w: World) => void): Promise<void>;
  /** Dauerhafte Eingriffe (Unverwundbar, festgehaltene Werte …), die gerade gelten */ readonly mode: Mode; /** Schaltet sie um; `whole` mit Wirkung auf die Welt */ dress(m: Mode | undefined, whole?: boolean): void;
  /** Stand vor dem laufenden Schritt, falls jemand eingegriffen hat */ readonly patch: Patch['sim'] | null; /** Setzt ihn beim Nachspielen */ place(p: Patch): void;
  /** Nimmt der App die Befehle ab, solange die Aufnahme sie gibt */ mute(on: boolean): void;
  /** Verwirft angesparte Zeit der Sitzung: Ein mitten im Bild festgehaltener Stand rechnete sonst gleich einige Schritte weiter. */ settle(): void;
  /** Rechnet Schritte ohne Bild, höchstens `ms` lang oder bis `stop` erfüllt ist */ rush(w: World, ms: number, stop: () => boolean): number;
  /** Zeigt noch offene Gespräche wieder an */ reopen(w: World): void;
  picture(width: number): string; device(): { screen: string; gpu: string };
}
/** Ereignisse, die Bild und App auch nach schnellem Vorlauf brauchen */ const LASTING = new Set<SimEvent['type']>(['runEnd', 'bossDown', 'bossPhase', 'panel']);

export default (kit: Kit): RecorderPart => {
  const app = kit.app as unknown as { profile: ProfileSave; specOf(r: string, ...rest: unknown[]): MapSpec };
  /** eigener Spielstand, solange der der Aufnahme gilt */ let own: ProfileSave | null = null;
  kit.on('world', (w) => { if (!w && own) { app.profile = own; own = null; } });
  const live = () => kit.part<GameplayPart>('gameplay').live, states = () => kit.part<StatesPart>('states'), none: Mode = { on: [], held: [], muted: [] };
  return {
    get mode() { return live().mode; }, dress(m, whole) { if (whole) live().wear(m ?? none); else live().dress(m ?? none); }, get patch() { return states().patch; },
    place(p) { states().place(p.sim as SimPack); if (p.mode) live().dress(p.mode as Mode); live().before(kit.world!); },
    touch(a) { const w = kit.world; if (!w || a.dead) return null; const r = a.radius + 0.03; if (resolveAt(w.map, NONE, a.x, a.z, r).hit) return 'wall'; return resolveAt(w.map, w.state.gates, a.x, a.z, r).hit ? 'gate' : null; },
    buried(a) { const w = kit.world; if (!w) return null; if (a.x < 0 || a.z < 0 || a.x > w.map.w || a.z > w.map.h) return 'outside'; if (solidAt(w.map, a.x, a.z)) return 'wall'; return resolveAt(w.map, NONE, a.x, a.z, a.radius * 0.35).hit ? 'wall' : null; },
    title: (what, id) => (what === 'room' ? kit.world?.map.rooms.find((r) => r.id === id)?.name : { ability: Abilities, status: Statuses, boon: Boons }[what].find(String(id) as never)?.name) || undefined,
    seed: (w) => (w.rng as unknown as { s: number }).s,
    // Beim Betreten steht die App noch im Ladebild; Ort und Auftrag kommen darum aus der Welt selbst.
    origin(w, project) { const s = w.state.spec, start: Start = s.regionId === 'hub' ? { place: 'hub' } : { place: 'run', region: s.regionId, difficulty: s.difficulty, seed: s.seed, ...(s.quest ? { quest: s.quest.id } : {}) }; const c = kit.app.character, me = w.actor(kit.session!.localId)!; return { start, spec: structuredClone(w.state.spec), profile: structuredClone(app.profile), project: structuredClone(project), mode: live().mode, hero: { id: me.id, name: c?.name ?? me.name, cls: String(me.defId), level: me.level } }; },
    async begin(o, armed) {
      const { spec } = o; if (spec?.scene) throw new Error('Von Hand gebaute Szenen wie der Anfang lassen sich nicht wiederholen: Dort lenkt ein Film mit.');
      kit.app.quitToTitle(); own ??= app.profile; app.profile = structuredClone(o.profile) as ProfileSave;
      // Die Karte entsteht aus der aufgezeichneten Beschreibung, nicht aus dem, was heute dabei herauskäme (Tageskette, Türen, Ausbau).
      const real = app.specOf, off = kit.on('world', (w) => { if (w) { off(); armed(w); } }); if (spec) app.specOf = (r, ...rest) => (r === spec.regionId ? structuredClone(spec) : real.call(app, r, ...rest));
      try { await kit.start(o.start); } finally { app.specOf = real; off(); }
    },
    mute(on) { const s = kit.session as unknown as { command?: (c: GameCommand) => void } | null; if (!s) return; if (on) s.command = () => {}; else delete s.command; },
    settle() { const s = kit.session as unknown as { acc: number } | null; if (s) s.acc = 0; },
    rush(w, ms, stop) {
      const end = performance.now() + ms, keep: SimEvent[] = []; let n = 0;
      while (!stop()) { w.step(1 / 60); n++; for (const e of w.drain()) if (LASTING.has(e.type)) keep.push(e); if ((n & 7) === 0 && performance.now() > end) break; }
      w.events.push(...keep); return n;
    },
    reopen(w) { w.reopenDialogs(kit.session!.localId); },
    picture(width) { const c = kit.parts.gl.domElement, k = Math.min(1, width / c.width), o = document.createElement('canvas'); o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k)); o.getContext('2d')!.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.72); },
    device() { const gl = kit.parts.gl.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return { screen: `${screen.width} × ${screen.height}, Bild ${kit.view.size.w} × ${kit.view.size.h}, Dichte ${devicePixelRatio}`, gpu: String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER)) }; },
  };
};
const NONE: never[] = [];
