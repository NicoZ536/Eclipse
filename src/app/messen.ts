/**
 * Messblatt für echte Geräte: Adresse mit `?messen` öffnen (`?messen=aus` beendet es wieder). Beginnt eingeklappt; ausgeklappt zeigt es je Sekunde, wohin die Zeit geht, startet die Grafikprobe und kopiert den Bericht.
 * Ohne den Parameter wird nichts davon geladen oder gemessen. Der Bericht enthält weder Namen noch Konto und verlässt das Gerät nur über die Zwischenablage.
 */
import type { AudioApi, GameSession, InputApi, Laps, RenderApi } from '../contracts/app';
import { LATEST_NOTE } from '../data/patchnotes';
import { Beats } from '../render/beats';
import { Causes } from '../render/causes';
import { Trace } from '../render/trace';
import { TRIAL_SECONDS, graphicsTrial, trialRuns, type TrialStep } from '../render/trial';
import type { App } from './App';
import { launched } from './install';

/** Zeit eines Aufrufs einem Teil zuschlagen; Verschachteltes zählt nur innen */
export function timer(laps: Pick<Laps, 'add'>, clock = () => performance.now()) {
  let inner = 0; return <T extends object>(o: T, name: keyof T, part: string) => {
    const f = o[name] as unknown as ((...x: unknown[]) => unknown) | undefined; if (typeof f !== 'function') return;
    (o as Record<keyof T, unknown>)[name] = function (this: T, ...x: unknown[]) { const outer = inner, t = clock(); inner = 0; try { return f.apply(o, x); } finally { const d = clock() - t; laps.add(part, d - inner); inner = outer + d; } };
  };
}
const n1 = (v: number) => v.toFixed(1), PARTS = ['Simulation', 'Figuren', 'Umgebung', 'Effekte', 'Zeichnen', 'Oberfläche', 'Ton', 'Speichern'];
const sum = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);

// ---- Kopf des Berichts
const RATE = { auto: 'Auto', '60': '60', max: 'Höchstens' } as const;
/** Fassung wie in den Patchnotes, Tab oder Homebildschirm, Einstellung der Bildrate */
export function headOf(version: number, home: boolean, rate: keyof typeof RATE | undefined): string[] {
  return [`Fassung: ${version}`, `Geöffnet: ${home ? 'vom Homebildschirm' : 'im Browser-Tab'}`, `Einstellung Bildrate: ${RATE[rate ?? 'auto']}`];
}
const fromHome = () => { const n = navigator as Navigator & { standalone?: boolean }; return launched({ standalone: n.standalone, mode: (m) => matchMedia(`(display-mode: ${m})`).matches, coarse: matchMedia('(pointer: coarse)').matches, full: !!document.fullscreenElement }); };

// ---- Aussehen
const EDGE = 'border:1px solid #57493a;border-radius:6px;', FACE = 'color:var(--moon,#efe6cf);background:rgba(11,10,16,.88);';
const BOX = `position:fixed;z-index:9999;left:calc(env(safe-area-inset-left,0px) + 4px);top:34%;max-width:46vw;pointer-events:none;contain:content;touch-action:manipulation;`;
const LIVE = `${EDGE}${FACE}padding:4px 6px;margin-top:3px;white-space:pre;font:11px/1.35 ui-monospace,Menlo,monospace;`;
const BUTTON = `${EDGE}font:700 13px/1 var(--text,system-ui),sans-serif;color:var(--ink,#160f24);background:var(--gold,#ffd58a);padding:9px 12px;margin:0 6px 3px 0;pointer-events:auto;touch-action:manipulation;`;
const QUIET = `${BUTTON}color:var(--moon,#efe6cf);background:var(--slate,#262035);`;
/** Eingeklappt: so klein, dass nichts verdeckt wird, und doch mit dem Daumen zu treffen */ const SMALL = `${QUIET}font-size:11px;padding:8px 7px;margin:0;opacity:.75;`;
const CARD = `${EDGE}${FACE}position:fixed;z-index:10000;left:50%;transform:translateX(-50%);width:max-content;max-width:min(30rem,calc(100vw - 24px));box-sizing:border-box;font:15px/1.35 var(--text,system-ui),sans-serif;touch-action:manipulation;pointer-events:auto;`;
const ASK = `${CARD}top:50%;transform:translate(-50%,-50%);padding:12px 16px;max-height:calc(100dvh - 12px);overflow:auto;`, NOTE = `${CARD}top:calc(env(safe-area-inset-top,0px) + 6px);display:flex;align-items:center;gap:12px;padding:5px 6px 5px 12px;`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.style.cssText = css; e.textContent = text; return e; };
const button = (text: string, css: string, act: () => void) => { const b = el('button', css, text); b.type = 'button'; b.addEventListener('click', act); return b; };
/** Tippen auf das Messblatt steuert nicht die Figur */ const shield = (e: HTMLElement) => { for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) e.addEventListener(t, (ev) => ev.stopPropagation()); return e; };

