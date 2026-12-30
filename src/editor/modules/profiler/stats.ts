/** Reine Auswertung der Messungen: Kennwerte, Ruckler, Vergleich, Ausgabe. Kein DOM, kein Spiel. */

/** Gruppen verwandter Abschnitte: So bleibt das Diagramm auf einen Blick lesbar. Reihenfolge = Stapelung, Nachbarn sind auch bei Farbfehlsichtigkeit unterscheidbar (geprüft gegen --panel). */
export const PARTS = [
  { key: 'logic', label: 'Simulation und KI', color: '#338ced' }, { key: 'picture', label: 'Zeichnen', color: '#e76624' }, { key: 'world', label: 'Umgebung und Licht', color: '#00a888' }, { key: 'effects', label: 'Effekte', color: '#d28e05' },
  { key: 'people', label: 'Figuren und Stoff', color: '#e24d8b' }, { key: 'surface', label: 'Oberfläche', color: '#9887ef' }, { key: 'rest', label: 'Übrige', color: '#8b8794' }, { key: 'editor', label: 'Editor', color: '#e6e1d6' },
] as const;
/** Abschnitte der Rechenzeit eines Bildes. `shade` trennt sie innerhalb ihrer Gruppe, wenn das Diagramm aufgeklappt ist. */
export const SECTIONS = [
  { key: 'sim', part: 'logic', label: 'Simulation', shade: '#338ced', hint: 'Regeln der Welt: Steuerung, Aktionen, Bewegung, Zustände, Objekte' }, { key: 'ai', part: 'logic', label: 'KI', shade: '#9ccbfa', hint: 'Entscheidungen und Wegsuche der Gegner und Begleiter' },
  { key: 'shadow', part: 'picture', label: 'Schatten', shade: '#9c3f12', hint: 'Befehle für die Schattenkarte' }, { key: 'draw', part: 'picture', label: 'Szene', shade: '#e76624', hint: 'Befehle für das eigentliche Bild' }, { key: 'post', part: 'picture', label: 'Nachbearbeitung', shade: '#f9bd9c', hint: 'Leuchthof, Konturen, Farbkorrektur' },
  { key: 'env', part: 'world', label: 'Umgebung', shade: '#00a888', hint: 'Gras, Wetter, Wasser, Requisiten, Kamera' }, { key: 'light', part: 'world', label: 'Licht', shade: '#93e0d1', hint: 'Auswahl und Führung der Punktlichter' },
  { key: 'fx', part: 'effects', label: 'Effekte', shade: '#d28e05', hint: 'Partikel, Zonen, Geschosse, Warnflächen' },
  { key: 'figures', part: 'people', label: 'Figuren', shade: '#e24d8b', hint: 'Posen, Übergänge, Knochen' }, { key: 'cloth', part: 'people', label: 'Stoff', shade: '#f7b3cf', hint: 'Umhänge, Haare, Ketten' },
  { key: 'ui', part: 'surface', label: 'Oberfläche', shade: '#9887ef', hint: 'Anzeigen, Menüs, Eingabe' },
  { key: 'audio', part: 'rest', label: 'Ton', shade: '#b9b5c2', hint: 'Klangregie' }, { key: 'load', part: 'rest', label: 'Laden und Speichern', shade: '#8b8794', hint: 'Aufbau von Karten, Nachladen, Spielstand' }, { key: 'other', part: 'rest', label: 'Sonstiges', shade: '#5f5b69', hint: 'Rest des Spiels ohne eigene Messstelle' },
  { key: 'editor', part: 'editor', label: 'Editor', shade: '#e6e1d6', hint: 'Zeit, die nur der Editor kostet. Im Spiel fällt sie weg.' },
] as const;
/** Farbe eines Abschnitts außerhalb des aufgeklappten Diagramms: die seiner Gruppe */ export const colorOf = (s: (typeof SECTIONS)[number] | undefined): string => PARTS.find((p) => p.key === s?.part)?.color ?? '#8b8794';
export type SectionKey = (typeof SECTIONS)[number]['key'];
export const SECTION_INDEX = Object.fromEntries(SECTIONS.map((s, i) => [s.key, i])) as Record<SectionKey, number>;

