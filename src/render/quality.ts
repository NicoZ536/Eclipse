import { rough } from './meter';

export type Tier = 'low' | 'medium' | 'high';
export interface QualitySettings { tier: Tier; /** Faktor auf devicePixelRatio */ renderScale: number; shadows: boolean; shadowMap: number; /** 0..1 */ particles: number; /** 0..1 Umgebungsdetails */ detail: number; viewDistance: number; postfx: boolean; /** Leuchthof um Magie und Feuer */ bloom: boolean; maxLights: number; /** Umrisse: 'depth' = Kantenpass der Nachbearbeitung für alles, 'hull' = Figuren zeichnen selbst eine Hülle (outlineMaterial) */ outline: 'depth' | 'hull' }
const PRESETS: Record<Tier, QualitySettings> = {
  low: { tier: 'low', renderScale: 0.6, shadows: false, shadowMap: 512, particles: 0.35, detail: 0.35, viewDistance: 45, postfx: true, bloom: false, maxLights: 2, outline: 'depth' },
  medium: { tier: 'medium', renderScale: 0.8, shadows: true, shadowMap: 1024, particles: 0.7, detail: 0.55, viewDistance: 60, postfx: true, bloom: true, maxLights: 4, outline: 'depth' },
  high: { tier: 'high', renderScale: 1, shadows: true, shadowMap: 2048, particles: 1, detail: 1, viewDistance: 80, postfx: true, bloom: true, maxLights: 8, outline: 'depth' },
};
/** Handy mit dichtem Bildschirm. `sharp`: iPhones, die schneller sind, als ihre Meldung „Apple GPU“ verrät. `strong`: ab A16 zusätzlich dichterer Bewuchs und volle Teilchenzahl. Hoch zeichnet immer schärfer als Mittel. */
export type Phone = 'none' | 'sharp' | 'strong';
const ORDER: Tier[] = ['low', 'medium', 'high'];
const PHONE: Record<Phone, Partial<Record<Tier, Partial<QualitySettings>>>> = { none: {}, sharp: { medium: { renderScale: 1 }, high: { renderScale: 1.125 } }, strong: { medium: { renderScale: 1.125, detail: 0.75, particles: 1 }, high: { renderScale: 1.25 } } };
export const qualityFor = (t: Tier, phone: Phone = 'none'): QualitySettings => ({ ...PRESETS[t], ...PHONE[phone][t] });

const MAX_PIXELS: Record<Tier, number> = { low: 1.3e6, medium: 2.4e6, high: 4.2e6 };
/**
 * Pixel je CSS-Punkt. Untergrenze: Auf Handys nie unter ~1,1 (sonst zerfallen Kontur und Schraffur), in großen Fenstern mindestens rund 600 000 Pixel;
 * Obergrenze: native Dichte (höchstens das 2-Fache von `renderScale`) und ein Pixelbudget je Stufe. `min` = kleinster Reglerwert dazu: nie unter drei Viertel, darunter wird das Bild sichtbar weich.
 */
export function pixelScale(w: number, h: number, dpr: number, q: QualitySettings, scale: number): { ratio: number; base: number; min: number } {
  const area = Math.max(1, w * h), floor = Math.min(dpr, 1.1, Math.sqrt(6e5 / area)), base = Math.max(floor, Math.min(dpr, Math.min(dpr, 2) * q.renderScale, Math.sqrt(MAX_PIXELS[q.tier] / area)));
  return { ratio: Math.max(floor, base * scale), base, min: Math.min(1, Math.max(0.75, floor / base)) };
}

