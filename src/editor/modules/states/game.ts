import { LocalSession } from '../../../app/LocalSession';
import type { DialogSpec, SimEvent } from '../../../contracts/sim';
import type { ProfileSave } from '../../../contracts/meta';
import { newId } from '../../../meta/common';
import type { World } from '../../../sim/World';
import type { Kit } from '../../game/kit';
import type { Pose } from '../../game/view';
import { type MapPack, type SimPack, type SimSnap, forgetMap, putMap, putSim, simPlain, simSum, takeMap, takeSim } from './game/sim';
import { forgetNames } from './game/names';
import { Recorder, type Trace, replay } from './game/trace';

/** Kurzangaben für Listen, ohne den Stand selbst zu öffnen */
export interface StateMeta { region: string; quest: string | null; difficulty: string; hero: string; classId: string; level: number; tick: number; /** Spielzeit des Laufs, s */ time: number; foes: number; /** 0..1 */ hp: number; at: number }
interface AppPack { profile: ProfileSave; sentSetup: string; localId: number; runId: string; acc: number; endT: number }
interface ViewPack { pose: Pose; free: boolean }
interface Common { meta: StateMeta; app: AppPack; view: ViewPack; /** kleines JPEG als Datenadresse */ image?: string; sum: string }
/** Stand im Speicher; gilt, solange die Seite des Spiels offen ist, und lädt ohne Wartezeit. */
export interface LiveState extends Common { sim: SimSnap; world: World; /** Mitschnitt für offene Abläufe, siehe `StateFile` */ trace: Trace | null }
/** Stand als reines JSON für Server und Datei */
export interface StateFile extends Common { format: 1; map: MapPack; sim: SimPack; /** Weg zu Abläufen, die sich nicht aufschreiben lassen; fehlt, wenn es keine gibt */ trace: Trace | null }
export interface RestoreReport { /** Stimmt der geladene Stand Bit für Bit mit dem gesicherten überein? */ exact: boolean; /** Abläufe, die es nicht mehr gibt */ missing: string[]; /** nachgespielte Schritte */ replayed: number }

/** Spielteil `states`: Darauf bauen auch Aufzeichnung und Prüfungen (`kit.part<StatesPart>('states')`). */
export interface StatesPart {
  /** Sichert die laufende Lage. Dauert wenige Millisekunden und verändert nichts. Nur zwischen zwei Schritten aufrufen, also nie aus `sim`-Ereignissen heraus. */ capture(): LiveState;
  /** Stellt eine Lage wieder her, gleich ob sie aus dem Speicher oder einer Datei kommt. Läuft dieselbe Welt noch, geschieht alles sofort beim Aufruf. */ restore(s: LiveState | StateFile, progress?: (share: number) => void): Promise<RestoreReport>;
  /** Wie `restore`, aber nur in der laufenden Welt und ohne Warten; null, wenn sie nicht mehr läuft */ restoreNow(s: LiveState): RestoreReport | null;
  /** Reines JSON zum Ablegen */ toFile(s: LiveState): StateFile;
  /** Prüfsumme über die ganze Welt samt Zufallsstand */ sum(): string;
  /** Merkt Eingriffe seit dem letzten Schritt; muss vor allem anderen laufen, was die Welt vor einem Schritt ändert. */ observe(w: World): void;
  /** Stand vor dem laufenden Schritt, falls von außen eingegriffen wurde; für die Aufzeichnung */ readonly patch: SimPack | null;
  /** Setzt die laufende Welt beim Nachspielen auf so einen Stand. Tut nichts, wenn sie schon dort steht. */ place(p: SimPack): void;
  /** Lesbares Abbild zum Vergleichen */ plain(s: LiveState | StateFile): Record<string, unknown>;
  /** Vorschaubild des nächsten gezeichneten Bilds */ picture(): Promise<string>;
  /** Der Editor hat die Welt von außen verändert. */ touched(): void;
  /** Register oder Karte haben sich geändert. */ renamed(): void;
}

