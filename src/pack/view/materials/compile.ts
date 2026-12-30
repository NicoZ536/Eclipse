import * as THREE from 'three';
import type { ShaderText } from '../../shape/materials';
import { keptOf } from './patch';

export interface ShaderFault { stage: 'vertex' | 'fragment'; /** Zeile im eigenen Text ab 1; 0 = nicht zuzuordnen */ line: number; text: string; /** Wort, an dem es hängt */ token: string }
/** Nummeriert die Zeilen so, dass Meldungen des Treibers trotz eingesetzter Bausteine auf den eigenen Text zeigen: Quelle 1 = eigener Text, 2 = Baustein. */
export function numbered(text: string): string {
  const out = ['#line 1 1']; text.split('\n').forEach((l, i, all) => { const chunk = /^[ \t]*#include +</.test(l), cut = all[i - 1]?.endsWith('\\'); if (chunk && !cut) out.push('#line 1 2'); out.push(l); if ((chunk || /^\s*#pragma unroll_loop_end/.test(l)) && !l.endsWith('\\')) out.push(`#line ${i + 2} 1`); }); return out.join('\n');
}
/** Liest das Protokoll der Übersetzung: `ERROR: 1:23: 'foo' : undeclared identifier` */
export function faultsIn(log: string, stage: ShaderFault['stage']): ShaderFault[] {
  const out: ShaderFault[] = []; for (const l of log.split('\n')) { const m = /^\s*ERROR:\s*(\d+):(\d+):\s*(?:'([^']*)'\s*:\s*)?(.*)$/.exec(l); if (m) { const own = m[1] === '1'; out.push({ stage, line: own ? Number(m[2]) : 0, token: m[3] ?? '', text: (m[3] ? `„${m[3]}“: ` : '') + german(m[4]!.trim()) + (own ? '' : ' (in einem Baustein von Three.js)') }); } } return out;
}
const WORDS: [RegExp, string][] = [[/^undeclared identifier/, 'dieser Name ist nicht bekannt'], [/^syntax error/, 'hier stimmt die Schreibweise nicht, oft fehlt davor ein Strichpunkt oder eine Klammer'], [/^no matching overloaded function found/, 'diese Funktion gibt es mit solchen Werten nicht'], [/^redefinition/, 'dieser Name ist schon vergeben'], [/^dimension mismatch|^cannot convert from '(.*)' to '(.*)'/, 'die Werte passen in ihrer Größe nicht zusammen'], [/^wrong operand types/, 'diese Werte lassen sich so nicht verrechnen'], [/^field selection|^illegal vector field/, 'diesen Teil hat der Wert nicht'], [/^l-value required/, 'dieser Wert lässt sich nicht beschreiben'], [/^function does not return a value/, 'die Funktion liefert keinen Wert']];
const german = (t: string) => { const w = WORDS.find(([re]) => re.test(t)); return w ? `${w[1]} (${t})` : t; };

export interface Stage { gl: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.Camera; target: THREE.WebGLRenderTarget | null }
/**
 * Übersetzt einen Shader wirklich, mit Licht, Schatten und Netz wie im Bild, aber auf einem Zweitmaterial: Das laufende Bild merkt davon nichts. Leere Liste = in Ordnung.
 */
export function tryShader(st: Stage, mesh: THREE.Mesh, spare: THREE.Material, text: ShaderText): ShaderFault[] {
  const { gl } = st, s = spare as THREE.ShaderMaterial, was = mesh.material, check = gl.debug.checkShaderErrors, tell = gl.debug.onShaderError, target = gl.getRenderTarget(); let out: ShaderFault[] = [];
  const v = numbered(text.vertex), f = numbered(text.fragment), made = spare.customProgramCacheKey, compile = spare.onBeforeCompile; spare.customProgramCacheKey = () => `${made.call(spare)}|probe${Math.random()}`;
  if (s.isShaderMaterial) { s.vertexShader = v; s.fragmentShader = f; } else spare.onBeforeCompile = (p, r) => { compile.call(spare, p, r); p.vertexShader = v; p.fragmentShader = f; };
  gl.debug.checkShaderErrors = true; gl.debug.onShaderError = (c, program, vs, fs) => { out = [...faultsIn(c.getShaderInfoLog(vs) ?? '', 'vertex'), ...faultsIn(c.getShaderInfoLog(fs) ?? '', 'fragment')]; if (!out.length) out = [{ stage: 'fragment', line: 0, token: '', text: (c.getProgramInfoLog(program) ?? '').replaceAll('\0', '').trim() || 'Der Shader lässt sich nicht zusammensetzen.' }]; };
  try { mesh.material = spare; gl.setRenderTarget(st.target); gl.compile(mesh, st.camera, st.scene); keptOf(gl, spare).currentProgram?.getUniforms(); }
  catch (e) { if (!out.length) out = [{ stage: 'fragment', line: 0, token: '', text: e instanceof Error ? e.message : String(e) }]; }
  finally { mesh.material = was; gl.setRenderTarget(target); gl.debug.checkShaderErrors = check; gl.debug.onShaderError = tell; spare.dispose(); } return out;
}