export interface DeviceInfo { gpu: string; touch: boolean; cores: number; /** GB, 0 = unbekannt */ memory: number; /** physische Pixel */ pixels: number; /** kurze Bildschirmseite in Punkten, 0 = unbekannt */ short?: number; dpr?: number }
/** Startstufe aus Gerätemerkmalen. Vorsichtig: die Messung stuft später hoch oder herunter. */
export function guessTier(d: DeviceInfo): Tier {
  const g = d.gpu.toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) return 'low';
  if (/mali-(4|t|g3|g5[0-2])|adreno \(tm\) [2-5]\d\d|powervr|videocore/.test(g) || (d.memory && d.memory <= 2) || d.cores <= 2) return 'low';
  if (/nvidia|geforce|radeon (rx|pro)|apple m\d/.test(g) && !d.touch) return 'high';
  return 'medium';
}
/** Safari nennt kein Modell. Die Bildschirmbreite verrät es weitgehend: 393, 402, 420, 430 und 440 Punkte bei dreifacher Dichte gibt es erst seit dem A16 (iPhone 14 Pro). Mit „Anzeigezoom“ zählt das Gerät als `sharp`. */
export function guessPhone(d: DeviceInfo): Phone {
  if (!d.touch || !/apple/i.test(d.gpu) || !d.short || d.short >= 500) return 'none';
  return (d.dpr ?? 0) >= 3 && [393, 402, 420, 430, 440].includes(d.short) ? 'strong' : 'sharp';
}
/** Handys steigen nicht auf Hoch: Der Gewinn ist auf der kleinen Fläche kaum zu sehen, der Umbau kostet eine Ladepause und viel Speicher. Von Hand bleibt Hoch wählbar. */
export const topTier = (d: DeviceInfo): Tier => (d.touch && !!d.short && d.short < 500 ? 'medium' : 'high');
const TIER_KEY = 'rd-bildstufe', TIER_DAYS = 14;
/** Musste die Messung eine Stufe tiefer gehen, beginnt das Spiel die nächsten zwei Wochen gleich dort, statt die Anfangsphase zu wiederholen. Danach oder bei einem Aufstieg gilt wieder die Schätzung. */
export function rememberTier(t: Tier) { try { localStorage.setItem(TIER_KEY, JSON.stringify({ t, at: Date.now() })); } catch { /* ohne Speicher wird jedes Mal neu gemessen */ } }
export function recallTier(guess: Tier): Tier {
  try { const r = JSON.parse(localStorage.getItem(TIER_KEY) ?? 'null') as { t?: Tier; at?: number } | null; if (r?.t && ORDER.includes(r.t) && Date.now() - (r.at ?? 0) < TIER_DAYS * 864e5 && ORDER.indexOf(r.t) < ORDER.indexOf(guess)) return r.t; } catch { /* unlesbar */ }
  return guess;
}
export function deviceInfo(gl: WebGL2RenderingContext | WebGLRenderingContext): DeviceInfo {
  const e = gl.getExtension('WEBGL_debug_renderer_info'), n = navigator as Navigator & { deviceMemory?: number }, r = Math.min(devicePixelRatio, 2);
  return { gpu: String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''), touch: n.maxTouchPoints > 1, cores: n.hardwareConcurrency || 4, memory: n.deviceMemory ?? 0, pixels: innerWidth * innerHeight * r * r, short: Math.min(screen.width, screen.height), dpr: devicePixelRatio };
}