/** Innenteile der App, die das Wechseln der Lage braucht */
interface AppInner { profile: ProfileSave; session: LocalSession | null; sentSetup: string; endT: number; arriving: number; dirty: boolean; saveIn: number; summary: unknown; talking: boolean; screen: string; settled: WeakSet<object>; loader: { busy: boolean }; turn(s: string): void; onSim(e: SimEvent, s: LocalSession): void; enterWorld(view: { place: string; why?: string }, make: () => LocalSession): void }
interface SessionInner { role: 'solo'; world: World; localId: number; runId: string; alpha: number; acc: number; out: SimEvent[] }
interface Talk { playerId: number; dialog: DialogSpec }

export default (kit: Kit): StatesPart => {
  const app = () => kit.app as unknown as AppInner, inner = (s: LocalSession) => s as unknown as SessionInner; let rec: Recorder | null = null, seen: World | null = null;
  const need = () => { const s = kit.session; if (!s) throw new Error('Dafür muss eine Szene laufen. Starte oben eine.'); if (app().loader.busy) throw new Error('Die Szene lädt noch.'); return s; };

  kit.on('world', (w) => { rec = null; seen = w; if (!w) return; const command = w.command.bind(w); w.command = (id, c) => { if (rec && seen === w) rec.command(id, c, () => command(id, c)); else command(id, c); }; });
  const mine = (w: World) => (w === seen ? (rec ??= new Recorder(w)) : null); kit.on('before', (w) => mine(w)?.before()); kit.on('after', () => rec?.after());

  const talks = (w: World, id: number) => Object.values((w.mem.dialogs ?? {}) as Record<string, Talk>).filter((d) => d.playerId === id);
  const takeApp = (s: LocalSession): AppPack => ({ profile: structuredClone(app().profile), sentSetup: app().sentSetup, localId: s.localId, runId: s.runId, acc: inner(s).acc, endT: app().endT });

  /** Alles um die Welt herum: Spielstand, Kamera, offene Gespräche, Figuren und Effekte im Bild */
  const dress = (s: LocalSession, f: LiveState | StateFile, open: Talk[]) => {
    const a = app(), o = inner(s); o.localId = f.app.localId; o.runId = f.app.runId; o.acc = f.app.acc; o.alpha = 0; o.out = [];
    // Einstellungen gehören zum Gerät, nicht zur Lage
    a.profile = { ...structuredClone(f.app.profile), settings: { ...a.profile.settings, companion: f.app.profile.settings.companion } }; a.sentSetup = f.app.sentSetup; a.endT = f.app.endT; a.settled.delete(s); a.summary = null; a.dirty = true; a.saveIn = 0.8; if (a.screen !== 'game') a.turn('game');
    /* bestellte Einzelschritte galten der alten Lage */ (kit.clock as unknown as { owed: number }).owed = 0; Object.assign(kit.view.pose, f.view.pose); kit.view.free = f.view.free; const { stage } = kit.parts; for (const [id, fig] of stage.figs) { kit.parts.scene.remove(fig.root); fig.dispose(); stage.figs.delete(id); } (kit.parts as unknown as { fx?: { reset(): void } }).fx?.reset();
    for (const d of open) a.onSim({ type: 'dialogClose', playerId: d.playerId, id: d.dialog.id }, s); kit.app.emit('profile', undefined); for (const d of talks(s.world, o.localId)) a.onSim({ type: 'dialog', playerId: d.playerId, dialog: d.dialog }, s);
  };
  const check = (w: World, f: LiveState | StateFile, missing: string[], replayed = 0): RestoreReport => ({ exact: !missing.length && simSum(takeSim(w)) === f.sum, missing, replayed });

  /** Die Welt eines Stands zur laufenden machen, mit Ladebild wie bei jedem Gebietswechsel */
  const enter = async (world: World, f: LiveState | StateFile) => {
    const a = app(), s = Object.assign(Object.create(LocalSession.prototype) as object, { role: 'solo', world, localId: f.app.localId, runId: newId(), alpha: 0, acc: 0, out: [] } satisfies SessionInner) as unknown as LocalSession;
    // Die Hüllen der vorigen Anmeldung fallen weg, `boot` legt sofort neue darum
    delete (world as Partial<World>).step; delete (world as Partial<World>).command; if (!kit.app.character) a.profile = structuredClone(f.app.profile); kit.app.prolog?.stop(); if (kit.session) kit.app.quitToTitle(); a.profile = structuredClone(f.app.profile);
    a.enterWorld({ place: world.state.spec.regionId, why: 'mate' }, () => s); const from = performance.now();
    while (kit.session !== s || a.screen !== 'game' || a.loader.busy) { if (performance.now() - from > 60_000) throw new Error('Die Szene des Testzustands wurde nicht fertig.'); await new Promise((ok) => setTimeout(ok, 20)); } a.arriving = 0; return s;
  };
  const restoreNow = (f: LiveState): RestoreReport | null => {
    const s = kit.session; if (!s || s.world !== f.world || app().loader.busy) return null; const open = talks(s.world, s.localId), missing = putSim(s.world, f.sim); dress(s, f, open); const r = check(s.world, f, missing); rec?.adopt(f.trace); return r;
  };
  let nr = 0;
  const part: StatesPart = {
    capture() {
      const s = need(), w = s.world, sim = takeSim(w), me = w.actor(s.localId), { spec } = w.state;
      return { meta: { region: spec.regionId, quest: spec.quest?.id ?? null, difficulty: spec.difficulty, hero: me?.name ?? '', classId: me?.defId ?? '', level: me?.level ?? 1, tick: w.state.tick, time: w.state.run.time, foes: w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead).length, hp: me ? me.hp / me.stats.maxHp : 0, at: Date.now() }, app: takeApp(s), view: { pose: { ...kit.view.pose }, free: kit.view.free }, sum: simSum(sim), sim, world: w, trace: sim.loose.length ? rec?.copy ?? null : null };
    },
    restoreNow,
    async restore(f, progress) {
      if ('world' in f) { const now = restoreNow(f); if (now) return now; }
      const turn = ++nr; let world: World, replayed = 0;
      if ('world' in f) world = f.world;
      else {
        const g = replay(putMap(f.map), f.sim, f.trace); let r = g.next(); while (!r.done) { progress?.(r.value); await new Promise((ok) => setTimeout(ok)); if (turn !== nr) throw new Error('Ein anderer Testzustand kam dazwischen.'); r = g.next(); } world = r.value.world; replayed = f.trace?.ticks ?? 0;
      }
      progress?.(1); const s = await enter(world, f), missing = putSim(world, f.sim); dress(s, f, []); const report = check(world, f, missing, replayed); rec = new Recorder(world); if (!missing.length) rec.adopt(f.trace); return report;
    },
    toFile({ world, sim, ...rest }) { return { format: 1, ...rest, map: takeMap(world), sim: { graph: sim.graph, nav: sim.nav } }; },
    sum: () => simSum(takeSim(need().world)), observe: (w) => mine(w)?.observe(), get patch() { return rec?.patch ?? null; },
    place(p) { const w = need().world; if (simSum(takeSim(w)) === simSum(p)) return; putSim(w, p); rec?.touched(); },
    plain(f) { const { mem, state, ...rest } = simPlain(f.sim) as Record<string, never>, { byId: _b, sight: _s, held: _h, bare: _r, ...own } = rest as Record<string, unknown>; return { ...(state as object), mem, ...own, held: undefined, character: f.app.profile.characters.find((c) => c.id === f.app.profile.activeCharacter), resources: f.app.profile.resources, hub: f.app.profile.hub, story: f.app.profile.story }; },
    picture: () => new Promise((ok) => {
      const done = (v: string) => { clearTimeout(late); off(); ok(v); }, late = setTimeout(() => done(''), 1500), off = kit.on('frame', () => {
        const from = kit.parts.gl.domElement, w = 320, h = Math.max(1, Math.round((w * from.height) / Math.max(1, from.width))), c = document.createElement('canvas'); c.width = w; c.height = Math.min(h, 240); const g = c.getContext('2d')!; g.drawImage(from, 0, (c.height - h) / 2, w, h); done(c.toDataURL('image/jpeg', 0.72));
      });
    }),
    touched: () => rec?.touched(), renamed() { forgetNames(); if (kit.world) forgetMap(kit.world.map); rec?.touched(); },
  };
  return part;
};
