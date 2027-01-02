import './packs.all';
import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { cutAbove, cutBelow, hiddenSides, rim, ScrollEdges } from '../src/ui/core/edges';
import { Renderer } from '../src/render/Renderer';
import { qualityFor } from '../src/render/quality';
import { canScroll, pickInDirection } from '../src/ui/core/focusnav';
import { Calm, slipped } from '../src/ui/core/guard';
import { nbsp as tie } from '../src/ui/core/format';

const N = '\u00a0', tap = (x: number, y: number) => ({ x, y, key: false }), key = { x: 0, y: 0, key: true };

describe('Geschützte Leerzeichen', () => {
  it('bindet Zahl und Einheit', () => { expect(tie('130 % Eisschaden, 4 s lang, 4,5 m weit')).toBe(`130${N}% Eisschaden, 4${N}s lang, 4,5${N}m weit`); });
  it('bindet Zahl und Hauptwort, Level und Zahl', () => { expect(tie('3 Schläge ab Level 5')).toBe(`3${N}Schläge ab Level${N}5`); expect(tie('je 2 Stufe 3')).toBe(`je 2${N}Stufe${N}3`); });
  it('lässt eine Zahl am Satzende nicht allein', () => { expect(tie('Würfe übrig: 3.')).toBe(`Würfe übrig:${N}3.`); expect(tie('Boden: 130 % mehr')).toBe(`Boden: 130${N}% mehr`); });
  it('fasst übrigen Text nicht an und ist wiederholbar', () => { for (const t of ['alle 3 nahen Gegner', 'nach 5 sehr langen Tagen', 'um 12. Danach', '']) expect(tie(t)).toBe(t); const once = tie('Level 5: 30 % in 2 s'); expect(tie(once)).toBe(once); });
});

describe('Ruhe nach einer Aktion', () => {
  it('hält nur dieselbe Stelle zurück', () => { const c = new Calm(); c.start(1000, tap(700, 340)); c.seen(1030); expect(c.blocks(1250, tap(706, 332))).toBe(true); expect(c.blocks(1250, tap(780, 20))).toBe(false); expect(c.blocks(1390, tap(706, 332))).toBe(false); });
  it('wartet auf das Bild, aber nicht ewig', () => { const c = new Calm(); c.start(0, tap(10, 10)); expect(c.blocks(700, tap(10, 10))).toBe(true); expect(c.blocks(950, tap(10, 10))).toBe(false); c.seen(600); expect(c.blocks(800, tap(10, 10))).toBe(true); expect(c.blocks(830, tap(10, 10))).toBe(false); });
  it('trennt Tasten von Fingern und ruht ohne Auslöser nicht', () => { const c = new Calm(); c.start(0, key); expect(c.blocks(100, key)).toBe(true); expect(c.blocks(100, tap(0, 0))).toBe(false); c.start(0, null); expect(c.blocks(100, key)).toBe(false); });
});

describe('Doppeltipp in Listen', () => {
  const tip = (x: number, y: number, t: number, id: string) => ({ x, y, t, id });
  it('gilt nie der Zeile, die nachrückt', () => { expect(slipped(tip(600, 100, 1000, 'ask-p41'), tip(604, 103, 1090, 'ask-p42'))).toBe(true); expect(slipped(tip(600, 100, 1000, 'ask-p41'), tip(604, 103, 1330, 'ask-p42'))).toBe(true); });
  it('lässt denselben Knopf, spätere und entfernte Tipps durch', () => { const a = tip(600, 100, 1000, 'ask-p41'); expect(slipped(a, tip(600, 100, 1090, 'ask-p41'))).toBe(false); expect(slipped(a, tip(600, 100, 1500, 'ask-p42'))).toBe(false); expect(slipped(a, tip(600, 150, 1090, 'ask-p42'))).toBe(false); expect(slipped(null, a)).toBe(false); });
});

