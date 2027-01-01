import './sandbox';
import { memory as installed } from '../../app/install';
import '../../sim/content';
import * as THREE from 'three';
import { App } from '../../app/App';
import type { Loader, LoadSteps } from '../../app/loading';
import { browserWorker, charts } from '../../app/charts';
import { larder } from '../../app/props';
import { memory as installHint } from '../../app/install';
import { LocalSession } from '../../app/LocalSession';
import { createFilm } from '../../app/film';
import { createAudio } from '../../audio/Audio';
import type { DifficultyId, RegionId } from '../../contracts/ids';
import type { MapSpec, QuestSpec, SimEvent } from '../../contracts/sim';
import '../../data/npcs';
import { npcById } from '../../data/npcs/book';
import { emptyInput, type World } from '../../sim/World';
import { createInput } from '../../input/Input';
import { watchViewport } from '../../input/viewport';
import { newProfile } from '../../meta/profile';
import { createSaveStore } from '../../meta/save';
import { browserBackends } from '../../meta/saving/backends';
import { Renderer } from '../../render/Renderer';
import * as registry from '../../sim/registry';
import { mountUI } from '../../ui/UI';
import { Pack } from '../../pack/pack';
import { stock } from '../../pack/sim/story/stock';
import type { Applier, ViewHost } from '../../pack/section';
import { patiently } from '../core/patience';
import { createCatalog, type Catalog } from './catalog';
import { Clock } from './clock';
import { Gate } from './gate';
import type { GamePart, Kit, KitEvents, RenderParts } from './kit';
import { View } from './view';

/** Anwendung der Projektabschnitte: derselbe Code wie im Inhaltspaket des Spiels */
const APPLIERS = { ...import.meta.glob<{ default: Applier<never, never> }>('../../pack/sim/*.ts', { eager: true }), ...import.meta.glob<{ default: Applier<never, never> }>('../../pack/view/*.ts', { eager: true }) };
/** Spielteile aller Module; jedes liegt in seinem eigenen Ordner */
const PARTS = import.meta.glob<{ default: GamePart }>('../modules/*/game.ts', { eager: true });
/** Eigene Ablage neben der des Gasts und der Konten */ const OWNER = 'editor-sandkasten';

