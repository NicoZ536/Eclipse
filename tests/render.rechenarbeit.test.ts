import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createWorldUniforms, sightPattern, worldMaterial, WORLD_GLSL } from '../src/render/core/world';
import { FRAG as GROUND, PAINT } from '../src/render/environment/ground';
import { PRINTED_GLSL } from '../src/render/environment/groundPrint';
import { FINAL } from '../src/render/post';

/** Zahl aus dem Shadertext: So prüft der Test die Schwelle, die wirklich dasteht */
const num = (src: string, at: RegExp) => { const m = at.exec(src); expect(m, String(at)).not.toBeNull(); return +m![1]!; };
const step = (e: number, x: number) => (x < e ? 0 : 1), smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const world = () => { const m = worldMaterial(createWorldUniforms(), { value: 2 }), l = THREE.ShaderLib.lambert!, s = { uniforms: {}, vertexShader: l.vertexShader, fragmentShader: l.fragmentShader }; m.onBeforeCompile(s as never, null as never); return s.fragmentShader; };

/** Linie und Goldrand des Schlussbilds, wie der Shader sie ohne die Abkürzung rechnet */
function contour(z: number, n: number[], f: number[], sun: number, stand: number) {
  const back = [1, 0, 3, 2], j = n.map((v, i) => (v - z) * (1 - step(Math.abs(2 * v - z - f[i]!), 0.3 * (z - f[i]!)) * step(0.02 * z, z - f[i]!) * step(n[back[i]!]! - z, 0.5 * (z - v))));
  const mid = [0, 2].map((i) => { const dn = Math.abs(n[i]! - n[i + 1]!), wide = Math.abs(f[i]! - f[i + 1]!); return Math.max(2 * dn - wide, 0) * step(wide, 1.5 * dn) * step(Math.abs(n[i]! + n[i + 1]! - 2 * z), 0.5 * dn); });
  const lap = Math.max(Math.abs(j[0]! + j[1]!), Math.abs(j[2]! + j[3]!), ...mid) * stand, line = Math.max(smooth(0.006, 0.022, lap / z), smooth(0.9, 1.6, Math.max(...f) - z)); return { line, gold: sun > 0.36 ? 1 - line : 0 };
}

/** Was die Kontur aus einem Feld von Entfernungen macht, samt der Regel für einzelne Treffer; die Zahlen dafür stehen im Shader */
function inked(at: (x: number, y: number) => number, x: number, y: number): number {
  const least = num(FINAL, /float least=([\d.]+)\*z/) * at(x, y), half = num(FINAL, /lim=([\d.]+)\*abs\(v-z\)/), wide = num(FINAL, /if\(top-z>([\d.]+)\)\{/), alone = num(FINAL, /return c<([\d.]+); \}/); expect(FINAL).toContain('float far=lone?0.:');
  const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, z = at(x, y), ring = (r: number) => ways.map(([a, b]) => at(x + r * a, y + r * b)), n = ring(1), f = ring(2), high = Math.max(...n), low = Math.min(...n), skin = high - z > z - low ? high : low;
  const solo = (i: number, j: number, v: number, w: number) => { let c = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && Math.sign(v - w) * (at(i + a, j + b) - w) >= half * Math.abs(v - w)) c++; return c < alone; };
  if (Math.abs(skin - z) > least && solo(x, y, z, skin)) return 0; const prick = (i: number, r: number, v: number, on: number) => Math.abs(v - z) > least && Math.sign(v - z) * (on - z) < 0.5 * Math.abs(v - z) && solo(x + r * ways[i]![0], y + r * ways[i]![1], v, z);
  return contour(z, n.map((v, i) => (prick(i, 1, v, f[i]!) ? z : v)), f.map((v, i) => (Math.max(...f) - z > wide && v - z > wide && prick(i, 2, v, n[i]!) ? z : v)), 0, 1).line;
}
/** Zahl der Punkte mit Linie im Umkreis, mit der Regel und ohne */
const count = (line: (x: number, y: number) => number) => { let c = 0; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (line(x, y) > 0) c++; return c; };
const drawn = (at: (x: number, y: number) => number) => count((x, y) => inked(at, x, y)), plain = (at: (x: number, y: number) => number) => count((x, y) => { const W = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const; return contour(at(x, y), W.map(([a, b]) => at(x + a, y + b)), W.map(([a, b]) => at(x + 2 * a, y + 2 * b)), 0, 1).line; });

