/**
 * Stehen, Laufen ohne Gegner und Kampf getrennt gezählt, nur mit Messblatt (`?messen`). Jede Zahl ist gezählt oder gestoppt; was der Browser nicht hergibt, heißt „nicht messbar“.
 */
import type { Causes } from './causes';

export const MODES = ['Stehen', 'Laufen', 'Kampf'] as const;
export type Mode = (typeof MODES)[number];
/** Obere Grenzen der Klassen in ms, wie in beats.ts */ const CLASSES: readonly (readonly [string, number])[] = [['8', 12.5], ['17', 21], ['25', 29], ['33', 41.5], ['50', 75], ['mehr', Infinity]];
/** Ab so vielen ms ist ein Bild ein Hänger, wie in trace.ts */ const HITCH = 24;
/** Weniger als dieser Anteil eigener Rechenzeit: Das Bild hielt jemand anders auf */ const OWN = 0.4;
/** Über dieser Länge (ms) ist es eine Lücke (Laden, Hintergrund), kein Hänger */ const GAP = 1500;
/** So viele ms muss sich die Figur bewegen oder stehen, bis der Zustand wechselt */ const SETTLE = 250;
/** Werte, die keine Zahl sind */ export const UNKNOWN = 'nicht messbar';

/** Verteilung in Schritten von 0,5 ms bis 250 ms */
export class Spread {
  private bins = new Uint32Array(501); n = 0;
  add(ms: number) { this.bins[Math.min(500, Math.max(0, Math.round(ms * 2)))]!++; this.n++; }
  /** Zu einer anderen Verteilung dazuzählen */ into(o: Spread) { this.bins.forEach((c, i) => { o.bins[i]! += c; }); o.n += this.n; }
  /** Wert, unter dem der Anteil `p` liegt */
  at(p: number): number { if (!this.n) return NaN; for (let i = 0, sum = 0; i < this.bins.length; i++) if ((sum += this.bins[i]!) >= p * this.n) return i / 2; return 250; }
}

/** Ein gezeichnetes Bild und was seit dem vorigen geschah */
export interface Beat { ms: number; /** eigene Rechenzeit in ms */ cpu: number; /** Sollabstand in ms, 0 = unbekannt */ goal: number; /** Teile langer Bilder, größter zuerst */ why: string; /** Stand des Schärfereglers */ scale: number }

/** Ausgelassene Bilder dieses Abstands gegen das Ziel: 33 ms bei Ziel 17 ist eines */
export const skipped = (ms: number, goal: number) => Math.max(0, Math.round(ms / (goal || 1000 / 60)) - 1);

/** Was war es? Erst was gezählt wurde, dann die eigene Rechenzeit, sonst Stillstand von außen */
export function blame(ms: number, cpu: number, why: string, counted: string): string {
  if (cpu < ms * OWN) return counted ? `${counted}, ohne Rechenzeit` : 'Stillstand ohne Rechenzeit (Browser oder Grafik)';
  const part = why.split(' ')[0]; return [counted, part && `Rechnen in ${part}`].filter(Boolean).join(', ') || 'Rechnen';
}

class Bucket {
  sec = 0; frames = 0; lost = 0; wakes = 0; cpu = 0; metres = 0; hitches = 0; still = 0; longest = 0; gaps = new Spread(); gpu = new Spread(); raw = new Spread(); classes = CLASSES.map(() => 0);
  parts = new Map<string, number>(); reasons = new Map<string, number>(); closed = 0;
  sends = 0; sendBytes = 0; paints = 0; paintBytes = 0; nets = 0; textures = 0; programs = 0; targets = 0; sharp = 0; beat = 0; touches = 0; pointers = 0; map = 0;
}

export class Motion {
  /** Verspätung kurzer Zeitgeber in ms, siehe `timersHeld` */ private late = new Spread();
  /** Gerade gilt, null = zählt nicht (Menü, Fenster, Laden, Probe) */ mode: Mode | null = null; private all = new Map<Mode, Bucket>(MODES.map((m) => [m, new Bucket()]));
  private moving = false; private since = 0; private x = NaN; private z = NaN; private scale = NaN; private pace = 0; private woke = NaN;
  constructor(private causes: Pick<Causes, 'counts' | 'kind'>) {}
  private get now() { return this.mode && this.all.get(this.mode)!; }

