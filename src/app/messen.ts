/**
 * Messblatt für echte Geräte: Adresse mit `?messen` öffnen (`?messen=aus` beendet es wieder). Beginnt eingeklappt; ausgeklappt zeigt es je Sekunde, wohin die Zeit geht, startet Grafik- und Laufprobe und kopiert den Bericht.
 * Ohne den Parameter wird nichts davon geladen oder gemessen. Der Bericht enthält weder Namen noch Konto und verlässt das Gerät nur über die Zwischenablage.
 */
import type { AudioApi, GameSession, InputApi, Laps, RenderApi } from '../contracts/app';
import { LATEST_NOTE } from '../data/patchnotes';
import { Beats } from '../render/beats';
import { Causes } from '../render/causes';
import { Motion } from '../render/motion';
import { Trace } from '../render/trace';
import { TRIAL_SECONDS, graphicsTrial, trialRuns } from '../render/trial';
import { walkSeconds } from '../render/walk';
import type { App } from './App';
import { MapTap } from './holds';
import { launched } from './install';
import { WalkTrial, findPath, refusal } from './walker';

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
const LIVE = `${EDGE}${FACE}padding:4px 6px;margin-top:3px;white-space:pre;font:12px/1.35 ui-monospace,Menlo,monospace;`;
const BUTTON = `${EDGE}min-height:44px;min-width:44px;font:700 13px/1 var(--text,system-ui),sans-serif;color:var(--ink,#160f24);background:var(--gold,#ffd58a);padding:9px 12px;margin:0 6px 3px 0;pointer-events:auto;touch-action:manipulation;`;
const QUIET = `${BUTTON}color:var(--moon,#efe6cf);background:var(--slate,#262035);`;
/** Eingeklappt: so klein, dass nichts verdeckt wird, und doch mit dem Daumen zu treffen */ const SMALL = `${QUIET}font-size:12px;padding:8px 6px;margin:0;opacity:.75;`;
const CARD = `${EDGE}${FACE}position:fixed;z-index:10000;left:50%;transform:translateX(-50%);width:max-content;max-width:min(30rem,calc(100vw - 24px));box-sizing:border-box;font:15px/1.35 var(--text,system-ui),sans-serif;touch-action:manipulation;pointer-events:auto;`;
const ASK = `${CARD}top:50%;transform:translate(-50%,-50%);padding:12px 16px;max-height:calc(100dvh - 12px);overflow:auto;`, NOTE = `${CARD}top:calc(env(safe-area-inset-top,0px) + 6px);display:flex;align-items:center;gap:12px;padding:5px 6px 5px 12px;`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.style.cssText = css; e.textContent = text; return e; };
const button = (text: string, css: string, act: () => void) => { const b = el('button', css, text); b.type = 'button'; b.addEventListener('click', act); return b; };
/** Tippen auf das Messblatt steuert nicht die Figur */ const shield = (e: HTMLElement) => { for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) e.addEventListener(t, (ev) => ev.stopPropagation()); return e; };