describe('Kontur: Ein einzelner Treffer zwischen zwei Bildpunkten blitzt beim Gehen nicht auf', () => {
  it('Ein Punkt davor oder dahinter trägt keine Linie, zwei höchstens an ihren Enden', () => { for (const d of [-3, -1, -0.5, 0.5, 0.8, 1.5, 6]) for (const slope of [0, 0.02]) for (const long of [1, 2]) { const at = (x: number, y: number) => 20 + slope * y + (x === 0 && y >= 0 && y < long ? d : 0); expect(plain(at), `${d} ${slope} ${long}`).toBeGreaterThan(3); expect(drawn(at), `${d} ${slope} ${long}`).toBeLessThanOrEqual(long === 1 ? 0 : d > 0.9 ? 4 : 2); } });
  it('Fugen, Kanten, Ecken und Halme behalten ihre Linie Punkt für Punkt', () => {
    const shapes: ((x: number, y: number) => number)[] = [(x) => (x ? 20 : 20.6), (x) => (x ? 20 : 24), (x) => (x < 0 ? 20 : 20.6), (x) => (x < 0 ? 20 : 24), (x) => (x ? 20 : 19), (x, y) => (x >= 0 && y >= 0 ? 19 : 20), (x) => (x < 0 || x > 1 ? 20 : 21), (x, y) => (x === y ? 19 : 20)];
    for (const at of shapes) { expect(plain(at)).toBeGreaterThan(6); expect(drawn(at)).toBe(plain(at)); }
  });
});