  /** Vor jedem Bild: wo die eigene Figur steht und ob gekämpft wird. `free` = frei gespielte Welt */
  place(now: number, free: boolean, fight: boolean, me: { x: number; z: number; px: number; pz: number } | undefined) {
    if (!free || !me) { this.mode = null; this.x = NaN; this.woke = NaN; return; }
    const moves = Math.hypot(me.x - me.px, me.z - me.pz) > 0.01; if (moves === this.moving) this.since = now; else if (now - this.since > SETTLE) { this.moving = moves; this.since = now; }
    this.mode = fight ? 'Kampf' : this.moving ? 'Laufen' : 'Stehen'; const step = Math.hypot(me.x - this.x, me.z - this.z); if (step < 5) this.now!.metres += step; this.x = me.x; this.z = me.z;
  }
  /** Weckruf des Browsers, gezeichnet oder nicht */ wake(now: number) { const b = this.now, gap = now - this.woke; this.woke = now; if (!b || !(gap < GAP)) return; b.wakes++; b.raw.add(gap); }
  /** Ein gezeichnetes Bild */
  frame({ ms, cpu, goal, why, scale }: Beat) {
    const b = this.now, pace = Math.round(goal), sharp = scale !== this.scale && !Number.isNaN(this.scale), beat = pace !== this.pace && this.pace > 0; this.scale = scale; this.pace = pace; if (!b || ms > GAP) return;
    const c = this.causes.counts; b.sec += ms / 1000; b.frames++; b.lost += skipped(ms, goal); b.cpu += cpu; b.gaps.add(ms); b.classes[CLASSES.findIndex(([, end]) => ms < end)]!++; b.longest = Math.max(b.longest, ms);
    b.sends += c.sends; b.sendBytes += c.sendBytes; b.paints += c.paints; b.paintBytes += c.paintBytes; b.nets += c.nets; b.textures += c.textures; b.programs += c.programs.length; b.targets += c.targets; if (sharp) b.sharp++; if (beat) b.beat++;
    if (ms <= Math.max(HITCH, goal * 1.6)) return; b.hitches++; if (cpu < ms * OWN) b.still++; const reason = blame(ms, cpu, why, this.causes.kind()); b.reasons.set(reason, (b.reasons.get(reason) ?? 0) + 1);
  }
  /** Rechenzeit eines Bildes nach Teilen */ parts(parts: ReadonlyMap<string, number>) { const b = this.now; if (!b) return; b.closed++; for (const [k, v] of parts) b.parts.set(k, (b.parts.get(k) ?? 0) + v); }
  /** Gemessene Grafikzeit in ms */ gpu(ms: number) { this.now?.gpu.add(ms); }
  /** Ein sofort fälliger Zeitgeber kam um so viele ms später */ timer(ms: number) { if (this.now && ms < 250) this.late.add(ms); }
  touch(pointer: boolean) { const b = this.now; if (b) { if (pointer) b.pointers++; else b.touches++; } }
  /** Die kleine Karte hat sich neu gemalt */ painted() { const b = this.now; if (b) b.map++; }