/** Ansage, Hinweis und Schluss der Grafikprobe. Nie laufen zwei Proben zugleich. */
export class TrialView {
  private card: HTMLElement | null = null; private stop: AbortController | null = null; private later: ReturnType<typeof setTimeout> | undefined;
  constructor(private run: (tell: (step: TrialStep) => void, signal: AbortSignal) => Promise<void>, private host: HTMLElement = document.body) {}
  private show(card: HTMLElement | null) { clearTimeout(this.later); this.card?.remove(); this.card = card; if (card) this.host.append(shield(card)); }
  /** Erst sagen, was gleich geschieht */
  ask() {
    if (this.stop || trialRuns()) return; const card = el('div', ASK), row = el('div', 'margin-top:10px;display:flex;flex-wrap:wrap'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Grafikprobe');
    row.append(button('Starten', BUTTON, () => void this.start()), button('Abbrechen', QUIET, () => this.show(null)));
    card.append(el('strong', 'display:block;font-size:17px;margin-bottom:4px', 'Grafikprobe'), el('div', '', 'Teile des Bildes werden absichtlich ausgeblendet, das Bild ruckelt und wird kurz unscharf. Das ist kein Fehler.'),
      el('div', 'margin-top:6px', `Dauer: rund ${Math.round(TRIAL_SECONDS / 5) * 5} Sekunden, jederzeit abbrechbar. Danach ist alles wieder da. Das Spiel läuft weiter: Stellt euch vorher an einen ruhigen Ort und lasst die Figur stehen.`), row);
    this.show(card);
  }
  async start() {
    if (this.stop || trialRuns()) return; const stop = (this.stop = new AbortController()), card = el('div', NOTE), text = el('div', 'flex:1'), left = el('strong', 'font-size:17px;font-variant-numeric:tabular-nums;white-space:nowrap');
    card.setAttribute('role', 'status'); text.append(el('strong', 'display:block', 'Probe läuft, kein Fehler'), el('span', 'font-size:13px', 'Teile des Bildes fehlen mit Absicht.')); const halt = button('Abbrechen', `${QUIET}margin:0`, () => this.cancel('von Hand'));
    halt.addEventListener('pointerdown', () => this.cancel('von Hand')); /* schon beim Aufsetzen: Bei schweren Bildern würde aus dem Tipp sonst ein langer Druck ohne Klick */ card.append(text, left, halt); this.show(card);
    let shown = -1, fault = ''; try { await this.run((s) => { const sec = Math.ceil(s.left); if (sec !== shown) left.textContent = `noch ${(shown = sec)} s`; }, stop.signal); } catch (e) { fault = e instanceof Error ? e.message : String(e); }
    this.stop = null; const why = stop.signal.aborted ? `Probe abgebrochen (${String(stop.signal.reason)}).` : fault ? `Probe gescheitert: ${fault}` : 'Probe fertig, das Ergebnis steht im Bericht.';
    const end = el('div', NOTE), said = el('div', 'padding:3px 6px 3px 0'); end.setAttribute('role', 'status'); said.append(el('strong', 'display:block', 'Alles wieder da'), el('span', 'font-size:13px', why)); end.append(said); this.show(end); this.later = setTimeout(() => { if (this.card === end) this.show(null); }, 5000);
  }
  /** Bricht eine laufende Probe ab */ cancel(why: string) { this.stop?.abort(why); }
  get busy() { return !!this.stop; }
}

/** Kopiert im Tipp selbst, sonst verweigert Safari die Zwischenablage. Geht es nicht, steht der Text zum Markieren da */
async function copyText(report: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(report); return true; } catch { /* unten von Hand */ }
  const t = document.createElement('textarea'); t.value = report; t.readOnly = true; t.style.cssText = 'position:fixed;inset:12% 6% auto;height:60%;width:88%;z-index:10001;font:12px monospace;-webkit-user-select:text;user-select:text;pointer-events:auto';
  document.body.append(t); t.focus(); t.setSelectionRange(0, report.length); const ok = document.execCommand('copy'); if (ok) t.remove(); else t.onblur = () => t.remove(); return ok;
}