/** Weitere Werte je Bild */
export const COUNTERS = [
  { key: 't', label: 'Zeit', unit: 's' }, { key: 'gap', label: 'Bildzeit', unit: 'ms' }, { key: 'game', label: 'Rechenzeit Spiel', unit: 'ms' }, { key: 'wait', label: 'Browser, Grafikkarte, Warten', unit: 'ms' },
  { key: 'gpu', label: 'Grafikzeit', unit: 'ms' }, { key: 'gpuShadow', label: 'Grafikzeit Schatten', unit: 'ms' }, { key: 'gpuDraw', label: 'Grafikzeit Bild', unit: 'ms' }, { key: 'gpuPost', label: 'Grafikzeit Nachbearbeitung', unit: 'ms' },
  { key: 'calls', label: 'Zeichenaufrufe', unit: '' }, { key: 'callsShadow', label: 'davon Schatten', unit: '' }, { key: 'callsPost', label: 'davon Nachbearbeitung', unit: '' }, { key: 'tris', label: 'Dreiecke', unit: '' }, { key: 'trisShadow', label: 'davon Schatten', unit: '' },
  { key: 'textures', label: 'Texturen', unit: '' }, { key: 'geometries', label: 'Netze', unit: '' }, { key: 'programs', label: 'Programme', unit: '' },
  { key: 'actors', label: 'Wesen', unit: '' }, { key: 'foes', label: 'Gegner', unit: '' }, { key: 'things', label: 'Weltobjekte', unit: '' }, { key: 'shots', label: 'Geschosse', unit: '' }, { key: 'zones', label: 'Zonen', unit: '' }, { key: 'objects', label: '3D-Objekte', unit: '' }, { key: 'particles', label: 'Partikel', unit: '' },
  { key: 'voices', label: 'Klänge', unit: '' }, { key: 'loops', label: 'Klangschleifen', unit: '' }, { key: 'tracks', label: 'Musik und Atmosphäre', unit: '' }, { key: 'heap', label: 'JS-Speicher', unit: 'MB' }, { key: 'steps', label: 'Simulationsschritte', unit: '' }, { key: 'events', label: 'Ereignisse', unit: '' }, { key: 'net', label: 'Netzwerk', unit: 'KB/s' },
] as const;
export type CounterKey = (typeof COUNTERS)[number]['key'];
export type ColumnKey = CounterKey | SectionKey;
export const COLUMNS: readonly ColumnKey[] = [...COUNTERS.map((c) => c.key), ...SECTIONS.map((s) => s.key)];
export const labelOf = (k: ColumnKey): string => (COUNTERS.find((c) => c.key === k) ?? SECTIONS.find((s) => s.key === k))!.label;
export const unitOf = (k: ColumnKey): string => COUNTERS.find((c) => c.key === k)?.unit ?? 'ms';

/** Zugriff auf Bilder, gleich ob sie noch laufen oder gespeichert sind */
export interface Frames { readonly first: number; readonly end: number; get(k: ColumnKey, i: number): number }
export const valuesOf = (f: Frames, k: ColumnKey, from = f.first, to = f.end): number[] => { const out: number[] = []; for (let i = Math.max(from, f.first); i < Math.min(to, f.end); i++) { const v = f.get(k, i); if (Number.isFinite(v)) out.push(v); } return out; };

// ------------------------------------------------------------ Kennwerte
export const mean = (l: readonly number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN);
/** Wert, unter dem der Anteil `p` liegt; `sorted` aufsteigend */
export const quantile = (sorted: readonly number[], p: number): number => { if (!sorted.length) return NaN; const x = (sorted.length - 1) * p, i = Math.floor(x); return sorted[i]! + ((sorted[i + 1] ?? sorted[i]!) - sorted[i]!) * (x - i); };
const ascending = (l: readonly number[]) => [...l].sort((a, b) => a - b);
/** Tiefwert: Bilder je Sekunde, gerechnet aus dem Mittel des langsamsten Anteils der Bilder */
export function lowFps(gaps: readonly number[], share: number): number { if (gaps.length < 1 / share / 2) return NaN; const l = ascending(gaps), n = Math.max(1, Math.round(l.length * share)); return 1000 / mean(l.slice(-n)); }
/**
 * Prüft, ob der Browser beim JS-Speicher laufende Werte nennt. Teilt sich die Seite ihren Prozess mit anderen, friert Chrome die Zahl für etwa 20 Minuten ein und rundet sie grob:
 * Sie sähe aus wie gemessen und wäre es nicht. Darum zählt sie erst, wenn sie sich zum ersten Mal bewegt hat; ein laufendes Spiel belegt ständig neuen Speicher.
 */