const VSYNC = 1000 / 60, HALF = 1000 / 30;
/** Sekunden je Messfenster, im Versuch kürzer; so viele schlechte bzw. gute Sekunden in Folge braucht ein Schritt */ const WINDOW = 1, PROBE = 0.6, BAD = 4, GOOD = 3, /** im Kampf: Jede Änderung legt die Bildziele neu an */ GOOD_BUSY = 12;
/** ab hier stört die Bildzeit, darunter gilt sie als frei; unter 27 Bildern je Sekunde ist es Not */ const SLOW = 1.2, FREE = 1.08, DIRE = VSYNC * 2.2;
/** Eine Senkung gilt nur, wenn die Bilder danach um wenigstens so viel schneller kommen */ const HELPS = 0.96;
/** Erste Wartezeiten in Sekunden, sie verdoppeln sich bei Wiederholung: vergeblicher Versuch, gescheiterter Schritt nach oben, bald wieder nötige Senkung */ const AGAIN = 60, CLIMB = 30, CLIMB_MAX = 120, KEEP = 90;
/** Sekunden knapp unter dem Ziel, bis ein Versuch beginnt; im Kampf so schnell wie bei klarer Überlast */ const NEAR = 10, NEAR_BUSY = 4;
/** Sekunden: so lange bleibt ein eben noch gebremstes Gerät geschont; höchstens so oft beginnt nach einem Kampf ein Versuch vorzeitig; so lange muss der 30er-Takt außerhalb des Kampfs anhalten, um als Bremse zu gelten */ const WARM = 60, EASE = 20, REST = 5;
/** So viele Grafikzeiten (eine je Sekunde) belegen, dass Luft ist, wenn auch der nächste Schritt unter diesem Anteil des Takts bliebe */ const PROOFS = 5, ROOM = 0.95;
/** … so viele, dass die Grafikeinheit gar nicht der Engpass ist (unter diesem Anteil) oder dass sie es ist (über dem ganzen Takt). Dann gilt das volle Mittel der Sekunde, und ab diesem Vielfachen des Ziels ist es zu langsam */ const SIGNS = 3, IDLE = 0.9, SHORT = 1.1; /** So viele Messungen bleiben so viele Sekunden in Erinnerung; grobe brauchen mehr, um etwas zu belegen */ const KEPT = 10, FRESH = 10; /** Ist die Grafikeinheit als Ursache ausgeschlossen, genügt alle so viele Sekunden eine Messung */ const AGREED = 2; /** Sekunden: War eine Senkung schon so bald widerlegt, war sie ein Irrtum */ const BRIEF = 25;
const stepped = (v: number) => Math.round(v * 1000) / 1000;
/** Beim Bildtakt von 60 Hz sieht jede Last zwischen 17 und 33 ms genauso aus wie der gedrosselte Takt des Stromsparmodus */
const halfRate = (avg: number) => avg > 28.5 && avg < 35.8;
/**
 * Regelt Auflösung und (nur bei „Automatisch“) Stufe. Volle Schärfe ist der Normalfall; gesenkt wird nur, was nachweislich hilft.
 * - Beurteilt werden ganze Sekunden ohne ihre langsamsten Bilder. Erst vier schlechte in Folge zählen: Ruckler, Fenster, Übersetzen, Laden und Speichern bleiben ohne Folgen.
 * - Die Bildabstände sagen, dass es stockt, nicht warum. Darum zählt die gemessene Grafikzeit mit (`drawn`): Liegt sie klar unter dem Takt, waren es Aussetzer (Warten, Laden, Speicher), und weniger Pixel
 *   helfen nicht. Dann beginnt kein Versuch, und eine noch stehende Senkung geht in einem Schritt zurück. Liegt sie darüber, zählen auch Sekunden, die nur ohne ihre langsamsten Bilder gut aussehen.
 *   Ohne Messung oder mit zu groben (warmes Gerät, siehe meter.ts) entscheidet wie sonst der Versuch.
 * - Bestimmt die eigene Rechenzeit den Takt, helfen weniger Pixel nicht. Safari hält das Skript aber auch an, wenn die Grafikeinheit nicht nachkommt, und das sieht genauso aus.
 *   Darum entscheidet auch hier der Versuch; eine tiefere Stufe folgt daraus nie.
 * - Ein Versuch im Kampf sagt nichts über die Ruhe danach: Endet der Kampf und das Bild ist noch zu langsam, wird bald neu versucht, gleich wie lange die Wartezeit noch liefe.
 * - Jede Senkung ist ein Versuch von höchstens drei kleinen Schritten in unter drei Sekunden. Wird das Bild nicht flüssig, kommt die volle Schärfe zurück und der nächste Versuch wartet immer länger.
 * - Bleiben es danach gleichmäßig 30 Bilder (Stromsparmodus oder zu hohe Last), gilt dieser Takt als Ziel, bis Bilder schneller kommen oder ein späterer Versuch hilft. Eine tiefere Stufe folgt daraus nicht.
 *   Handys zeichnen so lange und eine Minute darüber hinaus höchstens mit `cool`: Ein warmes Gerät hebt seine Bremse nur auf, wenn es weniger zu tun hat.
 * - Zurück geht es nach drei guten Sekunden. Scheitert der Schritt nach oben oder wird die Senkung bald wieder nötig, bleibt sie länger stehen: kein Pendeln, auch nicht im Wechsel von Kampf und Ruhe.
 * - Ein Stufenwechsel baut die ganze Welt neu und hält das Bild an, darum geschieht er beim Kartenwechsel (`onLevel`), außerhalb des Kampfs auch in echter Not (unter 27 Bilder je Sekunde trotz kleinster Auflösung), im Kampf (`busy`) nie.
 * - Kampf und Ruhe haben getrennte Gedächtnisse. Nach dem Kampf gilt wieder, was davor galt, und seine Dauer zählt nicht auf die Wartezeiten der Ruhe. War er zu schwer, beginnt die Senkung im nächsten Kampf
 *   derselben Karte nach einer schlechten Sekunde statt nach vieren und gleich mit dem Faktor, der zuletzt reichte. Die Ruhe dazwischen bleibt scharf. Gerechnet über zwanzig Minuten: tests/render.heat.test.ts.
 * - Gerechnet wird in gezeichneten Bildern: Auf Anzeigen mit 120 Hz teilt vorher pacing.ts den Takt. 60 Bilder sind das Ziel, für mehr wird nichts gesenkt.
 */
