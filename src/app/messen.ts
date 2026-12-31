/**
 * Messblatt für echte Geräte: Adresse mit `?messen` öffnen (`?messen=aus` beendet es wieder). Zeigt je Sekunde, wohin die Zeit geht, und kopiert mit einem Tipp den ganzen Bericht samt Verlauf je Minute.
 * Ohne den Parameter wird nichts davon geladen oder gemessen. Der Bericht enthält weder Namen noch Konto und verlässt das Gerät nur über die Zwischenablage.
 */
import type { AudioApi, GameSession, InputApi, Laps, RenderApi } from '../contracts/app';
import { lane } from '../render/core/context';
import { TRIAL } from '../render/trial';
import type { App } from './App';
import { compareWays, type Watch } from './wege';

/** Zeit eines Aufrufs einem Teil zuschlagen; Verschachteltes zählt nur innen */
export function timer(laps: Pick<Laps, 'add'>, clock = () => performance.now()) {
  let inner = 0; return <T extends object>(o: T, name: keyof T, part: string) => {
    const f = o[name] as unknown as ((...x: unknown[]) => unknown) | undefined; if (typeof f !== 'function') return;
    (o as Record<keyof T, unknown>)[name] = function (this: T, ...x: unknown[]) { const outer = inner, t = clock(); inner = 0; try { return f.apply(o, x); } finally { const d = clock() - t; laps.add(part, d - inner); inner = outer + d; } };
  };
}
const n1 = (v: number) => v.toFixed(1), PARTS = ['Simulation', 'Figuren', 'Umgebung', 'Effekte', 'Zeichnen', 'Oberfläche', 'Ton', 'Speichern'];
const CSS = `position:fixed;z-index:9999;left:calc(env(safe-area-inset-left,0px) + 4px);top:34%;max-width:46vw;pointer-events:none;font:11px/1.35 ui-monospace,Menlo,monospace;color:#efe6cf;background:rgba(11,10,16,.82);border:1px solid #5b4c7a;border-radius:6px;padding:4px 6px;white-space:pre;contain:content;touch-action:manipulation`, BTN = 'font:700 13px/1 system-ui,sans-serif;color:#160f24;background:#d9b45b;border:0;border-radius:5px;padding:9px 12px;margin:3px 6px 3px 0;pointer-events:auto;touch-action:manipulation';

/** Sekunden je Teil und Runde (die erste halbe zählt nicht: Umstellen der Bildziele); zwei Runden, damit Erwärmung nicht dem letzten Teil zugeschlagen wird */ const HOLD = 2.5, SETTLE = 0.5, ROUNDS = 2;
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? NaN;
/** Grafikprobe: jeden Teil einmal weglassen und die Grafikzeit gegen das volle Bild stellen. Dauert rund eine halbe Minute; am besten steht der Held dabei still */
export async function graphicsTrial(render: Pick<RenderApi, 'trial'>, tell: (text: string) => void, wait = (s: number) => new Promise<void>((ok) => { setTimeout(ok, s * 1000); })): Promise<string> {
  const got = TRIAL.map((): number[] => []); try { for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < TRIAL.length; i++) { tell(`Probe ${r * TRIAL.length + i + 1}/${ROUNDS * TRIAL.length}`); let on = false; render.trial!(TRIAL[i]![0], (ms) => { if (on) got[i]!.push(ms); }); await wait(SETTLE); on = true; await wait(HOLD - SETTLE); on = false; } } finally { render.trial!(null); }
  const full = middle(got[0]!); return ['Grafikprobe (ms je Bild, Median)', ...TRIAL.map(([, name], i) => { const m = middle(got[i]!); return `${name}\t${n1(m)}\t${i ? `spart ${n1(full - m)}` : ''}\t${got[i]!.length} Messungen`; })].join('\n');
}