export class HeapSense {
  private first = NaN; private reads = 0; live = false;
  read(mb: number): number { if (!Number.isFinite(mb)) return NaN; this.reads++; if (Number.isNaN(this.first)) this.first = mb; else if (mb !== this.first) this.live = true; return this.live ? mb : NaN; }
  get why(): string { return this.live ? '' : !this.reads ? 'Nur Chrome und Edge nennen den JS-Speicher.' : this.reads < 8 ? 'Wartet auf den zweiten Messwert.' : 'Der Browser hält diesen Wert an, statt ihn laufend zu messen. Ein Neustart von Chrome oder Edge ohne Startoptionen hilft; genaue Werte gibt es immer mit „--enable-precise-memory-info“.'; }
}
export interface Summary { frames: number; seconds: number; fps: { now: number; min: number; avg: number; max: number; low1: number; low01: number }; gap: { avg: number; p50: number; p95: number; p99: number; max: number }; game: { avg: number; p95: number; max: number }; editor: number; wait: number; gpu: number; gpuP95: number; calls: { avg: number; max: number }; tris: { avg: number; max: number }; heap: { from: number; to: number; max: number }; sections: Record<SectionKey, { avg: number; p95: number; max: number }>; hitches: number; /** Anteil der Bilder über den Grenzwerten */ over: { calls: number; tris: number; gap: number } }
export interface Limits { calls: number; tris: number; /** ms je Bild */ gap: number }
/** Vorgabe für das iPhone (docs/WORKPACKAGES.md): höchstens 150 Zeichenaufrufe und 250.000 Dreiecke; dazu 30 Bilder je Sekunde als unterste Grenze */
export const DEFAULT_LIMITS: Limits = { calls: 150, tris: 250_000, gap: 33.4 };
/** Pausen über eine Sekunde (Reiter verdeckt, Szene lädt) sind keine Bilder. */ export const GAP_MAX = 1000;

export function summarize(f: Frames, limits: Limits = DEFAULT_LIMITS, from = f.first, to = f.end): Summary {
  const gaps = valuesOf(f, 'gap', from, to).filter((v) => v < GAP_MAX), l = ascending(gaps), sum = gaps.reduce((a, b) => a + b, 0), stat = (k: ColumnKey) => { const v = ascending(valuesOf(f, k, from, to)); return { avg: mean(v), p95: quantile(v, 0.95), max: v.length ? v[v.length - 1]! : NaN }; }, game = stat('game'), gpu = stat('gpu'), calls = stat('calls'), tris = stat('tris'), heap = valuesOf(f, 'heap', from, to), share = (k: ColumnKey, most: number) => { const v = valuesOf(f, k, from, to); return v.length ? v.filter((x) => x > most).length / v.length : 0; };
  // „jetzt“ über die letzte halbe Sekunde; Mindest- und Höchstwert über halbe Sekunden, ein einzelnes Bild ist keine Bildrate
  const rates: number[] = []; let t = 0, n = 0; for (const g of gaps) { t += g; n++; if (t >= 500) { rates.push((n * 1000) / t); t = n = 0; } } const last = gaps.slice(-Math.max(1, Math.min(gaps.length, 30)));
  return {
    frames: gaps.length, seconds: sum / 1000, fps: { now: 1000 / mean(last), min: rates.length ? Math.min(...rates) : NaN, avg: 1000 / mean(gaps), max: rates.length ? Math.max(...rates) : NaN, low1: lowFps(gaps, 0.01), low01: lowFps(gaps, 0.001) },
    gap: { avg: mean(gaps), p50: quantile(l, 0.5), p95: quantile(l, 0.95), p99: quantile(l, 0.99), max: l.length ? l[l.length - 1]! : NaN }, game, editor: stat('editor').avg, wait: stat('wait').avg, gpu: gpu.avg, gpuP95: gpu.p95, calls, tris, heap: { from: heap[0] ?? NaN, to: heap[heap.length - 1] ?? NaN, max: heap.length ? heap.reduce((a, b) => Math.max(a, b)) : NaN },
    sections: Object.fromEntries(SECTIONS.map((s) => [s.key, stat(s.key)])) as Summary['sections'], hitches: findHitches(gaps).length, over: { calls: share('calls', limits.calls), tris: share('tris', limits.tris), gap: gaps.length ? gaps.filter((g) => g > limits.gap).length / gaps.length : 0 },
  };
}