/** Was eine Probe über sich sagt. `no` = warum sie gerade nicht geht */
export interface TrialWords { title: string; warn: string; how: string; seconds: () => number; running: string; no?: () => string }
/** Meldet laufend die Restzeit in Sekunden und wozu aufgefordert wird. Ergebnis: ein Satz für den Schluss */
export type TrialRun = (tell: (left: number, say?: string) => void, signal: AbortSignal) => Promise<string>;
/** Ansage, Hinweis und Schluss einer Probe. Nie laufen zwei Proben zugleich. */
export class TrialView {
  private static busy = false; private card: HTMLElement | null = null; private stop: AbortController | null = null; private later: ReturnType<typeof setTimeout> | undefined;
  constructor(private words: TrialWords, private run: TrialRun, /** Bericht kopieren; true = liegt in der Zwischenablage */ private copy: () => Promise<boolean>, private host: HTMLElement = document.body) {}
  /** Eine Karte liegt nie über der anderen */ private static shown: TrialView | null = null;
  private show(card: HTMLElement | null) { if (card && TrialView.shown !== this) TrialView.shown?.show(null); TrialView.shown = card ? this : null; clearTimeout(this.later); this.card?.remove(); this.card = card; if (card) this.host.append(shield(card)); }
  private dialog(text: HTMLElement[], buttons: HTMLElement[]) {
    const card = el('div', ASK), row = el('div', 'margin-top:10px;display:flex;flex-wrap:wrap;gap:6px 0'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', this.words.title); row.append(...buttons); card.append(el('strong', 'display:block;font-size:17px;margin-bottom:4px', this.words.title), ...text, row); this.show(card);
  }
  /** Erst sagen, was gleich geschieht */
  ask() {
    if (TrialView.busy || trialRuns()) return; const no = this.words.no?.(); if (no) return this.dialog([el('div', '', no)], [button('Verstanden', QUIET, () => this.show(null))]);
    this.dialog([el('div', '', this.words.warn), el('div', 'margin-top:6px', `Dauer: rund ${Math.round(this.words.seconds() / 5) * 5} Sekunden, jederzeit abbrechbar. ${this.words.how}`)], [button('Starten', BUTTON, () => void this.start()), button('Abbrechen', QUIET, () => this.show(null))]);
  }
  async start() {
    if (TrialView.busy || trialRuns()) return; const no = this.words.no?.(); if (no) return this.ask(); TrialView.busy = true; const stop = (this.stop = new AbortController()), card = el('div', NOTE), text = el('div', 'flex:1'), left = el('strong', 'font-size:17px;font-variant-numeric:tabular-nums;white-space:nowrap'), hint = el('span', 'font-size:13px', this.words.running);
    card.setAttribute('role', 'status'); text.append(el('strong', 'display:block', 'Probe läuft, kein Fehler'), hint); const halt = button('Abbrechen', `${QUIET}margin:0`, () => this.cancel('von Hand'));
    halt.addEventListener('pointerdown', () => this.cancel('von Hand')); /* schon beim Aufsetzen: Bei schweren Bildern würde aus dem Tipp sonst ein langer Druck ohne Klick */ card.append(text, left, halt); this.show(card);
    let shown = -1, said = '', fault = '', result = ''; const tell = (rest: number, say = '') => { const sec = Math.ceil(rest); if (sec !== shown) left.textContent = `noch ${(shown = sec)} s`; if (say !== said) { said = say; hint.textContent = say || this.words.running; hint.style.cssText = say ? 'font-size:16px;font-weight:700' : 'font-size:13px'; } };
    try { result = await this.run(tell, stop.signal); } catch (e) { fault = e instanceof Error ? e.message : String(e); } finally { TrialView.busy = false; }
    this.stop = null; if (stop.signal.aborted || fault) { const why = stop.signal.aborted ? `Probe abgebrochen (${String(stop.signal.reason)}).` : `Probe gescheitert: ${fault}`, end = el('div', NOTE), note = el('div', 'padding:3px 6px 3px 0'); end.setAttribute('role', 'status'); note.append(el('strong', 'display:block', 'Alles wieder da'), el('span', 'font-size:13px', why)); end.append(note); this.show(end); this.later = setTimeout(() => { if (this.card === end) this.show(null); }, 5000); return; }
    const copy = button('Bericht kopieren', BUTTON, () => void this.copy().then((ok) => { copy.textContent = ok ? 'Kopiert' : 'Text markieren und kopieren'; }));
    this.dialog([el('div', '', 'Alles wieder da. Probe fertig.'), ...(result ? [el('div', 'margin-top:6px', result)] : []), el('div', 'margin-top:6px;font-size:13px', 'Kopiert den Bericht und fügt ihn in eure Nachricht ein. Er enthält weder Namen noch Konto.')], [copy, button('Schließen', QUIET, () => this.show(null))]);
  }
  /** Bricht eine laufende Probe ab */ cancel(why: string) { this.stop?.abort(why); }
  /** Ein fertiges Ergebnis oder eine Ansage wegräumen */ dismiss() { if (!this.stop) this.show(null); }
}

/** Kopiert im Tipp selbst, sonst verweigert Safari die Zwischenablage. Geht es nicht, steht der Text zum Markieren da */
async function copyText(report: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(report); return true; } catch { /* unten von Hand */ }
  const t = document.createElement('textarea'); t.value = report; t.readOnly = true; t.style.cssText = 'position:fixed;inset:12% 6% auto;height:60%;width:88%;z-index:10001;font:12px monospace;-webkit-user-select:text;user-select:text;pointer-events:auto';
  document.body.append(t); t.focus(); t.setSelectionRange(0, report.length); const ok = document.execCommand('copy'); if (ok) t.remove(); else t.onblur = () => t.remove(); return ok;
}