export function mountMessen(app: App, render: RenderApi, audio: AudioApi, input: InputApi): (frame: (dt: number) => void) => (dt: number) => void {
  if (!render.probe || !render.report) return (f) => f;
  const sound = audio as AudioApi & { bytes?(): { total: number } }, heap = () => (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize; let shares = new Map<string, number>(), minute: Map<string, number>[] = [];
  const laps = render.probe(() => {
    const mean = (k: string) => minute.reduce((a, m) => a + (m.get(k) ?? 0), 0) / Math.max(1, minute.length), out = PARTS.map((k): [string, string] => [k, n1(mean(k))]); minute = []; const h = heap();
    return [...out, ['Akteure', String(app.session?.state.actors.length ?? 0)], ['Gebiet', app.session?.state.spec.regionId ?? '-'], ['DOM', String(document.getElementsByTagName('*').length)], ['Ton MB', ((sound.bytes?.().total ?? 0) / 1048576).toFixed(0)], ['JS MB', h ? (h / 1048576).toFixed(0) : '-']];
  });
  // Anzeigen und Zeichnen haben eigene Marken im Renderer; hier zählt, was außerhalb davon läuft
  const time = timer(laps), seen = new WeakSet<GameSession>(); time(app, 'emit', 'Oberfläche'); time(audio, 'update', 'Ton'); time(audio, 'handle', 'Ton'); time(input, 'sample', 'Oberfläche'); time(render, 'handle', 'Effekte'); time(app as unknown as { save(): void }, 'save', 'Speichern');

  const text = document.createElement('div'), copy = document.createElement('button'), test = document.createElement('button'), fold = document.createElement('button'), box = document.createElement('div'); box.style.cssText = CSS; copy.style.cssText = test.style.cssText = fold.style.cssText = BTN; copy.type = test.type = fold.type = 'button'; test.textContent = 'Grafikprobe'; let trials = ''; let watch: Watch | null = null; copy.textContent = 'Bericht kopieren'; fold.textContent = '–'; fold.setAttribute('aria-label', 'Messblatt ein- oder ausklappen');
  const small = () => { const s = text.hidden; text.hidden = copy.hidden = test.hidden = !s; fold.textContent = s ? '–' : 'Messen'; };
  /** Muss im Tipp selbst laufen, sonst verweigert Safari die Zwischenablage */
  const give = async () => {
    const report = render.report!() + (trials ? `\n\n${trials}` : ''); let ok = false; try { await navigator.clipboard.writeText(report); ok = true; } catch { /* unten von Hand */ }
    if (!ok) { const t = document.createElement('textarea'); t.value = report; t.readOnly = true; t.style.cssText = 'position:fixed;inset:12% 6% auto;height:60%;width:88%;z-index:10000;font:12px monospace;-webkit-user-select:text;user-select:text;pointer-events:auto'; document.body.append(t); t.focus(); t.setSelectionRange(0, report.length); ok = document.execCommand('copy'); if (ok) t.remove(); else t.onblur = () => t.remove(); }
    copy.textContent = ok ? 'Kopiert' : 'Text markieren und kopieren'; setTimeout(() => { copy.textContent = 'Bericht kopieren'; }, 2500);
  };
  copy.addEventListener('click', () => void give()); test.hidden = !render.trial; test.addEventListener('click', () => { test.disabled = true; const tell = (t: string) => { test.textContent = t; }; void (async () => { trials = await graphicsTrial(render, tell); const { failed, leanOn, takeWay } = await import('../render/lean/way'); /* Der Verlust ist gewollt: Sonst hielte das Spiel an und die Pause deckte das Bild zu. Kommt es nicht zurück, erfährt es die App */ const known = (lost: boolean) => app['imageLost'](lost), take = async (on: boolean) => { render.onLost?.(() => {}); const ok = await takeWay(on); render.onLost?.(known); if (!ok && lane.ctx?.isContextLost()) known(true); return ok; }; trials += `\n\n${await compareWays(render, { take, leanOn, failed }, (w) => { watch = w; }, tell)}`; })().catch((e: unknown) => { trials += `\nVergleich gescheitert: ${e instanceof Error ? e.message : String(e)}`; }).finally(() => { test.textContent = 'Probe fertig'; test.disabled = false; }); }); fold.addEventListener('click', small); for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) box.addEventListener(t, (e) => e.stopPropagation());
  box.append(copy, test, fold, text); document.body.append(box);
  let last = performance.now(), frames = 0, longest = 0, before = last;
  const show = (now: number) => {
    const p = render.perf, span = (now - last) / 1000, h = heap(); shares = laps.take(); minute.push(shares); const d = shares.get('Zeichnen'); if (watch && d !== undefined) watch.draw.push(d); if (!text.hidden) text.textContent = `${Math.round(frames / span)} Bilder/s  längstes ${Math.round(longest)} ms${p.held ? '  gebremst' : ''}\n${p.drawCalls} Aufrufe  ${Math.round(p.triangles / 1000)}k Dreiecke  ${p.pixelRatio.toFixed(2)} px  ${p.tier}\n${PARTS.filter((k) => (shares.get(k) ?? 0) >= 0.05).map((k) => `${k} ${n1(shares.get(k)!)}`).join('  ').replace(/((?:\S+ \S+ {2}){2}\S+ \S+) {2}/g, '$1\n')}\nSumme ${n1([...shares.values()].reduce((a, b) => a + b, 0))} ms${h ? `  JS ${Math.round(h / 1048576)} MB` : ''}`;
    last = now; frames = 0; longest = 0;
  };
  return (frame) => (dt) => {
    const s = app.session; if (s && !seen.has(s)) { seen.add(s); time(s, 'update', 'Simulation'); } const t = performance.now(); longest = Math.max(longest, t - before); if (watch) { watch.frames++; watch.longest = Math.max(watch.longest, t - before); } before = t; frames++; frame(dt); const end = performance.now(); laps.close(end - t); if (end - last >= 1000) show(end);
  };
}