// ------------------------------------------------------------ Ruckler
/** Ein Bild ruckelt, wenn es spürbar länger steht als die Bilder um es herum: über 24 ms und über dem 1,6-Fachen des laufenden Mittelwerts. Ein gleichmäßig langsames Bild ist kein Ruckler. */
export const HITCH_MS = 24, HITCH_FACTOR = 1.6;
export const isHitch = (gap: number, usual: number) => gap < GAP_MAX * 5 && gap > Math.max(HITCH_MS, usual * HITCH_FACTOR);
/** Nummern der ruckelnden Bilder einer Reihe */
export function findHitches(gaps: readonly number[], window = 60): number[] { const out: number[] = []; for (let i = 0; i < gaps.length; i++) { if (gaps[i]! <= HITCH_MS) continue; const near = ascending(gaps.slice(Math.max(0, i - window), i + 1 + (i < window ? window - i : 0))); if (isHitch(gaps[i]!, quantile(near, 0.5))) out.push(i); } return out; }
/** Was in dem Bild außer der Reihe geschah */
export interface FrameFacts { /** Mittel der Abschnitte davor */ usual: Partial<Record<SectionKey | 'wait' | 'gpu', number>>; programs: number; textures: number; geometries: number; figures: string[]; events: Record<string, number>; notes: string[]; /** MB, um die der Speicher sank */ freed: number; /** aus der Browsermeldung über lange Bilder */ style: number; scripts: { name: string; ms: number }[] }
export interface Hitch { /** Nummer des Bildes in der Aufnahme oder im Mitschnitt */ i: number; t: number; gap: number; causes: { text: string; ms: number }[]; events: Record<string, number> }
export const NO_FACTS = (): FrameFacts => ({ usual: {}, programs: 0, textures: 0, geometries: 0, figures: [], events: {}, notes: [], freed: 0, style: 0, scripts: [] });
/** Ursachen, größte zuerst. Zeiten sind der gemessene Mehraufwand gegenüber den Bildern davor; was nur zusammenfiel, steht ohne Zeit dahinter. */
export function explain(row: (k: ColumnKey) => number, x: FrameFacts): Hitch['causes'] {
  const out: Hitch['causes'] = [], more = (k: SectionKey | 'wait') => row(k) - (x.usual[k] ?? 0);
  for (const s of SECTIONS) { const d = more(s.key); if (d >= 3) out.push({ text: s.key === 'editor' ? 'Editor (im Spiel nicht vorhanden)' : s.label, ms: d }); }
  const wait = more('wait'); if (wait >= 4) { let left = wait; if (x.style >= 2) { out.push({ text: 'Browser: Stil und Layout', ms: x.style }); left -= x.style; } const gpu = row('gpu') - (x.usual.gpu ?? 0); if (gpu > 4) { const g = Math.min(left, gpu); out.push({ text: 'Grafikkarte', ms: g }); left -= g; } for (const s of x.scripts.slice(0, 2)) { out.push({ text: `Skript außerhalb des Bildes: ${s.name}`, ms: s.ms }); left -= s.ms; } if (left >= 4) out.push({ text: 'Außerhalb des Spiels (Browser, Grafikkarte, andere Programme)', ms: left }); }
  out.sort((a, b) => b.ms - a.ms); const also = (text: string) => out.push({ text, ms: 0 });
  for (const n of x.notes) also(n); if (x.figures.length) also(`Neue Figuren: ${x.figures.slice(0, 4).join(', ')}${x.figures.length > 4 ? ` und ${x.figures.length - 4} weitere` : ''}`); if (x.programs > 0) also(`${x.programs} neue Grafikprogramme übersetzt`); if (x.textures > 0) also(`${x.textures} neue Texturen`); if (x.geometries > 0) also(`${x.geometries} neue Netze`); if (x.freed >= 2) also(`Speicher aufgeräumt (${x.freed.toFixed(0)} MB frei)`); if (row('steps') > 2) also(`${row('steps')} Simulationsschritte nachgeholt`); return out;
}