export function mountMessen(app: App, render: RenderApi, audio: AudioApi, input: InputApi): (frame: (dt: number) => void) => (dt: number) => void {
  if (!render.probe || !render.report) return (f) => f;
  const log = new Trace(), causes = (log.causes = new Causes()), beats = new Beats(), motion = new Motion(causes), map = new MapTap(() => { motion.painted(); }), sound = audio as AudioApi & { bytes?(): { total: number } };
  const heap = () => (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize, region = () => app.session?.state.spec.regionId;
  let shares = new Map<string, number>(), minute: Map<string, number>[] = [], trials = '', walked = '', windowed = false, walk: WalkTrial | null = null, card: unknown = null, woke = NaN, fighting = false;

  // ---- Was der Bericht zusätzlich nennt
  log.extra = () => {
    const mean = (k: string) => minute.reduce((a, m) => a + (m.get(k) ?? 0), 0) / Math.max(1, minute.length), out = PARTS.map((k): [string, string] => [k, n1(mean(k))]), h = heap(); minute = [];
    return [...out, ['Akteure', String(app.session?.state.actors.length ?? 0)], ['Gebiet', region() ?? '-'], ['DOM', String(document.getElementsByTagName('*').length)], ['Ton MB', ((sound.bytes?.().total ?? 0) / 1048576).toFixed(0)], ['JS MB', h ? (h / 1048576).toFixed(0) : '-']];
  };
  log.where = (place) => (app.screen === 'game' ? `${place}, ${region() ?? 'ohne Karte'}` : place); log.ground = (place) => (place === 'Welt' && motion.mode && motion.mode !== 'Kampf' ? motion.mode : place); log.tail = () => [...beats.text(), ...(trials ? ['', trials] : [])];
  const attach = log.attach.bind(log), noted = log.frame.bind(log), timed = log.measured.bind(log);
  log.attach = (gl) => { card = gl; attach(gl); };
  log.frame = (ms, cpu, goal = 0, why = '', place = '', scale = 1) => { if (place !== 'Probe') fighting = place === 'Kampf'; motion.frame({ ms, cpu, goal, why, scale }); walk?.frame(ms, cpu, goal, why, scale); return noted(ms, cpu, goal, why, place); };
  log.measured = (ms) => { motion.gpu(ms); walk?.course.gpu(ms); timed(ms); }; log.laps.each = (parts) => { motion.parts(parts); };
  const laps = render.probe(log.extra, log), loading = () => app.screen === 'loading' || app['loader'].busy;

  // ---- Zeit nach Teilen. Anzeigen und Zeichnen haben eigene Marken im Renderer; hier zählt, was außerhalb davon läuft
  const time = timer(laps), seen = new WeakSet<GameSession>(); time(app, 'emit', 'Oberfläche'); time(audio, 'update', 'Ton'); time(audio, 'handle', 'Ton'); time(input, 'sample', 'Oberfläche'); time(render, 'handle', 'Effekte'); time(app as unknown as { save(): void }, 'save', 'Speichern');

  // ---- Weckrufe, Fenster, Hintergrund, Kontextverlust
  const calm = render.calm?.bind(render), pace = render.pace?.bind(render); if (calm) render.calm = (on) => { windowed = on; calm(on); };
  /** Frei gespielt wird nur in der Welt: kein Laden, kein Fenster, keine Probe */ const free = () => app.screen === 'game' && !windowed && !app.paused && !app.curtain?.up && !document.hidden && !trialRuns() && !walk;
  if (pace) render.pace = (now) => { causes.wake(); causes.set('Laden', loading()); const dt = pace(now); beats.wake(now, dt > 0, free()); motion.wake(now); walk?.course.wake(now - woke); woke = now; return dt; };
  document.addEventListener('visibilitychange', () => { causes.set('Seite im Hintergrund', document.hidden); if (document.hidden) cancel('Seite im Hintergrund'); });
  const canvas = document.getElementById('game'); canvas?.addEventListener('webglcontextlost', () => { causes.set('Kontextverlust', true); log.note('Kontextverlust'); cancel('Grafik verloren'); }); canvas?.addEventListener('webglcontextrestored', () => causes.set('Kontextverlust', false));

  for (const t of ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointermove', 'pointerup'] as const) addEventListener(t, (e) => { const pointer = t.startsWith('pointer'); if (pointer && (e as PointerEvent).pointerType === 'mouse') return; motion.touch(pointer); if (!pointer) walk?.course.touched(); }, { passive: true, capture: true });

  // ---- Blatt
  const grab = () => copyText(report()), fingers = matchMedia('(pointer: coarse)').matches, cancel = (why: string) => { view.cancel(why); tour.cancel(why); };
  const box = shield(el('div', BOX)), live = el('div', LIVE), tools = el('div', ''), view = new TrialView({ title: 'Grafikprobe', warn: 'Teile des Bildes werden absichtlich ausgeblendet, das Bild ruckelt und wird kurz unscharf. Das ist kein Fehler.', how: 'Danach ist alles wieder da. Das Spiel läuft weiter: Stellt euch vorher an einen ruhigen Ort und lasst die Figur stehen.', seconds: () => TRIAL_SECONDS, running: 'Teile des Bildes fehlen mit Absicht.' }, async (tell, signal) => { const at = app.session, watch = setInterval(() => { if (app.session !== at || loading()) view.cancel('Ortswechsel'); }, 100); try { trials = await graphicsTrial(render, (s) => tell(s.left), signal); return 'Das Ergebnis steht im Bericht.'; } finally { clearInterval(watch); } }, grab);
  const tour = new TrialView({ title: 'Laufprobe', warn: 'Die Figur läuft von allein ein kurzes Stück hin und her. Teile der Anzeige und des Bildes ruhen dabei mit Absicht oder fehlen, das Bild wird zeitweise unscharf. Das ist kein Fehler.', how: `Beute, Fortschritt und Ausrüstung bleiben unberührt, danach ist alles wie vorher.${fingers ? ' Lasst den Bildschirm in Ruhe, bis ihr gegen Ende aufgefordert werdet, den Daumen auf den Joystick zu legen.' : ' Lasst so lange die Finger von der Steuerung.'}`, seconds: () => walkSeconds(fingers), running: 'Die Figur läuft von allein, Teile ruhen mit Absicht.', no: () => refusal(app) || (!render.bench || !card ? 'Dieses Bild kennt keine Laufprobe.' : '') },
    (tell, signal) => new Promise((ok) => {
      const s = app.session!, me = s.state.actors.find((a) => a.id === s.localId)!, run = new WalkTrial({ app, render, input, causes, map, gl: () => card as never }, findPath(s, me)!, fingers, (stopped) => { walk = null; walked = run.text(stopped); if (stopped && !signal.aborted) tour.cancel(stopped); ok(walked.split('\n').slice(1, 3).join(' ')); }, tell);
      walk = run; signal.addEventListener('abort', () => run.end(String(signal.reason)));
    }), grab);
  // Das Wichtigste gleich unter den Kopf: erst die Laufprobe, dann Stehen, Laufen und Kampf
  const plain = render.report.bind(render), report = (render.report = () => plain().replace('\n', `\n${headOf(LATEST_NOTE, fromHome(), app.profile.settings.frameRate).join('\n')}\n`).replace('\n\n', () => `\n\n${[...(walked ? [walked, ''] : []), ...motion.text()].join('\n')}\n\n`)); // auch für den Knopf in den Einstellungen
  const copy = button('Bericht kopieren', BUTTON, () => void grab().then((ok) => { copy.textContent = ok ? 'Kopiert' : 'Text markieren und kopieren'; setTimeout(() => { copy.textContent = 'Bericht kopieren'; }, 2500); }));
  const test = button('Grafikprobe', QUIET, () => { fold(true); view.ask(); }), stroll = button('Laufprobe', QUIET, () => { fold(true); tour.ask(); }), folder = button('Messen', SMALL, () => fold(!tools.hidden));
  const fold = (away: boolean) => { if (!away) { view.dismiss(); tour.dismiss(); } tools.hidden = live.hidden = away; folder.textContent = away ? 'Messen' : '–'; folder.style.cssText = away ? SMALL : QUIET; }; folder.setAttribute('aria-label', 'Messblatt ein- oder ausklappen'); test.hidden = !render.trial;
  stroll.hidden = !render.bench; tools.append(copy, stroll, test); const bar = el('div', 'display:flex;align-items:flex-start;gap:6px'); bar.append(folder, tools); box.append(bar, live); document.body.append(box); fold(true);

  // Ein Zeitgeber alle 0,7 s, gleich nach einem Bild: Dann hält ihn die eigene Rechenzeit nicht auf
  let asked = 0; const askTimer = (now: number) => { if (now - asked < 700) return; asked = now; setTimeout(() => motion.timer(performance.now() - now), 0); };

  // ---- Je Sekunde
  let last = performance.now(), before = last, frames = 0, longest = 0, wasTrial = false;
  const show = (now: number) => {
    const span = (now - last) / 1000, p = render.perf, h = heap(), rate = Math.round(frames / span), worst = Math.round(longest); shares = laps.take(); last = now; frames = longest = 0;
    const mixed = wasTrial; if (!(wasTrial = trialRuns() || !!walk) && !mixed) minute.push(shares); // Sekunden der Probe zählen in keine Minute
    if (live.hidden) return; const parts = PARTS.filter((k) => (shares.get(k) ?? 0) >= 0.05).map((k) => `${k} ${n1(shares.get(k)!)}`), lines: string[] = []; while (parts.length) lines.push(parts.splice(0, 3).join('  '));
    live.textContent = [`${rate} Bilder/s  längstes ${worst} ms${p.held ? '  gebremst' : ''}`, `${p.drawCalls} Aufrufe  ${Math.round(p.triangles / 1000)}k Dreiecke  ${p.pixelRatio.toFixed(2)} px  ${p.tier}`, ...lines, `Summe ${n1(sum(shares))} ms${h ? `  JS ${Math.round(h / 1048576)} MB` : ''}`].join('\n');
  };
  return (frame) => (dt) => {
    const s = app.session; if (s && !seen.has(s)) { seen.add(s); time(s, 'update', 'Simulation'); } if (walk && windowed) tour.cancel('Fenster offen'); walk?.before(); map.look(); motion.place(performance.now(), free(), fighting, s?.state.actors.find((a) => a.id === s.localId));
    const t = performance.now(); longest = Math.max(longest, t - before); before = t; frames++; frame(dt); map.frame(); const end = performance.now(); laps.close(end - t); askTimer(end); if (end - last >= 1000) show(end);
  };
}