  /** Zusammenfassung für den Kopf des Berichts */
  text(): string[] {
    const list = MODES.map((m) => this.all.get(m)!), on = (b: Bucket) => b.sec >= 1, line = (name: string, f: (b: Bucket) => string) => [name, ...list.map((b) => (on(b) ? f(b) : '-'))].join('\t');
    const num = (v: number, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : UNKNOWN), upTo = (v: number) => (v >= 250 ? 'über 250' : num(v)) /* weiter reicht die Verteilung nicht */, share = (v: number, all: number) => `${num((v / Math.max(1, all)) * 100)} %`, minute = (v: number, b: Bucket) => num((v / b.sec) * 60), frame = (v: number, b: Bucket, d = 1) => num(v / b.frames, d);
    const parts = [...new Set(list.flatMap((b) => [...b.parts.keys()]))].filter((k) => list.some((b) => on(b) && (b.parts.get(k) ?? 0) / b.closed >= 0.05));
    return [
      'Stehen, Laufen und Kampf (freies Spiel, ohne Laden, Fenster, Hintergrund und Proben)', ['', 'Stehen', 'Laufen ohne Gegner', 'Kampf'].join('\t'),
      ['Sekunden', ...list.map((b) => num(b.sec, 0))].join('\t'), line('Bilder/s', (b) => num(b.frames / b.sec)), line('ausgelassene Bilder', (b) => share(b.lost, b.frames + b.lost)),
      line('Bildabstand ms: Mitte / 95 % / längster', (b) => `${upTo(b.gaps.at(0.5))} / ${upTo(b.gaps.at(0.95))} / ${num(b.longest, 0)}`), line(`Abstände um ${CLASSES.map(([n]) => n).join(' / ')} ms in %`, (b) => b.classes.map((c) => num((c / b.frames) * 100, 0)).join(' / ')),
      line('Weckrufe/s', (b) => num(b.wakes / b.sec)), line('Rechnen ms je Bild', (b) => frame(b.cpu, b)), ...parts.map((k) => line(`  ${k}`, (b) => num((b.parts.get(k) ?? 0) / b.closed, 2))), line('Grafik ms: Mitte / 95 %', (b) => (b.gpu.n ? `${upTo(b.gpu.at(0.5))} / ${upTo(b.gpu.at(0.95))}` : UNKNOWN)),
      line('Hänger je Minute', (b) => minute(b.hitches, b)), line('  davon Stillstand ohne Rechenzeit', (b) => minute(b.still, b)), line('gelaufene Strecke m', (b) => num(b.metres, 0)),
      line('Puffer hochgeladen je Bild: Anzahl / kB', (b) => `${frame(b.sends, b)} / ${frame(b.sendBytes / 1024, b)}`), line('Texturen aufgefrischt je Bild: Anzahl / kB', (b) => `${frame(b.paints, b)} / ${frame(b.paintBytes / 1024, b)}`),
      line('neu: Netze / Texturen / Programme', (b) => `${b.nets} / ${b.textures} / ${b.programs}`), line('Umbauten der Bildziele', (b) => String(b.targets)), line('Wechsel: Schärfe / Takt', (b) => `${b.sharp} / ${b.beat}`),
      line('Berührungen/s: touch / pointer', (b) => `${num(b.touches / b.sec)} / ${num(b.pointers / b.sec)}`), line('kleine Karte neu gemalt/s', (b) => num(b.map / b.sec)),
      ...MODES.flatMap((m, i) => { const top = [...list[i]!.reasons].sort((a, b) => b[1] - a[1]).slice(0, 4); return top.length ? [`Hänger im ${m}: ${top.map(([k, n]) => `${n}× ${k}`).join(' · ')}`] : []; }), ...this.hints(),
    ];
  }
  /** Was sich an den Weckrufen erkennen lässt */
  private hints(): string[] {
    const out: string[] = [], held = timersHeld(this.late, this.all.get('Stehen')!.raw.n > 60 ? this.all.get('Stehen')!.raw : this.all.get('Laufen')!.raw); if (held) out.push(held); const calm = this.all.get('Stehen')!, run = this.all.get('Laufen')!; for (const [name, b] of [['Im Stehen', calm], ['Beim Laufen', run]] as const) { const why = throttle(b.raw, b.cpu / Math.max(1, b.frames), b.gpu.at(0.5)); if (why) out.push(`${name}: ${why}`); } return out;
  }
}
/**
 * Safari legt Zeitgeber auf ein Raster von 30 ms, sobald der Stromsparmodus an oder das Gerät zu warm ist (WebKit: DOMTimer.h, Page::updateDOMTimerAlignmentInterval). Ein sofort fälliger kommt dann im Mittel 15 ms zu spät.
 * Nur der Stromsparmodus senkt auch die Weckrufe auf 30. Die Grafikzeit wird mit Zeitgebern erfragt: Sie ist dann auf bis zu 30 ms ungenau.
 */
export function timersHeld(late: Spread, raw: Spread): string {
  /* Das Raster verteilt die Verspätung gleichmäßig über 0 bis 30 ms. Hält dagegen das Zeichnen auf, kommen alle ähnlich spät */ if (late.n < 20 || late.at(0.5) < 10 || late.at(0.9) < 20 || late.at(0.9) > 45 || late.at(0.1) > 8) return ''; const slow = raw.at(0.5) > 29;
  return `Zeitgeber kommen in der Mitte ${late.at(0.5).toFixed(0)} ms zu spät. So verhält sich Safari ${slow ? 'im Stromsparmodus (dazu passen die 30 Weckrufe je Sekunde)' : 'bei zu warmem Gerät (im Stromsparmodus kämen auch die Weckrufe nur 30-mal je Sekunde)'}. Die Grafikzeiten sind dann bis zu 30 ms zu hoch.`;
}
/** Weckt der Browser gleichmäßig mit 30 je Sekunde, obwohl kaum gerechnet und gezeichnet wird, bremst das System */
export function throttle(raw: Spread, cpu: number, gpu: number): string {
  if (raw.n < 60 || raw.at(0.1) < 29 || raw.at(0.9) > 41.5) return ''; if (cpu > 20 || gpu > 27) return 'Der Browser weckt nur rund 30-mal je Sekunde. Das kann Stromsparmodus oder Wärme sein, aber auch die Last selbst.';
  return 'Der Browser weckt gleichmäßig rund 30-mal je Sekunde, obwohl Rechnen und Grafik wenig brauchen: Stromsparmodus an oder Gerät zu warm.';
}