export class Governor {
  scale = 1; /** höchster Faktor in der Welt, solange das Gerät gebremst wird; 1 = aus */ cool = 1; /** kleinster sinnvoller Auflösungsfaktor (setzt der Renderer aus der Bildgröße) */ min = 0.6; tier: Tier; /** Die letzte Stufenwahl ist belegt (weniger Pixel halfen, oder es war lange Luft) und darf gemerkt werden */ sure = false; /** Kampf läuft: keine tiefere Stufe (sie baut die Welt neu) und mehr Schärfe erst nach längerer Ruhe */ busy = false;
  private ms: number[] = []; private cpu: number[] = []; private span = 0; private hold = 2; private target = VSYNC; private time = 0;
  private bad = 0; private good = 0; private calm = 0; private own = 0; /** Sekunden knapp unter dem Ziel */ private near = 0; private ceiling: Tier; private wish: Tier | null = null; private wishSure = false;
  /** laufender Versuch: Bildzeit, Faktor und Ziel davor, die Messfenster an der Untergrenze, `own` = nach der Messung bremst die eigene Rechenzeit */ private trial: { ms: number; scale: number; goal: number; end: number; own: boolean; /** bis zu diesem Vielfachen des Ziels gilt er als gelungen */ fine: number; /** Gemessen wird am vollen Mittel */ whole: boolean } | null = null; private lowerAt = 0; private lowerWait = AGAIN;
  /** letzter Schritt nach oben, solange er sich noch bewähren muss */ private raised: { scale: number; t: number } | null = null; private raisedAt = -Infinity; private raiseAt = 0; private raiseWait = CLIMB; /** bis dahin bleibt eine wiederholt nötige Senkung stehen */ private keepAt = 0; private keepWait = KEEP; /** so oft fiel das Bild durch mehr Pixel unter 30: echte Grafiklast */ private proof = 0;
  /** Ruhe vor dem laufenden Kampf: Was sie an Schärfe hielt und worauf sie noch wartet. Danach gilt es wieder. */ private rested = { scale: 1, keepAt: 0, raiseAt: 0, raiseWait: CLIMB, since: 0 }; /** … bis zu diesem Faktor steigt sie nach dem Kampf ohne Wartezeit; 0 = nichts nachzuholen */ private regain = 0; /** Faktor, mit dem der letzte zu schwere Kampf dieser Karte flüssig lief; 1 = keiner */ private fightScale = 1;
  private fought = false; /** letzter Versuch gleich nach einem Kampf */ private easedAt = -Infinity; /** so lange gilt `cool` nach einer Bremse weiter */ private warmUntil = 0; /** Sekunden im 30er-Takt außerhalb des Kampfs. Hielt nur der Kampf das Bild auf, war es keine Bremse, und danach wird nichts geschont. */ private slowRest = 0;
  /** letzte Grafikzeiten beim jetzigen Faktor */ private gpu: { ms: number; least: number; at: number }[] = []; /** Die letzte Sekunde lief nicht rund */ private uneasy = false; /** Beginn des letzten Versuchs */ private cutAt = -Infinity; /** ihr volles Mittel; der Bildabstand, den ein Fünftel der Bilder unterbot */ private whole = 0; private quick = 0;
  private place = ''; private places = new Map<string, number>();
  constructor(public auto: boolean, tier: Tier, private cap: Tier = 'high') { this.tier = tier; this.ceiling = cap; }
  /** ms = Abstand der Bilder, cpu = eigene Rechenzeit des letzten Bildes. Ergebnis: ob sich Auflösung oder Stufe geändert hat */
  frame(ms: number, cpu = 0): 'none' | 'scale' | 'tier' {
    if (ms > 250) { this.rest(1); return 'none'; } // Tab im Hintergrund, Ladepause
    const s = ms / 1000; this.time += s; if (this.hold > 0) { this.hold -= s; return 'none'; }
    this.ms.push(ms); this.cpu.push(cpu); if ((this.span += s) < (this.trial ? PROBE : WINDOW) - 1e-6) return 'none';
    const m = this.ms.sort((a, b) => a - b), c = this.cpu.sort((a, b) => a - b), k = Math.max(1, Math.floor(m.length * 0.85)); let sum = 0; for (let i = 0; i < k; i++) sum += m[i]!;
    const secs = this.span, mid = c[c.length >> 1]!; this.whole = (secs * 1000) / m.length; this.quick = m[Math.floor(m.length * 0.2)]!; this.drop(); return this.trial ? this.probe(this.trial.whole ? this.whole : sum / k) : this.judge(sum / k, mid, secs);
  }
  /** Gemessene Grafikzeit eines Bildes in ms. Sie enthält auch alles Warten davor, ist also nie kleiner als die Arbeit selbst */
  drawn(ms: number, /** So lange war sie sicher nicht fertig */ least = ms) { this.forget(); this.gpu.push({ ms, least, at: this.time }); if (this.gpu.length > KEPT) this.gpu.shift(); }
  private forget() { while (this.gpu.length && this.time - this.gpu[0]!.at > FRESH) this.gpu.shift(); }
  /** Lohnt es, die Grafikzeit zu messen? */ get asks() { return this.scale < 1 || (this.uneasy && !(this.idling && this.time - this.gpu.at(-1)!.at < AGREED)); }
  /**
   * Übliche Grafikzeit, höchstens so hoch. Grobe Werte streuen nur nach oben, je nachdem, wann die Nachfrage kam: Von ihnen gilt der zweitkleinste.
   */
  private get usual() { const l = this.gpu.slice(-PROOFS).filter((g) => !rough(g.ms, g.least)).map((g) => g.ms), few = l.length < SIGNS, all = (few ? this.gpu.map((g) => g.ms) : l).sort((a, b) => a - b); return few ? (all.length >= PROOFS ? all[1]! : Infinity) : all[all.length >> 1]!; }
  /** Die Grafikeinheit ist nachweislich nicht der Engpass */ private get idling() { return this.gpu.length >= SIGNS && this.usual < VSYNC * IDLE; }
  /** … nachweislich der Engpass: fast immer über dem Takt. Bei Aussetzern ist sie es nur manchmal */ private get loaded() { const l = this.gpu.slice(-PROOFS).map((g) => (rough(g.ms, g.least) ? g.least : g.ms)).sort((a, b) => a - b); return l.length >= SIGNS && l[l.length >> 2]! > this.target; }
  /** Es wird gemessen, aber noch zu wenig für ein Urteil: Ein Versuch wartet so lange, höchstens wenige Sekunden */ private get unclear() { const n = this.gpu.length; return n > 0 && n <= PROOFS && !this.idling && !this.loaded && (n < SIGNS || this.gpu.some((g) => rough(g.ms, g.least))); }
  /** Auch mit dem Faktor `to` bliebe die Grafikeinheit sicher im Takt */ private fits(to: number) { return this.gpu.length >= PROOFS && this.usual * (to / this.scale) ** 2 < VSYNC * ROOM; }
  /** Selbst mit dem nächsten Schritt nach oben bliebe die Grafikeinheit sicher im Takt: Dann gelten Wartezeiten aus schwereren Minuten nicht mehr */
  private get light() { return this.fits(Math.min(1, this.scale + this.step)); }
  /** Zeit, in der nicht geurteilt wird (Fenster, Laden, Grafikprobe): Wartezeiten laufen auch dann ab */
  idle(ms: number): 'none' { if (ms > 0) this.time += Math.min(ms, 250) / 1000; return 'none'; }
  private drop() { this.ms.length = this.cpu.length = 0; this.span = 0; }
  private change(scale: number, hold = 0.5): 'scale' { this.gpu.length = 0; this.scale = scale; this.hold = hold; return 'scale'; }
  private get step() { return Math.max(0.06, (1 - this.min) / 3); }
  /** nächster Schritt nach unten, ohne winzigen Rest vor der Untergrenze */ private get lower() { const v = stepped(this.scale - this.step); return v < this.min + 0.02 ? this.min : v; }
  /** Das Gerät zeigt nur noch 30 Bilder, und weniger Pixel ändern daran nichts */ get held() { return this.target === HALF; }
  /** höchster erlaubter Faktor */ private get top() { return this.place !== 'menu' && (this.held || this.time < this.warmUntil) ? Math.max(this.min, Math.min(1, this.cool)) : 1; }
  private get room() { return this.scale > this.min + 0.01; }
  /** Ein Versuch mit weniger Pixeln ist möglich, wieder an der Reihe und nicht schon widerlegt */ private get may() { return this.room && this.time >= this.lowerAt && !this.idling && !this.unclear; }
  /** Eine Sekunde beurteilen: mittlere Bildzeit ohne Ausreißer, mittlere Rechenzeit */
  private judge(avg: number, cpu: number, secs: number): 'none' | 'scale' | 'tier' {
    if (this.target !== HALF) this.slowRest = 0; else if (avg < 27) { this.target = VSYNC; if (this.slowRest > REST) this.warmUntil = this.time + WARM; } /* Bilder kommen wieder schneller: nicht mehr gedrosselt */ else if (!this.busy) this.slowRest += secs;
    const began = this.busy && !this.fought, ended = this.fought && !this.busy; this.fought = this.busy; if (began || ended) { this.near = 0; this.raised = null; this.gpu.length = 0; } if (began) this.rested = { scale: this.scale, keepAt: this.keepAt, raiseAt: this.raiseAt, raiseWait: this.raiseWait, since: this.time }; else if (ended && this.scale < this.rested.scale - 0.01) { this.fightScale = this.scale; this.regain = this.rested.scale; }
    if (ended && this.time - this.easedAt > EASE) { this.easedAt = this.time; this.lowerAt = Math.min(this.lowerAt, this.time + 1); this.lowerWait = AGAIN; const { since } = this.rested, on = (at: number) => (at > since ? at + this.time - since : 0) /* im Kampf stand die Wartezeit still */; this.keepAt = on(this.rested.keepAt); this.raiseAt = on(this.rested.raiseAt); this.raiseWait = this.rested.raiseWait; } // auch der Rückweg: Woran er im Kampf scheiterte, gilt in der Ruhe nicht
    if (this.raised && (this.raised.t -= secs) <= 0) this.raised = null;
    this.forget(); const short = this.whole > this.target * SHORT; this.uneasy = short || avg > this.target * FREE;
    if (this.scale < this.top - 0.01 && !this.busy && this.fits(this.top)) { this.raised = null; this.regain = 0; this.bad = this.good = this.near = 0; if (this.uneasy || this.time - this.cutAt < BRIEF) this.failed(); return this.change(this.top); } /* Ein Umbau statt dreier. Stockt es trotzdem oder war die Last gleich wieder weg, lag es nicht an den Pixeln: eine Weile kein neuer Versuch */
    if (avg > this.target * SLOW) {
      this.good = this.calm = 0; if (this.busy && this.fightScale < this.scale - 0.01 && this.may) return this.begin(avg, this.target, false, SLOW, this.fightScale); /* Der letzte Kampf hier brauchte dasselbe: nicht noch einmal vier Sekunden stocken */
      if (cpu > this.target * 0.85 && cpu > avg * 0.5) { if (++this.bad >= BAD && this.may) return this.begin(avg, this.target, true); if (cpu < avg * 0.8 || this.scale >= this.top || this.may /* der nächste Versuch steht gerade an, erst danach wird geurteilt */ || ++this.own < GOOD) return 'none'; this.own = 0; return this.raise(); } // der Versuch half nicht: Dann nützen auch die schon gesparten Pixel nichts
      this.own = 0; this.bad++; if (this.raised && !this.idling && (this.bad >= 2 || avg > this.target * 1.6)) return this.stepBack();
      return this.bad >= BAD ? this.relieve(avg) : 'none';
    }
    const bound = short && !this.held && this.loaded; if (avg > this.target * FREE || bound) { if (bound) this.calm = 0; // knapp daneben: Alle paar Bilder kommt eines einen Takt zu spät
      this.bad = Math.max(0, this.bad - 1); this.good = 0; this.near += secs; if (this.raised && !this.idling && this.near >= 3) return this.stepBack();
      return this.near >= (this.busy ? NEAR_BUSY : NEAR) && !this.held && this.may ? this.begin(bound ? this.whole : avg, this.target, true, FREE, this.lower, bound) : 'none';
    }
    this.bad = 0; this.near = Math.max(0, this.near - secs * 0.5); /* eine flüssige Sekunde macht das Stocken davor und danach nicht ungeschehen */ this.good += secs;
    if (this.target === HALF) { if (this.good >= GOOD && !this.raised && this.may) return this.begin(avg, VSYNC); }
    else {
      this.calm += secs; if (this.calm > 25) this.lowerAt = Math.min(this.lowerAt, this.time + AGAIN); // es war kein Dauerzustand
      if (this.calm > 60) { this.lowerAt = 0; this.lowerWait = AGAIN; }
    }
    if (this.scale < this.top) { if (this.good < (this.busy ? GOOD_BUSY : GOOD) || (!(!this.busy && this.scale < this.regain - 0.01) && !this.light && (this.time < this.raiseAt || (this.time < this.keepAt && !(this.target === HALF && this.good > 30))))) return 'none'; this.good = 1; return this.raise(); }
    this.proof = 0; if (this.calm > 180) { this.raiseWait = CLIMB; this.keepWait = KEEP; }
    // Die leichte Menübühne belegt nicht, dass die Welt eine höhere Stufe verträgt
    if (this.auto && this.good >= 8 && this.target === VSYNC && this.place !== 'menu' && ORDER.indexOf(this.tier) < ORDER.indexOf(this.ceiling)) this.want(1, true);
    return 'none';
  }
  private want(dir: 1 | -1, sure: boolean) { this.wish = ORDER[ORDER.indexOf(this.tier) + dir] ?? null; this.wishSure = sure; }
  private raise(): 'scale' { this.raised = { scale: this.scale, t: 8 }; this.raisedAt = this.time; const up = stepped(this.scale + this.step), { top } = this; return this.change(up > top - 0.02 ? top : up); }
  /** Der letzte Schritt nach oben war zu viel */
  private stepBack(): 'scale' {
    const to = this.raised!.scale; this.raised = null; this.regain = 0; this.bad = this.good = this.near = 0; this.raiseAt = this.time + this.raiseWait; this.raiseWait = Math.min(CLIMB_MAX, this.raiseWait * 2);
    if (this.target === HALF && ++this.proof >= 2 && this.auto && this.tier !== 'low') this.want(-1, true); return this.change(to);
  }
  /** Anhaltende Last: Versuch mit weniger Pixeln beginnen; ist er nicht möglich oder gerade gescheitert, bleibt Takt oder Stufe */
  private relieve(avg: number): 'none' | 'scale' | 'tier' {
    const dire = avg > DIRE && this.auto && this.tier !== 'low'; this.wish = null;
    if (this.idling) { this.bad = 0; if (this.target === VSYNC && halfRate(avg) && this.quick > 25 /* gleichmäßig: Das System bremst */) { this.target = HALF; if (this.scale > this.top) return this.change(this.top); } return 'none'; }
    if (this.unclear && !dire) return 'none'; if (this.room && ((dire && !this.busy) || this.time >= this.lowerAt)) return this.begin(avg, this.target); this.bad = 0;
    if (dire && !this.busy) return this.fall(this.scale < 1);
    if (dire) this.want(-1, this.scale < 1); /* nach dem Kampf, falls es dann noch nötig ist, sonst mit der nächsten Karte */ else if (this.target === VSYNC && halfRate(avg)) { this.target = HALF; if (this.scale > this.top) return this.change(this.top); } else if (!this.room && this.auto && this.tier !== 'low' && avg > VSYNC * 1.44) this.want(-1, this.scale < 1);
    return 'none';
  }
  /** Kommt eine Senkung bald nach der Rückkehr wieder, bleibt sie eine Weile stehen */ private keep() { if (this.time - this.raisedAt < KEEP) { this.keepAt = this.time + this.keepWait; this.keepWait = Math.min(300, this.keepWait * 2); } }
  private failed() { this.lowerAt = this.time + this.lowerWait; this.lowerWait = Math.min(480, this.lowerWait * 2); }
  private begin(ms: number, goal: number, own = false, fine = SLOW, to = this.lower, whole = false): 'scale' { this.cutAt = this.time; this.trial = { ms, scale: this.scale, goal: this.target, end: 0, own, fine, whole }; this.target = goal; this.bad = this.good = this.near = 0; return this.change(Math.max(this.min, to), 0.25); }
  /** Ein Messfenster des Versuchs: flüssig = fertig, sonst der nächste kleine Schritt, an der Untergrenze das Urteil */
  private probe(avg: number): 'none' | 'scale' | 'tier' {
    const t = this.trial!;
    if (avg <= this.target * t.fine && avg < t.ms * HELPS) { this.trial = null; this.keep(); return 'none'; }
    if (this.room) return this.change(this.lower, 0.25);
    const vain = avg > t.ms * (t.fine < SLOW ? 0.97 : 0.93) || (halfRate(avg) && halfRate(t.ms)); const dire = !t.own && avg > DIRE && this.auto && this.tier !== 'low'; if (dire && ++t.end < 3) return 'none'; if (dire && !this.busy) { this.trial = null; return this.fall(!vain); }
    this.trial = null; this.failed();
    if (halfRate(avg)) this.target = HALF; else { this.target = t.goal; if (dire) this.want(-1, !vain); else if (!vain && !t.own && this.auto && this.tier !== 'low' && avg > VSYNC * 1.44) this.want(-1, true); }
    if (vain) return this.change(Math.min(t.scale, this.top)); this.keep(); return 'none';
  }
  private fall(sure: boolean): 'tier' { this.gpu.length = 0; this.tier = this.ceiling = ORDER[ORDER.indexOf(this.tier) - 1]!; this.sure = sure; this.wish = this.trial = this.raised = null; this.scale = 1; this.hold = 6; this.calm = this.bad = this.good = this.proof = 0; this.places.clear(); return 'tier'; }
  /** Laufenden Versuch abbrechen: Der alte Faktor gilt wieder */
  private abort() { const t = this.trial; if (!t) return; this.trial = null; this.scale = t.scale; this.target = t.goal; }
  /** Beim Kartenwechsel: vorgemerkte Stufe übernehmen. Nach fünf ruhigen Minuten darf eine früher gescheiterte Stufe erneut versucht werden. */
  onLevel(): boolean {
    this.abort(); this.rest(3); if (this.calm > 300 && this.ceiling !== this.cap) { this.ceiling = ORDER[ORDER.indexOf(this.ceiling) + 1]!; this.calm = 0; }
    this.raiseAt = this.keepAt = 0; this.raiseWait = CLIMB; this.keepWait = KEEP; this.raisedAt = -Infinity; this.lowerAt = Math.min(this.lowerAt, this.time + 20); this.lowerWait = AGAIN; this.proof = 0; this.fightScale = 1; this.regain = 0; this.rested = { scale: 1, keepAt: 0, raiseAt: 0, raiseWait: CLIMB, since: 0 }; // andere Karte, andere Last
    if (!this.wish) return false; if (ORDER.indexOf(this.wish) < ORDER.indexOf(this.tier)) this.ceiling = this.wish; this.tier = this.wish; this.sure = this.wishSure; this.wish = this.raised = null; this.scale = 1; this.places.clear(); return true;
  }
  /** Menübühne und Spielwelt sind verschieden schwer: Jede behält ihren eigenen Faktor. true = er hat sich geändert */
  enter(place: string): boolean { if (place === this.place) return false; const was = this.scale; this.abort(); this.places.set(this.place, this.scale); this.place = place; this.scale = this.places.get(place) ?? 1; this.raised = null; this.rest(1); return this.scale !== was; }
  /** Pause der Messung, z. B. nach Shader-Übersetzung. Verwirft das angefangene Messfenster und die Vorgeschichte */
  rest(sec: number) { this.hold = Math.max(this.hold, sec); this.bad = this.good = this.near = 0; this.gpu.length = 0; this.drop(); }
  /** Fenster offen oder Pause: ruhen und einen angefangenen Versuch abbrechen, damit das Bild dahinter scharf steht */
  still(sec: number) { this.abort(); this.rest(sec); }
}
