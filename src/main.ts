import { probeRibbon } from './pack/release/apart';
import './sim/content';
import './pack/content/rules';
import { App } from './app/App';
import { createRenderer } from './render/Renderer';
import { leanByAddress } from './render/core/context';
import { createInput } from './input/Input';
import { watchViewport } from './input/viewport';
import { createAudio } from './audio/Audio';
import { createSaveStore } from './meta/save';
import { browserBackends, forgetPlace } from './meta/saving/backends';
import { Account } from './app/account';
import { readMove } from './app/move';
import { wanted } from './app/messwunsch';
import { createApi } from './net/api';
import { mountUI } from './ui/UI';
import { createFilm } from './app/film';
import { previewFilm } from './app/filmPreview';
import { previewMidboss } from './app/midbossPreview';
import { chaptersByAddress } from './app/kapitel';
import { theDeck } from './film/deck';
import { filmsByAddress } from './film/live';
import { Updater, browserEnv, pageBuild } from './app/update';
import { startFault } from './app/startFault';
import { updateSign } from './ui/updateSign';
import { startView } from './pack/content/view';
import { pageMark } from './pack/release/mark';

async function boot() {
  filmsByAddress(); chaptersByAddress(); // vor dem Laden des Spielstands
  watchViewport();
  const canvas = document.getElementById('game') as HTMLCanvasElement, root = document.getElementById('ui')!;
  // Stand von der bisherigen Seite: aus der Adresse nehmen, bevor irgendetwas sie weitergibt
  let moved: string | null = null, movedFault = ''; if (location.hash) { try { moved = await readMove(location.hash); } catch (e) { movedFault = e instanceof Error ? e.message : String(e); } if (location.hash.startsWith('#umzug=')) history.replaceState(null, '', location.pathname + location.search); }
  // Veröffentlichter Inhalt gilt vor dem Spielstand: Der wird mit den Regeln geprüft, die gleich gelten. Ohne Vermerk in der Startseite geschieht hier nichts.
  pageBuild(); const mark = pageMark(), release = mark ? await (await import('./pack/release/load')).startRelease(mark) : null;
  let app!: App, local: Storage | null = null; try { local = localStorage; } catch { /* gesperrt */ }
  const account = new Account({ api: createApi(), stores: (owner) => createSaveStore(browserBackends(owner), { onConflict: () => app?.conflict() }), forget: forgetPlace, local }), store = account.store, profile = await account.start(moved);
  await leanByAddress(); const render = createRenderer(canvas), input = createInput(canvas, root), audio = createAudio(() => render.yaw);
  render.onStir?.((note) => audio.stir?.(note));
  const film = createFilm({ render, audio, root, settings: () => app?.profile.settings ?? null, rests: () => root.classList.contains('turning'), crew: () => app?.social.films ?? null });
  app = new App(profile, store, render, input, audio, account, undefined, film); render.seats = () => app.seats; render.aiming = () => input.aiming;
  account.attach({ get profile() { return app.profile; }, useProfile: (p, quiet) => app.useProfile(p, quiet), get idle() { return app.idle; }, flush: () => app.flush(), leave: () => { if (app.session) app.quitToTitle(); }, changed: () => app.emit('account', undefined), toast: (text, tone) => app.emit('toast', { text, tone }) });
  mountUI(root, app, input, render, audio); const view = release ?? startView; if (view) await view({ app, render, audio, film, ui: root }).catch((e: unknown) => console.error('Eingespielter Inhalt', e));
  if (mark?.probe) probeRibbon(document.body);
  addEventListener('resize', () => render.resize()); addEventListener('orientationchange', () => setTimeout(() => render.resize(), 200));
  // Auf iOS gelten touchend und click als Geste, pointerdown nicht. capture: auch wenn die Oberfläche das Ereignis stoppt.
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => audio.unlock(), { passive: true, capture: true });
  let frame = (dt: number) => app.frame(dt); if (wanted()) frame = (await import('./app/messen')).mountMessen(app, render, audio, input)(frame);
  let last = performance.now();
  const loop = (now: number) => { requestAnimationFrame(loop); const dt = render.pace ? render.pace(now) : Math.min(0.1, (now - last) / 1000); last = now; if (dt <= 0) return; const t = performance.now(); frame(dt); render.load?.(performance.now() - t); };
  const updater = new Updater({ inMenu: () => app.inMenu, flush: () => app.flush(), sign: updateSign(root, app, () => audio.ui('close')) }, browserEnv());
  let old = false; app.social.on('change', () => { if (old !== (old = !!app.social.outdated) && old) updater.look(); });
  document.getElementById('boot')?.remove(); app.go('title'); previewFilm(film, render, root); previewMidboss(app); requestAnimationFrame(loop);
  // Mit der Anmeldung geht von selbst die Leitung zu den anderen auf; ein Platz in einer laufenden Mission kommt über sie zurück.
  void account.connect();
  setInterval(() => { if (!document.hidden) { void updater.tick(); void account.wake(); } }, 1000);
  // Die App sichert beim Verdecken zuerst aufs Gerät (ihr Empfänger ist früher angemeldet), danach geht der Stand hinüber
  document.addEventListener('visibilitychange', () => { if (document.hidden) return account.leaving(); updater.wake(); void account.wake(true); }); addEventListener('pagehide', () => account.leaving());
  if (movedFault) app.emit('toast', { text: movedFault, tone: 'bad' });
  if (store.report.message) app.emit('toast', { text: store.report.message, tone: store.report.source === 'main' ? 'info' : 'bad' });
  if (import.meta.env.DEV || location.search.includes('debug')) Object.assign(window, { __app: app, __deck: () => theDeck.now });
}
// Text und „Erneut versuchen“ kommen aus index.html: Dort werden auch Fehler gezeigt, bevor diese Datei überhaupt da ist.
boot().catch((e) => { console.error(e); (window as { bootFailed?(text: string): void }).bootFailed?.(startFault(e)); });