// ------------------------------------------------------------ Aufnahme
export type SpanRow = [name: string, at: number, ms: number, depth: number, section: number];
export interface Recording {
  app: 'eclipse-profil'; v: 1; id: string; name: string; /** ms seit 1970 */ at: number; place: string; /** Szene zum Wiederholen */ start: unknown; seconds: number;
  device: { gpu: string; cores: number; dpr: number; width: number; height: number; browser: string }; setup: { tier: string; auto: boolean; pixelRatio: number; gpuTimer: string }; limits: Limits; keys: ColumnKey[]; /** je Spalte eine Liste */ frames: number[][]; hitches: Hitch[]; /** Verlauf innerhalb der ruckelnden Bilder */ spans: Record<number, SpanRow[]>; notes: { t: number; text: string }[];
}
export function framesOf(r: Recording): Frames { const at = new Map(r.keys.map((k, i) => [k, i])), n = r.frames[0]?.length ?? 0; return { first: 0, end: n, get: (k, i) => { const c = at.get(k), v = c === undefined ? null : r.frames[c]![i]; return v === null || v === undefined ? NaN : v; } }; }
/** Prüft eine geladene Datei; ein verständlicher Fehler statt eines leeren Diagramms */
export function readRecording(raw: unknown): Recording {
  const r = raw as Partial<Recording> | null; if (!r || typeof r !== 'object' || r.app !== 'eclipse-profil') throw new Error('Das ist keine Leistungsaufnahme.'); if (r.v !== 1) throw new Error('Diese Aufnahme stammt aus einer anderen Fassung des Editors.');
  const n = r.frames?.[0]?.length; if (!Array.isArray(r.keys) || !Array.isArray(r.frames) || r.keys.length !== r.frames.length || !n || r.frames.some((c) => !Array.isArray(c) || c.length !== n) || !r.keys.includes('gap') || !r.keys.includes('t')) throw new Error('Die Aufnahme ist beschädigt.'); return { ...(r as Recording), hitches: r.hitches ?? [], spans: r.spans ?? {}, notes: r.notes ?? [], limits: { ...DEFAULT_LIMITS, ...r.limits } };
}
/** Tabelle für Excel: Semikolon und Dezimalkomma wie in deutschen Tabellen üblich */
export function toCsv(f: Frames, keys: readonly ColumnKey[] = COLUMNS): string { const cell = (v: number) => (Number.isFinite(v) ? String(Math.round(v * 1000) / 1000).replace('.', ',') : ''), out = [['Bild', ...keys.map((k) => `${k}${unitOf(k) ? ` (${unitOf(k)})` : ''}`)].join(';')]; for (let i = f.first; i < f.end; i++) out.push([i - f.first, ...keys.map((k) => cell(f.get(k, i)))].join(';')); return `\ufeff${out.join('\r\n')}\r\n`; }

// ------------------------------------------------------------ Vergleich
export interface CompareRow { label: string; unit: string; a: number; b: number; /** Änderung in Prozent, positiv = mehr */ change: number; /** 1 = besser, -1 = schlechter, 0 = gleich oder nicht zu werten */ verdict: 1 | 0 | -1 }
/** Unter dieser Änderung (Anteil) gilt es als Messrauschen */ const NOISE = 0.04;
export function compare(a: Summary, b: Summary): CompareRow[] {
  const row = (label: string, unit: string, x: number, y: number, good: 'less' | 'more' | 'none' = 'less', least = 0): CompareRow => { const change = x ? ((y - x) / Math.abs(x)) * 100 : y ? Infinity : 0, noise = !Number.isFinite(x) || !Number.isFinite(y) || good === 'none' || Math.abs(y - x) <= least || Math.abs(change) < NOISE * 100; return { label, unit, a: x, b: y, change, verdict: noise ? 0 : (y < x) === (good === 'less') ? 1 : -1 }; };
  return [row('Bilder je Sekunde', '', a.fps.avg, b.fps.avg, 'more'), row('1-%-Tief', 'Bilder/s', a.fps.low1, b.fps.low1, 'more'), row('Bildzeit, Mitte', 'ms', a.gap.p50, b.gap.p50), row('Bildzeit, 99 %', 'ms', a.gap.p99, b.gap.p99), row('Ruckler je Minute', '', (a.hitches / Math.max(1, a.seconds)) * 60, (b.hitches / Math.max(1, b.seconds)) * 60, 'less', 1), row('Rechenzeit Spiel', 'ms', a.game.avg, b.game.avg, 'less', 0.05), row('Grafikzeit', 'ms', a.gpu, b.gpu, 'less', 0.05), row('Zeichenaufrufe', '', a.calls.avg, b.calls.avg), row('Dreiecke', '', a.tris.avg, b.tris.avg), row('JS-Speicher, höchster', 'MB', a.heap.max, b.heap.max, 'less', 2), ...SECTIONS.map((s) => row(s.label, 'ms', a.sections[s.key].avg, b.sections[s.key].avg, s.key === 'editor' ? 'none' : 'less', 0.05))];
}