describe('Rollkanten', () => {
  const box = (o: object) => ({ scrollTop: 0, scrollLeft: 0, scrollHeight: 100, scrollWidth: 100, clientHeight: 100, clientWidth: 100, ...o });
  it('meldet verdeckte Seiten', () => { expect(hiddenSides(box({}))).toBe(0); expect(hiddenSides(box({ scrollHeight: 300 }))).toBe(2); expect(hiddenSides(box({ scrollHeight: 300, scrollTop: 80 }))).toBe(3); expect(hiddenSides(box({ scrollHeight: 300, scrollTop: 200 }))).toBe(1); expect(hiddenSides(box({ scrollWidth: 180, scrollLeft: 40 }))).toBe(12); });
  it('übersieht Rundungsreste', () => { expect(hiddenSides(box({ scrollHeight: 103, scrollWidth: 104 }))).toBe(0); });
  it('zählt den leeren Innenrand unten nicht als verdeckt', () => { const b = box({ scrollHeight: 300, scrollTop: 188 }); expect(hiddenSides(b)).toBe(3); expect(hiddenSides(b, 11)).toBe(1); expect(hiddenSides(box({ scrollHeight: 300 }), 11)).toBe(2); });
  it('schneidet unten nie durch eine Zeile, sonst blendet es weich aus', () => {
    const lines = (h: number, from: number, n: number) => Array.from({ length: n }, (_, i) => ({ top: from + i * h, bottom: from + i * h + h })), at = (l: { top: number; bottom: number }[]) => (y: number) => l.filter((q) => q.top < y && q.bottom > y);
    for (let y = 100; y < 140; y++) { const l = lines(20, 0, 20), c = cutAbove(y, 48, at(l))!; expect(c).toBeLessThanOrEqual(y); expect(y - c).toBeLessThan(21); expect(l.every((q) => q.bottom - 2.8 <= c || q.top + 2.8 >= c)).toBe(true); }
    expect(cutAbove(100, 48, () => [])).toBe(100); expect(cutAbove(100, 40, (y) => [{ top: y - 10, bottom: y + 10 }])).toBeNull();
  });
  it('lässt vom nächsten Kasten keinen Splitter stehen', () => {
    for (let y = 101; y < 108; y++) { expect(cutAbove(y, 48, () => [rim(100, 'top')])!).toBeLessThan(100); expect(cutBelow(200 - y, 48, () => [rim(100, 'bottom')])!).toBeGreaterThan(100); }
    expect(cutAbove(120, 48, () => [rim(100, 'top')])).toBe(120); // genug vom Kasten zu sehen
  });
  it('Ersatzwerte greifen: keine Variable mit Ersatzwert ist schon global belegt', () => {
    // `var(--cut,1.1rem)` der Rollkante traf auf das globale `--cut` der Knöpfe (ein Vieleck): Ohne eigenen Schnitt war die ganze Maske ungültig
    const css = globSync('src/ui/**/*.css').map((f) => [f, readFileSync(f, 'utf8')] as const), global = new Set(css.flatMap(([, c]) => [...c.matchAll(/:root[^{}]*\{([^}]*)\}/g)].flatMap((m) => [...m[1]!.matchAll(/(--[\w-]+)\s*:/g)].map((v) => v[1]!))));
    expect(global.has('--cut')).toBe(true); const dead = css.filter(([f]) => !f.endsWith('film.css') /* läuft auch ohne die Oberfläche */).flatMap(([f, c]) => [...c.matchAll(/var\((--[\w-]+)\s*,/g)].filter((m) => global.has(m[1]!)).map((m) => `${f}: ${m[1]}`)); expect(dead).toEqual([]);
    const own = /const CUTS = \[([^\]]*)\]/.exec(readFileSync('src/ui/core/edges.ts', 'utf8'))![1]!.match(/--[\w-]+/g)!, base = readFileSync('src/ui/styles/base.css', 'utf8'); expect(own.length).toBe(4); for (const v of own) expect(base).toContain(`var(${v},`);
  });
  it('an der Goldlinie schimmert nichts durch: Rahmen und Maske nehmen dasselbe gerundete Maß, in Rastern ist die Maske nie dicker', () => {
    const set: [string, string][] = [], node = () => ({ style: { cssText: '', setProperty: (k: string, v: string) => void set.push([k, v]) }, append() {}, remove() {}, getBoundingClientRect: () => ({ bottom: 0 }), addEventListener() {} });
    vi.stubGlobal('document', { createElement: node }); vi.stubGlobal('MutationObserver', class { observe() {} }); vi.stubGlobal('ResizeObserver', class { observe() {} }); vi.stubGlobal('getComputedStyle', () => ({ borderTopWidth: '1.333px' }));
    try { new ScrollEdges(node() as never); expect(set.filter(([k]) => k === '--lw')).toEqual([['--lw', ''], ['--lw', '1.343px']] /* unverändert zurückgeschrieben, rundeten Browser bei 150 % noch einmal ab, auf einen Bildpunkt */); } finally { vi.unstubAllGlobals(); }
    const base = readFileSync('src/ui/styles/base.css', 'utf8'); /* ohne -1px bleibt in Firefox an den Kanten ein Haarstrich */ const shadows = [...base.matchAll(/inset [^;{}]*?var\(--(?:lus|lds|ll|lr)\)[^;{}]*?var\(--edge-hi\)/g)].map((m) => m[0]); expect(shadows.length).toBe(6); for (const x of shadows) expect(x).toContain(' -1px var(--edge-hi)'); expect(base).toContain('.ov-d.ov-raster{--ld:max(1px,var(--lw) - .5px)}'); expect(base).toContain('.ov-u.ov-rand:not(.ov-raster){--lu:3px}.ov-d.ov-rand:not(.ov-raster){--ld:3px}');
  });
  it('kennt das Ende', () => { const s = { scrollTop: 0, scrollHeight: 300, clientHeight: 100 }; expect(canScroll(s, 1)).toBe(true); expect(canScroll(s, -1)).toBe(false); expect(canScroll({ ...s, scrollTop: 200 }, 1)).toBe(false); });
});

