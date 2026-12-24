import type * as THREE from 'three';

/**
 * Three.js merkt sich einzelne Werte je Programm und schickt nur Neues zur Grafikkarte. Listen (`vec4[3]`, Schattenmatrizen, Lichtfenster) dagegen legt es bei jedem Netz neu an und
 * überträgt sie jedes Mal: bei 25 Figuren rund 80 Aufrufe je Bild für lauter gleiche Zahlen. Hier vergleicht jede Liste zuerst mit dem, was ihr Programm schon hat.
 */
interface ListUniform { type: number; size?: number; /** Verbund (Licht, Nebel) mit eigenen Werten */ seq?: ListUniform[]; setValue(gl: unknown, v: unknown, textures?: unknown): void }
interface Program { isReady?(): boolean; getUniforms?(): { seq: ListUniform[] } }
/** Fließkomma, je 1 bis 4 Zahlen, und 4×4-Matrizen. Texturlisten bleiben außen vor: Sie belegen beim Setzen ihre Plätze. */
const PARTS: Record<number, number> = { 0x1406: 1, 0x8b50: 2, 0x8b51: 3, 0x8b52: 4, 0x8b5c: 16 };
type Entry = number | { x: number; y: number; z?: number; w?: number; elements?: ArrayLike<number> };

/** Schreibt die Liste nach `last`; false, wenn sich dabei nichts geändert hat */
function changed(v: ArrayLike<Entry>, last: Float64Array, parts: number): boolean {
  let any = false; const n = last.length;
  if (typeof v[0] === 'number') { for (let k = 0; k < n; k++) { const x = v[k] as number; if (last[k] !== x) { last[k] = x; any = true; } } return any; }
  for (let i = 0, o = 0; o < n; i++, o += parts) {
    const e = v[i] as Exclude<Entry, number> | undefined; if (!e) return true; const m = e.elements;
    if (m) { for (let k = 0; k < parts; k++) if (last[o + k] !== m[k]) { last[o + k] = m[k]!; any = true; } continue; }
    if (last[o] !== e.x || last[o + 1] !== e.y || (parts > 2 && last[o + 2] !== e.z) || (parts > 3 && last[o + 3] !== e.w)) { last[o] = e.x; last[o + 1] = e.y; if (parts > 2) last[o + 2] = e.z!; if (parts > 3) last[o + 3] = e.w!; any = true; }
  }
  return any;
}
function remember(u: ListUniform) {
  const parts = PARTS[u.type]; if (!parts || !u.size) return; const last = new Float64Array(u.size * parts).fill(NaN), set = u.setValue;
  u.setValue = function (gl, v, textures) { if (changed(v as ArrayLike<Entry>, last, parts)) set.call(this, gl, v, textures); };
}
const done = new WeakSet<object>();
/** Richtet Programme ein, die dazugekommen sind, je Programm einmal. false: Eines ist noch in Übersetzung – es jetzt zu fragen, hielte das Bild an. */
export function rememberLists(gl: THREE.WebGLRenderer): boolean {
  let all = true; const walk = (l: ListUniform[]) => { for (const u of l) if (u.seq) walk(u.seq); else if (u.size !== undefined) remember(u); };
  for (const p of (gl.info?.programs ?? []) as unknown as Program[]) { if (done.has(p) || !p.getUniforms) continue; if (p.isReady && !p.isReady()) { all = false; continue; } done.add(p); walk(p.getUniforms().seq); }
  return all;
}
