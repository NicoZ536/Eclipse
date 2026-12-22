import './sim/content';
import { App } from './app/App';
import { createRenderer } from './render/Renderer';
import { createInput } from './input/Input';
import { createAudio } from './audio/Audio';
import { createSaveStore } from './meta/save';
import { mountUI } from './ui/UI';
import { Updater, browserEnv, takeResume } from './app/update';

async function boot() {
  const canvas = document.getElementById('game') as HTMLCanvasElement, root = document.getElementById('ui')!;
  let app: App | null = null; const store = createSaveStore(undefined, { onConflict: () => app?.conflict() }), profile = await store.load();
  const render = createRenderer(canvas), input = createInput(canvas, root), audio = createAudio(() => render.yaw);
  app = new App(profile, store, render, input, audio);
  mountUI(root, app, input, render, audio);
  addEventListener('resize', () => render.resize()); addEventListener('orientationchange', () => setTimeout(() => render.resize(), 200));
  // Auf iOS gelten touchend und click als Geste, pointerdown nicht. capture: auch wenn die Oberfläche das Ereignis stoppt.
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => audio.unlock(), { passive: true, capture: true });
  let last = performance.now();
  const loop = (now: number) => { requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; app.frame(dt); };
  const env = browserEnv(), updater = new Updater({ calm: () => app.calm(), flush: () => app.flush(), notice: (text) => app.emit('toast', { text, tone: 'info' }) }, env);
  document.getElementById('boot')?.remove(); app.go('title'); if (takeResume(env.store) && app.character && !app.invite) app.enterHub(); requestAnimationFrame(loop);
  setInterval(() => { if (!document.hidden) void updater.tick(); }, 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) updater.wake(); });
  if (store.report.message) app.emit('toast', { text: store.report.message, tone: store.report.source === 'main' ? 'info' : 'bad' });
  if (import.meta.env.DEV || location.search.includes('debug')) (window as any).__app = app;
}
// Text und „Erneut versuchen“ kommen aus index.html: Dort werden auch Fehler gezeigt, bevor diese Datei überhaupt da ist.
boot().catch((e) => { console.error(e); (window as { bootFailed?(text: string): void }).bootFailed?.('Das Spiel konnte nicht gestartet werden: ' + (e instanceof Error ? e.message : e)); });