describe('Fokus in einer Richtung', () => {
  const r = (x: number, y: number) => ({ x, y, width: 40, height: 20 }) as DOMRect;
  it('nimmt das nächste in der Spur', () => { const list = [r(0, 40), r(200, 30), r(0, 90)].map((q, i) => ({ r: q, i })); expect(pickInDirection(r(0, 0), list, 0, 1)).toBe(0); expect(pickInDirection(r(0, 0), list, 0, -1)).toBe(-1); expect(pickInDirection(r(0, 30), list, 1, 0)).toBe(1); });
});

describe('Fenster öffnen ohne erzwungenes Layout', () => {
  it('Rollbereiche: erst alle Maße lesen, dann schreiben', () => {
    const log: string[] = []; let fire: (l: { target: unknown }[]) => void = () => {};
    const bare = () => ({ style: { cssText: '', setProperty() {} }, append() {}, remove() {}, getBoundingClientRect: () => ({ bottom: 0 }), addEventListener() {} });
    const area = (n: number) => { const on = new Set<string>(); return { isConnected: true, matches: () => false, scrollTop: 0, scrollLeft: 0, scrollWidth: 10, clientWidth: 10, clientHeight: 100, get scrollHeight() { log.push('lesen'); return 100 + n * 100; }, style: { setProperty: () => log.push('schreiben') }, classList: { contains: (c: string) => on.has(c), toggle: (c: string, v: boolean) => { log.push('schreiben'); if (v) on.add(c); else on.delete(c); } }, on }; };
    vi.stubGlobal('document', { createElement: bare }); vi.stubGlobal('MutationObserver', class { observe() {} }); vi.stubGlobal('ResizeObserver', class { constructor(f: typeof fire) { fire = f; } observe() {} unobserve() {} });
    vi.stubGlobal('getComputedStyle', () => { log.push('lesen'); return { display: 'flex', rowGap: '8px', paddingBottom: '4px', paddingLeft: '0px', paddingRight: '0px' }; });
    try { new ScrollEdges(bare() as never); log.length = 0; /* der Aufbau misst einmal seinen Rahmen */ const list = [0, 1, 2].map(area); fire(list.map((target) => ({ target }))); expect(list.map((e) => e.on.has('ov-d'))).toEqual([false, true, true]); expect(log.filter((x) => x === 'lesen').length).toBe(6); expect(log.lastIndexOf('lesen')).toBeLessThan(log.indexOf('schreiben')); } finally { vi.unstubAllGlobals(); }
  });
  it('Renderer: Ruhe hinter einem Fenster misst die Leinwand nicht neu', () => {
    let reads = 0; const canvas = { get clientWidth() { reads++; return 393; }, get clientHeight() { reads++; return 760; } }, gov = { scale: 1, min: 0, still() {} };
    const r = Object.assign(Object.create(Renderer.prototype), { w: 0, h: 0, sized: '', face: '', backSpec: null, q: qualityFor('low'), gov, rig: { touch: false, resize() {} }, perf: {}, post: null, gl: { domElement: canvas, getPixelRatio: () => 1, setPixelRatio() {}, setSize() {} } }) as Renderer;
    vi.stubGlobal('ResizeObserver', class {}); vi.stubGlobal('matchMedia', () => ({ matches: true })); vi.stubGlobal('devicePixelRatio', 3);
    try { r.resize(); expect(reads).toBe(2); r.calm(true); r.calm(false); expect(reads).toBe(2); r.resize(); expect(reads).toBe(4); } finally { vi.unstubAllGlobals(); }
  });
  it('Zierrahmen: kein durchsichtiger Rand unter einem Randbild, WebKit lässt es sonst weg', () => {
    const rules = globSync('src/ui/**/*.css').flatMap((f) => readFileSync(f, 'utf8').split('}')).filter((r) => /border-image:var/.test(r));
    expect(rules.length).toBeGreaterThan(3); for (const r of rules) { expect(r).toContain('border:var(--edge-frame)'); }
    expect(readFileSync('src/ui/styles/base.css', 'utf8')).toMatch(/--edge-frame:28px solid rgb\(0 0 0\/\.01\)/);
    // Safari lädt Randbilder erst bei Gebrauch: Das erste Fenster stünde sonst einen Augenblick ohne Rahmen da
    const base = readFileSync('src/ui/styles/base.css', 'utf8'), warm = /\.frames,[^@]*?frame-paper\)\}/.exec(base)?.[0] ?? ''; expect(readFileSync('src/ui/UI.ts', 'utf8')).toContain("h('i.frames'"); for (const r of rules) expect(warm).toContain(/--frame-\w+/.exec(r)![0]);
  });
  it('Rückfrage: rollt und wird darum nicht mit clip-path beschnitten, WebKit ließe den Rahmen weg', () => {
    const rules = globSync('src/ui/**/*.css').flatMap((f) => readFileSync(f, 'utf8').replace(/\/\*[^]*?\*\//g, '').split('}')).filter((r) => /\.ask(\.\w+)?\s*\{/.test(r)); expect(rules.some((r) => /overflow-y:auto/.test(r))).toBe(true); for (const r of rules) expect(r).not.toContain('clip-path');
  });
});