// ------------------------------------------------------------ Befund
export interface Finding { tone: 'good' | 'warn' | 'bad' | 'info'; text: string; /** Was als Nächstes hilft */ hint?: string }
const de = (v: number, d = 1) => v.toFixed(d).replace('.', ',');
/** Sagt in einem Satz, was das Bild bremst. Nur aus gemessenen Werten; was nicht zu messen ist, wird so benannt. */
export function diagnose(s: Summary, o: { gpu: boolean; limits: Limits }): Finding[] {
  if (s.frames < 20) return [{ tone: 'info', text: 'Es sind noch zu wenige Bilder gemessen.' }]; const out: Finding[] = [], g = s.gap.avg, top = SECTIONS.filter((x) => x.key !== 'editor').map((x) => ({ ...x, ms: s.sections[x.key].avg })).sort((a, b) => b.ms - a.ms)[0]!;
  if (s.gap.p50 <= 17.6) out.push({ tone: 'good', text: `Flüssig: Die Hälfte aller Bilder steht höchstens ${de(s.gap.p50)} ms.` });
  else if (s.game.avg > g * 0.55) out.push({ tone: 'bad', text: `Das Spiel rechnet zu lange: ${de(s.game.avg)} von ${de(g)} ms je Bild.`, hint: `Größter Posten ist „${top.label}“ mit ${de(top.ms)} ms.` });
  else if (o.gpu && s.gpu > g * 0.55) out.push({ tone: 'bad', text: `Die Grafikkarte bremst: ${de(s.gpu)} von ${de(g)} ms je Bild.`, hint: 'Unter „Szene“ stehen die teuersten Objekte, unter „Stufen“ der Vergleich der Qualitätsstufen.' });
  else if (s.editor > g * 0.25) out.push({ tone: 'warn', text: `Vor allem der Editor kostet Zeit: ${de(s.editor)} von ${de(g)} ms je Bild. Im Spiel fällt das weg.`, hint: 'Schließe Fenster, die du gerade nicht brauchst.' });
  else out.push({ tone: 'warn', text: `Das Spiel ist nach ${de(s.game.avg)} ms fertig, das Bild steht aber ${de(g)} ms.`, hint: o.gpu ? 'Der Rest geht an Browser, Anzeigetakt oder andere Programme.' : 'Der Rest geht an Grafikkarte, Browser oder Anzeigetakt. Die Grafikkarte lässt sich in diesem Browser nicht einzeln messen.' });
  if (s.editor > g * 0.15 && !out.some((x) => x.text.startsWith('Vor allem'))) out.push({ tone: 'info', text: `Der Editor selbst braucht ${de(s.editor)} ms je Bild. Ohne ihn wäre das Spiel schneller.` });
  if (s.over.calls > 0.05) out.push({ tone: 'warn', text: `Zu viele Zeichenaufrufe in ${Math.round(s.over.calls * 100)} % der Bilder: bis ${Math.round(s.calls.max)}, erlaubt sind ${o.limits.calls}.`, hint: 'Unter „Szene“ siehst du, welche Objekte sie verursachen.' });
  if (s.over.tris > 0.05) out.push({ tone: 'warn', text: `Zu viele Dreiecke in ${Math.round(s.over.tris * 100)} % der Bilder: bis ${Math.round(s.tris.max / 1000)}k, erlaubt sind ${Math.round(o.limits.tris / 1000)}k.`, hint: 'Unter „Szene“ siehst du, welche Objekte sie verursachen.' });
  if (s.hitches) out.push({ tone: s.hitches / Math.max(1, s.seconds) > 0.2 ? 'warn' : 'info', text: `${s.hitches} Ruckler in ${Math.round(s.seconds)} s.`, hint: 'Unter „Ruckler“ steht zu jedem, was in diesem Bild geschah.' });
  if (s.heap.to - s.heap.from > 60 && s.seconds > 60) out.push({ tone: 'warn', text: `Der Speicher wächst: ${Math.round(s.heap.to - s.heap.from)} MB in ${Math.round(s.seconds)} s.` }); return out;
}