describe('Abkürzungen in den Shadern lassen nur aus, was null ergibt', () => {
  it('Schlussbild: Die Vorfrage nach den vier geraden Nachbarn lässt keinen einzelnen Treffer aus', () => {
    const share = num(FINAL, /step\(vec4\((\.\d+)\*most\),gap\)/), of = num(FINAL, /gap\),vec4\(1\.\)\)>([\d.]+)\)/), half = num(FINAL, /lim=([\d.]+)\*abs\(v-z\)/); let seed = 5, alone = 0, skipped = 0; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let k = 0; k < 200000; k++) {
      /* meist zwei Flächen mit etwas Rauschen, damit Einzelne oft genug vorkommen */ const z = 20, d = (rnd() - 0.5) * 8, n = Array.from({ length: 8 }, () => z + (rnd() < 0.85 ? d * (0.6 + 0.4 * rnd()) : d * rnd() * 0.6 * (rnd() < 0.5 ? -1 : 1))), cross = n.slice(0, 4), gap = cross.map((v) => Math.abs(v - z)), most = Math.max(...gap);
      const high = Math.max(...cross), low = Math.min(...cross), skin = high - z > z - low ? high : low, lone = n.filter((v) => Math.sign(z - skin) * (v - skin) >= half * Math.abs(z - skin)).length < 1.5, asked = gap.filter((g) => g >= share * most).length > of;
      if (lone) { alone++; expect(asked, n.join()).toBe(true); } else if (!asked) skipped++;
    }
    expect(alone).toBeGreaterThan(20000); expect(skipped).toBeGreaterThan(1000);
  });
  it('Schlussbild: Auf ruhiger Fläche stünde weder Linie noch Goldrand', () => {
    expect(FINAL).toContain('most=max(max(gap.x,gap.y),max(gap.z,gap.w))');
    const lap = /if\(([\d.]+)\*most\*stand>([\d.]+)\*z\|\|top-z>([\d.]+)\|\|sun-z>([\d.]+)\|\|sight\)/.exec(FINAL)!.slice(1).map(Number) as [number, number, number, number]; let quiet = 0, seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 60000; i++) {
      const z = 4 + rnd() * 60, stand = 0.6 + rnd(), wild = 10 ** (rnd() * 4 - 3.5), near = () => z + (rnd() - 0.5) * wild, n = [near(), near(), near(), near()], f = [near(), near(), near(), near()], sun = (rnd() - 0.5) * wild, gap = Math.max(...n.map((v) => Math.abs(v - z)));
      if (lap[0] * gap * stand > lap[1] * z || Math.max(...f) - z > lap[2] || sun > lap[3]) continue; quiet++; expect(contour(z, n, f, sun, stand)).toEqual({ line: 0, gold: 0 });
    }
    expect(quiet).toBeGreaterThan(5000); expect(quiet).toBeLessThan(59000);
  });
  it('Schlussbild: Der erste Blick übersieht weder Stufe noch Halm noch geglättete Kante', () => {
    const cut = /near=max\(max\(bend\.x,bend\.y\),max\(tilt\.x,tilt\.y\)\)\*stand>([.\d]+)\*z\|\|mean\(o,-3\.5,3\.5\)-z>([.\d]+)/.exec(FINAL)!.slice(1).map(Number) as [number, number]; let seed = 11, lines = 0, quiet = 0, missed = 0; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 60000; i++) {
      // Nachbarn im Abstand 1 und 2 nach rechts, links, oben, unten: eine Schräge, dazu je Richtung nichts, eine bleibende Stufe oder ein Halm von einem Punkt Breite
      const z = 15 + rnd() * 30, sx = (rnd() - 0.5) * 0.001 * z, sy = (rnd() - 0.5) * 0.001 * z, slope = [sx, -sx, sy, -sy], size = 10 ** (rnd() * 2.5 - 2), n: number[] = [], f: number[] = []; let mid = rnd() < 0.25 ? size : 0;
      for (const s of slope) { const kind = rnd(), d = rnd() < 0.5 ? -size : size; n.push(z + s + (kind < 0.12 ? d : kind < 0.2 ? d : 0)); f.push(z + 2 * s + (kind < 0.12 ? d : 0)); }
      if (mid) { for (const [k, v] of [[0, mid], [1, -mid]] as const) { n[k] = z + slope[k]! + v; f[k] = z + 2 * slope[k]! + v; } mid = 0; }
      const { line } = contour(z, n, f, 0, 1), m = n.map((v, k) => (v + f[k]!) / 2), bend = Math.max(Math.abs(m[0]! + m[1]! - 2 * z), Math.abs(m[2]! + m[3]! - 2 * z)), tilt = Math.max(Math.abs(m[0]! - m[1]!), Math.abs(m[2]! - m[3]!)), near = Math.max(bend, tilt) > cut[0] * z;
      if (line > 0) { lines++; if (!near) { missed++; /* nur gegenläufige Zacken von einem Punkt Breite und weniger als einem halben Hundertstel der Entfernung heben sich im Mittel auf */ expect(size).toBeLessThan(0.005 * z); } } else if (!near) quiet++;
    }
    expect(lines).toBeGreaterThan(5000); expect(missed / lines).toBeLessThan(0.003); expect(quiet).toBeGreaterThan(5000); expect(cut[1]).toBeLessThanOrEqual(0.18); // der Goldrand beginnt bei .36 in der Mitte zweier Punkte
  });
  it('Schlussbild: Die Vignette beginnt erst außerhalb der ausgelassenen Fläche', () => { const r = num(FINAL, /if\(r>([\d.]+)\)/), from = num(FINAL, /v=smoothstep\(([\d.]+),1\.,sqrt\(r\)/), k = num(FINAL, /sqrt\(r\)\*([\d.]+)\)/); expect(Math.sqrt(r) * k).toBeLessThanOrEqual(from); expect(Math.sqrt(r) * k).toBeGreaterThan(from - 0.001); });
  it('Glanz: Neben dem Glanzpunkt ist er null', () => { const s = world(), cut = num(s, /nh\*nh>([\d.]+)\*hh/), from = num(s, /smoothstep\(([\d.]+),\.55,pow\(nh/); expect(Math.sqrt(cut) ** 30).toBeLessThanOrEqual(from); });
  it('Boden: Fels, Lichtsicheln, Siegel und Wasser beginnen erst jenseits ihrer Schranke', () => {
    expect(num(GROUND, /if\(wNor\.y<([\d.]+)\)/)).toBe(num(GROUND, /steep=smoothstep\(([\d.]+),/)); expect(GROUND).toMatch(/dot\(cf,cf\)<cs\*cs\)\{[^}]*cr=smoothstep\(cs,cs-\.05,length\(cf\)\)/);
    // Schranke mit Ableitungen darin: Sie muss weiter reichen als die Prüfung, die danach entscheidet
    expect(Math.sqrt(num(GROUND, /if\(rr<R\*R\*([\d.]+)\+/))).toBeGreaterThan(num(GROUND, /if\(r<R\*([\d.]+)\)/)); expect(num(GROUND, /if\(wd>(-[\d.]+)\)\{ (?:\/\*[^*]*\*\/ )?float px/)).toBeLessThanOrEqual(num(GROUND, /qg=min[^;]*; if\(wd>(-[\d.]+)\)/) - 0.2);
  });
  it('Boden: Die erste Bodenart lesen alle Bildpunkte gemeinsam', () => {
    // In einem Zweig hätten benachbarte Punkte an Artgrenzen keine gültige Verkleinerungsstufe. Chromium zeigt den Fehler nicht, WebKit schon
    const at = PAINT.indexOf('layer('), before = PAINT.slice(0, at), count = (c: string) => before.split(c).length; expect(PAINT.slice(at - 5, at)).toBe('GS S='); expect(count('{')).toBe(count('}')); expect(PAINT.split('layer(').length - 1).toBe(2);
    // Ob ein Punkt malt oder den Vorabdruck liest, entscheidet die ganze Gruppe; jeder Zugriff darin nennt Stufe oder Ableitungen
    expect(GROUND.split(PAINT).length).toBe(2); expect(GROUND.split(PAINT).join('')).not.toContain('layer('); expect(PAINT).not.toMatch(/texture2D\((?!uDetail,suv)|\btexture\(|fwidth|dFd[xy]/); expect(PRINTED_GLSL).toContain('F.ready=off+fwidth(off)<=0.');
  });
  it('Sichtfenster: Neben dem Fenster bleibt die Fläche voll', () => {
    const p = sightPattern(true), wave = [...p.matchAll(/([+=]|n\+=)(\.\d+)\*sin\((?:p|c|al)[.*]/g)].slice(-4).reduce((n, m) => n + +m[2]!, 0), rim = num(p, /m=w\.y\*smoothstep\((-\.\d+),/); expect(wave).toBeGreaterThan(0.3); expect(num(p, /if\(w\.x<(-[\d.]+)\)/)).toBeLessThan(rim - wave - 0.1);
  });
  it('Dunst: Vor seiner Grenze wird nichts gemischt', () => { expect(WORLD_GLSL).toContain('if(q<=uFogP.x*uFogP.x) return 0.;'); expect(WORLD_GLSL).toContain('if(h>0.) c=mix(c,uFogCol'); });
  it('die eigenen Lampen des Weltstoffs passen zu denen von Three.js', () => {
    const s = world(), fields = [...THREE.ShaderChunk.lights_lambert_fragment.matchAll(/material\.(\w+)/g)].map((m) => m[1]!), own = /struct LambertMaterial\{([^}]*)\}/.exec(s)![1]!; expect(fields.length).toBeGreaterThan(0); for (const f of fields) expect(own).toContain(` ${f};`);
    // Lamberts Faktor steht einmal am Schluss, sonst wäre alles um π zu hell
    expect(s).not.toContain('#include <lights_lambert_pars_fragment>'); expect(s).toContain('(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*RECIPROCAL_PI'); expect(s).not.toContain('BRDF_Lambert( material');
    const args = (n: string, src: string) => new RegExp(`void ${n}\\(([^)]*)\\)`).exec(src)![1]!.split(',').map((x) => x.trim().split(/\s+/).slice(0, -1).join(' ')); for (const [a, b] of [['RE_Direct_World', 'RE_Direct_Lambert'], ['RE_Ambient_World', 'RE_IndirectDiffuse_Lambert']] as const) expect(args(a, s)).toEqual(args(b, THREE.ShaderChunk.lights_lambert_pars_fragment));
  });
});