describe('Doppelte Linien', () => {
  // Zwei Linien und die Lücke brauchen je einen ganzen Punkt: Darunter und bei 4 px zeichnet Safari etwas anderes als Chromium
  it('sind überall genau 3 px breit', () => {
    const wrong: string[] = []; let n = 0;
    for (const f of globSync('src/ui/**/*.css')) for (const [rule] of readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/[^{}]*\{[^{}]*\bdouble\b[^{}]*\}/g)) {
      const doubles = rule.match(/\bdouble\b/g)!.length, exact = (rule.match(/\b3px double\b/g)?.length ?? 0) + (/border-(\w+)-width:3px[^}]*border-\1-style:double/.test(rule) ? 1 : 0); n += doubles; if (doubles !== exact) wrong.push(`${f}: ${rule.trim().slice(0, 120)}`);
    }
    expect(n).toBeGreaterThan(4); expect(wrong).toEqual([]);
  });
});
it('die Spalte der Funde hat nie Ober- und Unterkante zugleich: Dazwischen schrumpften die Karten unter ihre Schrift', () => {
  const rules = globSync('src/ui/**/*.css').flatMap((f) => [...readFileSync(f, 'utf8').replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]*)\{([^{}]*)\}/g)]).filter((m) => m[1]!.split(',').some((x) => x.trim().endsWith('.feed')) && /position:(absolute|fixed)/.test(m[2]!) && /top:/.test(m[2]!));
  expect(rules.length).toBeGreaterThan(2); for (const m of rules) expect(m[2], m[1]).toMatch(/bottom:auto/);
});