async function boot(): Promise<Kit> {
  // „Als App einrichten“ gilt dem Spiel, nicht dem Editor, und verdeckte hier nur das Bild
  installHint.told = true; larder.shut = true;
  // Die Spieloberfläche holt sich den Fokus, sobald ein Bild erscheint. Im Rahmen nähme sie ihn dem Editor weg, mitten im Tippen: Sie bekommt ihn nur, wenn der Rahmen ihn schon hat.
  const focus = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (o) { if (document.hasFocus()) focus.call(this, o); };
  // Das Projekt enthält den eingespielten Inhalt schon (Modul settings): Karten kommen hier ohne ihn, sonst gälte er doppelt.
  charts.spawn = () => browserWorker(() => { const w = new Worker(new URL('./maps.worker.ts', import.meta.url), { type: 'module' }); w.postMessage({ regions: stock.regions, quests: stock.quests }); return w; });
  const gate = new Gate(window, () => document.documentElement.classList.contains('editing')); watchViewport();
  const canvas = document.getElementById('game') as HTMLCanvasElement, root = document.getElementById('ui')!;
  const store = createSaveStore(browserBackends(OWNER)), profile = await store.load().catch(() => newProfile());
  // Im Sandkasten ist ein Neuladen kein abgebrochener Lauf: Die Abrechnung „Expedition unterbrochen“ hielte sonst die nächste Szene an
  delete profile.openRun;
  const render = new Renderer(canvas), input = createInput(canvas, root), audio = createAudio(() => render.yaw); render.onStir((n) => audio.stir?.(n));
  const clock = new Clock(), inner = render as unknown as RenderParts, view = new View(inner.rig, inner.gl), ears = new Map<keyof KitEvents, Set<(e: never) => void>>();
  let steps = 0, failures = 0, lastFailure = ''; let app!: App, seed: number | null = null, door: MapSpec['door'] | null = null, quest: QuestSpec | null | undefined, seen: World | null = null, drawing = true;

  let /** Fassung, für die die Auswahl gilt: Eigene Gebiete, Aufträge und Kapitel stehen gleich mit zur Wahl */ listed = -1, catalog: Catalog | null = null, pack!: Pack<ViewHost>;
  const kit: Kit = {
    THREE, registry, render, parts: inner, input, audio, film: createFilm({ render, audio, root, settings: () => app?.profile.settings ?? null, rests: () => false, crew: () => null }), window, ui: root, clock, view, gate,
    get app() { return app; }, get session() { return app.session instanceof LocalSession ? app.session : null; }, get world() { return kit.session?.world ?? null; },
    part: <T>(id: string) => { const p = parts.get(id); if (p === undefined) throw new Error(`Das Modul „${id}“ hat keinen Spielteil.`); return p as T; },
    on(type, fn) { let l = ears.get(type); if (!l) ears.set(type, (l = new Set())); l.add(fn as never); return () => { l.delete(fn as never); }; },
    emit(type, e) { const l = ears.get(type); if (l) for (const fn of [...l]) { try { (fn as (e: unknown) => void)(e); } catch (x) { console.error(`Editor, Ereignis ${type}`, x); } } },
    get pack() { return pack; }, mapEdits: new Map(), inputFilter: null, asleep: false,
    folk: (id) => npcById(id)?.name,
    get catalog() { if (!catalog || listed !== stock.stamp) { catalog = createCatalog(); listed = stock.stamp; } return catalog; },
    where() { const w = kit.world; if (!w || app.screen === 'title') return { place: 'title' }; const s = w.state.spec; return s.regionId === 'hub' ? { place: 'hub' } : { place: 'run', region: s.regionId, difficulty: s.difficulty, seed: s.seed, ...(s.door ? { door: s.door } : {}), ...(s.quest ? { quest: s.quest.id } : {}) }; },
    async start(s) {
      const begin = (region: RegionId, d: DifficultyId) => (app as unknown as { begin(r: RegionId, d: DifficultyId): void }).begin(region, d); if (s.place === 'title') { app.quitToTitle(); return; }
      const q = s.place === 'run' && s.quest ? kit.catalog.quests.find((x) => x.id === s.quest) : null; if (s.place === 'run' && s.quest && !q) throw new Error(`Den Auftrag „${s.quest}“ gibt es nicht.`); if (q && s.place === 'run' && q.region !== s.region) throw new Error(`„${q.name}“ spielt in einem anderen Gebiet.`);
      if (!app.character) kit.hero('Prüfer', 'guardian'); app.prolog?.stop(); if (app.session) app.quitToTitle();
      // Direkt aufbrechen: Im Sandkasten zählt kein Fortschritt, jedes Gebiet und jeder Auftrag ist offen.
      seed = s.place === 'run' ? s.seed ?? null : null; door = s.place === 'run' ? s.door ?? null : null; quest = s.place === 'run' ? q?.spec ?? null : undefined; try { if (s.place === 'hub') { app.prolog?.passed(); begin('hub', 'wanderer'); } else begin(s.region, s.difficulty ?? 'wanderer'); await settled(); } finally { seed = null; door = null; quest = undefined; }
    },
    restart: () => kit.start(kit.where()), built: (done, why) => built(done, why),
    useProfile: (p) => { app.quitToTitle(); app.useProfile(structuredClone(p)); },
    hero: (name, cls, level = 1) => { app.createCharacter(name, cls); const c = app.character; if (c && level > 1) c.level = level; },
  };
  /** Wartet, bis `done` zutrifft, solange der Aufbau vorankommt: Der erste Aufbau übersetzt alle Shader und dauert ohne Grafikkarte leicht über eine Minute. */
  const built = (done: () => boolean, why: string) => { const begun = failures; return patiently({ done, why, sign: () => `${steps}/${app.screen}`, failed: () => (failures > begun ? new Error(`Die Szene ließ sich nicht aufbauen: ${lastFailure}`) : null) }); };
  /** Wartet, bis die Welt steht und das Ladebild fort ist. */
  const settled = () => built(() => app.screen === 'game' && !!kit.world, 'Der Aufbau der Szene steht seit einer Minute still.');

  LocalSession.prepare = (map, spec) => { kit.pack.map(map, spec); for (const [id, edit] of kit.mapEdits) { try { edit(map, spec); } catch (e) { fault(e, `Kartenänderung „${id}“: `); } } return map; };
  const fault = (e: unknown, before = '') => { const x = e instanceof Error ? e : new Error(String(e)); console.error(x); kit.emit('fault', { message: before + x.message, stack: x.stack, at: Date.now() }); };
  /* „ResizeObserver loop“ ist ein Hinweis des Browsers beim Ändern der Fenstergröße, kein Fehler */ addEventListener('error', (e) => /^ResizeObserver loop/.test(e.message) || kit.emit('fault', { message: e.message, stack: e.error?.stack, at: Date.now() })); addEventListener('unhandledrejection', (e) => kit.emit('fault', { message: String(e.reason?.message ?? e.reason), stack: e.reason?.stack, at: Date.now() }));

  // Die App bekommt dieselben Teilsysteme wie im Spiel; dazwischen liegen nur die Lauscher des Editors.
  const picture = new Proxy(render, { get: (r, k) => { if (k === 'frame') return (s: never, dt: number) => { if (drawing) r.frame(s, dt); }; if (k === 'handle') return (e: SimEvent, s: never) => { r.handle(e, s); kit.emit('sim', e); }; const v = Reflect.get(r, k, r); return typeof v === 'function' ? v.bind(r) : v; }, set: (r, k, v) => Reflect.set(r, k, v, r) });
  const hands = new Proxy(input, { get: (i, k) => { if (k === 'sample') return (...a: Parameters<typeof input.sample>) => { const p = gate.editing() ? emptyInput() : i.sample(...a); return kit.inputFilter ? kit.inputFilter(p) : p; }; const v = Reflect.get(i, k, i); return typeof v === 'function' ? v.bind(i) : v; }, set: (i, k, v) => Reflect.set(i, k, v, i) });
  app = new App(profile, store, picture, hands, audio, undefined, undefined, kit.film); render.seats = () => app.seats; render.aiming = () => input.aiming;
  // Wer den Editor mitten in einem Lauf neu lädt, hat keine Expedition abgebrochen: Die Meldung darüber hielte jede Szene an und verdeckte sie.
  app.dismissRecovered();
  // Ein gewünschter Zufallsstand gilt für die nächste Karte: So lässt sich jede Lage genau wiederholen.
  const spec = app as unknown as { specOf(r: string, d: string, s?: number, ...rest: unknown[]): MapSpec }, specOf = spec.specOf.bind(app); spec.specOf = (r, d, s, ...rest) => { if (quest !== undefined && r !== 'hub') rest[0] = quest; const m = specOf(r, d, s, ...rest); return seed !== null && r !== 'hub' ? { ...m, seed, ...(door ? { door } : {}) } : m; };
  // Jeder fertige Bauschritt des Ladens zählt als Fortschritt; daran, nicht an der Uhr, hängt das Warten auf eine Szene.
  const { loader } = app as unknown as { loader: Loader }, run = loader.run.bind(loader), counted = function* (l: LoadSteps): LoadSteps { try { for (const s of l) { if (s !== 'wait') steps++; yield s; } } finally { steps++; } };
  loader.run = (v, make, fail, quiet) => run(v, () => counted(make()), (e) => { failures++; lastFailure = e instanceof Error ? e.message : String(e); fail(e); }, quiet);
  mountUI(root, app, input, picture, audio); addEventListener('resize', () => render.resize());
  for (const t of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(t, () => audio.unlock(), { passive: true, capture: true });

  const watch = (w: World | null) => {
    if (w === seen) return; seen = w;
    if (w) { const step = w.step.bind(w), command = w.command.bind(w); w.step = (dt) => { const ran = !clock.paused; kit.emit('before', w); step(dt); kit.emit('after', w); /* Hält jemand in diesem Schritt an, rechnet das laufende Bild keinen weiteren. */ if (ran && clock.paused && kit.session) (kit.session as unknown as { acc: number }).acc = 0; }; w.command = (id, c) => { if (id === kit.session?.localId) kit.emit('command', c); command(id, c); }; }
    kit.pack.enter(w); kit.emit('world', w);
  };
  app.on('session', () => watch(kit.world));
  pack = new Pack<ViewHost>(kit, Object.values(APPLIERS).map((m) => m.default as unknown as Applier<object, ViewHost>), (e, id) => fault(e, `Abschnitt „${id}“: `));
  const parts = new Map<string, unknown>(); for (const [path, m] of Object.entries(PARTS)) { const id = /modules\/([^/]+)\//.exec(path)![1]!; try { parts.set(id, m.default(kit)); } catch (e) { fault(e, `Spielteil „${id}“: `); } }

  installed.told = true; /* Die Einladung, das Spiel als App einzurichten, stünde im Editor nur im Weg */ document.getElementById('boot')?.remove(); app.go('title');
  /* Hinter einem anderen Reiter sieht das Bild niemand: Dort genügen vier Bilder je Sekunde, damit Aufbau und Vorschau weiterlaufen. Die Welt rechnet unverändert. */
  const stage = frameElement?.parentElement, IDLE = 250; let drawnAt = 0; const due = (now: number) => { if (stage?.classList.contains('away') && now - drawnAt < IDLE) return false; drawnAt = now; return true; };
  const loop = (now: number) => {
    requestAnimationFrame(loop); const dt = render.pace(now); if (dt <= 0) return; const t = performance.now();
    // Unter einem eigenen Spiel ruht Eclipse: Es rechnet und zeichnet nichts. Der Takt läuft weiter, weil Vorschaubilder daran hängen.
    if (kit.asleep) { kit.emit('frame', { dt, ms: 0 }); return; }
    // Hinter einem Ladebild und in Menüs läuft die Zeit normal: Angehalten wird nur die Welt.
    const live = app.screen === 'game' || app.screen === 'film', going = live && !clock.paused, plan = live ? clock.plan(dt) : [dt], show = due(now);
    try { plan.forEach((d, i) => { drawing = show && i === plan.length - 1; app.frame(going && clock.paused ? 0 : d); }); drawing = true; if (show) view.drawOverlay(); } catch (e) { drawing = true; fault(e); }
    const ms = performance.now() - t; render.load(ms); kit.emit('frame', { dt, ms });
  };
  requestAnimationFrame(loop); return kit;
}

/** Treffpunkt mit dem Editor im äußeren Fenster */
declare global { interface Window { eclipseKit?: Promise<Kit> } }
window.eclipseKit = boot();
window.eclipseKit.catch((e) => { console.error(e); const s = document.querySelector('#boot span'); if (s) s.textContent = `Das Spiel startet nicht: ${e instanceof Error ? e.message : e}`; });