export function mountMessen(app: App, render: RenderApi, audio: AudioApi, input: InputApi): (frame: (dt: number) => void) => (dt: number) => void {
  if (!render.probe || !render.report) return (f) => f;
  const log = new Trace(), causes = (log.causes = new Causes()), beats = new Beats(), sound = audio as AudioApi & { bytes?(): { total: number } };
  const heap = () => (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize, region = () => app.session?.state.spec.regionId;
  let shares = new Map<string, number>(), minute: Map<string, number>[] = [], trials = '', windowed = false;

  // ---- Was der Bericht zusätzlich nennt
  log.extra = () => {
    const mean = (k: string) => minute.reduce((a, m) => a + (m.get(k) ?? 0), 0) / Math.max(1, minute.length), out = PARTS.map((k): [string, string] => [k, n1(mean(k))]), h = heap(); minute = [];
    return [...out, ['Akteure', String(app.session?.state.actors.length ?? 0)], ['Gebiet', region() ?? '-'], ['DOM', String(document.getElementsByTagName('*').length)], ['Ton MB', ((sound.bytes?.().total ?? 0) / 1048576).toFixed(0)], ['JS MB', h ? (h / 1048576).toFixed(0) : '-']];
  };
  log.where = (place) => (app.screen === 'game' ? `${place}, ${region() ?? 'ohne Karte'}` : place); log.tail = () => [...beats.text(), ...(trials ? ['', trials] : [])];
  const laps = render.probe(log.extra, log), loading = () => app.screen === 'loading' || app['loader'].busy;

  // ---- Zeit nach Teilen. Anzeigen und Zeichnen haben eigene Marken im Renderer; hier zählt, was außerhalb davon läuft
  const time = timer(laps), seen = new WeakSet<GameSession>(); time(app, 'emit', 'Oberfläche'); time(audio, 'update', 'Ton'); time(audio, 'handle', 'Ton'); time(input, 'sample', 'Oberfläche'); time(render, 'handle', 'Effekte'); time(app as unknown as { save(): void }, 'save', 'Speichern');

  // ---- Weckrufe, Fenster, Hintergrund, Kontextverlust
  const calm = render.calm?.bind(render), pace = render.pace?.bind(render); if (calm) render.calm = (on) => { windowed = on; calm(on); };
  /** Frei gespielt wird nur in der Welt: kein Laden, kein Fenster, keine Probe */ const free = () => app.screen === 'game' && !windowed && !app.paused && !app.curtain?.up && !document.hidden && !trialRuns();
  if (pace) render.pace = (now) => { causes.wake(); causes.set('Laden', loading()); const dt = pace(now); beats.wake(now, dt > 0, free()); return dt; };
  document.addEventListener('visibilitychange', () => { causes.set('Seite im Hintergrund', document.hidden); if (document.hidden) view.cancel('Seite im Hintergrund'); });
  const canvas = document.getElementById('game'); canvas?.addEventListener('webglcontextlost', () => { causes.set('Kontextverlust', true); log.note('Kontextverlust'); view.cancel('Grafik verloren'); }); canvas?.addEventListener('webglcontextrestored', () => causes.set('Kontextverlust', false));

  // ---- Blatt
  const box = shield(el('div', BOX)), live = el('div', LIVE), tools = el('div', ''), view = new TrialView(async (tell, signal) => { const at = app.session, watch = setInterval(() => { if (app.session !== at || loading()) view.cancel('Ortswechsel'); }, 100); try { trials = await graphicsTrial(render, tell, signal); } finally { clearInterval(watch); } });
  const plain = render.report.bind(render), report = (render.report = () => plain().replace('\n', `\n${headOf(LATEST_NOTE, fromHome(), app.profile.settings.frameRate).join('\n')}\n`)); // auch für den Knopf in den Einstellungen
  const copy = button('Bericht kopieren', BUTTON, () => void copyText(report()).then((ok) => { copy.textContent = ok ? 'Kopiert' : 'Text markieren und kopieren'; setTimeout(() => { copy.textContent = 'Bericht kopieren'; }, 2500); }));
  const test = button('Grafikprobe', QUIET, () => { fold(true); view.ask(); }), folder = button('Messen', SMALL, () => fold(!tools.hidden));
  const fold = (away: boolean) => { tools.hidden = live.hidden = away; folder.textContent = away ? 'Messen' : '–'; folder.style.cssText = away ? SMALL : QUIET; }; folder.setAttribute('aria-label', 'Messblatt ein- oder ausklappen'); test.hidden = !render.trial;
  tools.append(copy, test); box.append(folder, tools, live); document.body.append(box); fold(true);

  // ---- Je Sekunde
  let last = performance.now(), before = last, frames = 0, longest = 0, wasTrial = false;
  const show = (now: number) => {
    const span = (now - last) / 1000, p = render.perf, h = heap(), rate = Math.round(frames / span), worst = Math.round(longest); shares = laps.take(); last = now; frames = longest = 0;
    const mixed = wasTrial; if (!(wasTrial = trialRuns()) && !mixed) minute.push(shares); // Sekunden der Probe zählen in keine Minute
    if (live.hidden) return; const parts = PARTS.filter((k) => (shares.get(k) ?? 0) >= 0.05).map((k) => `${k} ${n1(shares.get(k)!)}`), lines: string[] = []; while (parts.length) lines.push(parts.splice(0, 3).join('  '));
    live.textContent = [`${rate} Bilder/s  längstes ${worst} ms${p.held ? '  gebremst' : ''}`, `${p.drawCalls} Aufrufe  ${Math.round(p.triangles / 1000)}k Dreiecke  ${p.pixelRatio.toFixed(2)} px  ${p.tier}`, ...lines, `Summe ${n1(sum(shares))} ms${h ? `  JS ${Math.round(h / 1048576)} MB` : ''}`].join('\n');
  };
  return (frame) => (dt) => {
    const s = app.session; if (s && !seen.has(s)) { seen.add(s); time(s, 'update', 'Simulation'); }
    const t = performance.now(); longest = Math.max(longest, t - before); before = t; frames++; frame(dt); const end = performance.now(); laps.close(end - t); if (end - last >= 1000) show(end);
  };
}
