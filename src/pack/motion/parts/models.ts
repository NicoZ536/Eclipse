/** Fremde Modelle als Teil einer Figur: Ausrüstung, Dinge der Karte, eigene Gegenstände, Teile anderer Figuren. Alles bekommt die Felder eines Figurennetzes und hängt an einem einzigen Knochen. */
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import { figureModelSteps } from '../../../render/figures';
import { finishSteps } from '../../../render/figures/core/tables';
import type { FigureModel } from '../../../render/figures/model';
import { CARRY_LOOK } from './looks';
import { figureReady, packFailed } from '../../../render/figures/packs';
import { filesOfFigure } from '../../../render/figures/imported';
import { importedSettled } from '../../../render/imported';
import { compile } from '../../view/objects/build';
import { type Mesh, SURF_STEP, emptyMesh } from '../../view/objects/mesh';
import { SURF } from '../../../render/geo/Geo';
import { sources, themeFor } from '../../view/objects/sources';
import { NO_CATS, untouchable } from '../../shape/parts';
import { cutFor } from './dress';
import { findPart, partsOf } from './find';
import { ownObjects } from './own';

const known = new Map<string, Promise<THREE.BufferGeometry>>(), wait = (ms: number) => new Promise<void>((ok) => { setTimeout(ok, ms); });
/** Vergisst, was sich geändert hat */ export const forgetModels = (test: (from: string) => boolean) => { for (const k of [...known.keys()]) if (test(k)) known.delete(k); };

/** Netz der Werkstatt als Figurennetz. Farben liegen dort als Wurzel, Helligkeit in der vierten Zahl. */
export function figureGeometry(m: Mesh): THREE.BufferGeometry {
  const n = m.pos.length / 3, g = new THREE.BufferGeometry(), color = new Float32Array(n * 3), hatch = new Float32Array(n * 3), mat = new Uint8Array(n * 4), wei = new Float32Array(n * 4), byte = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) color[i * 3 + k] = m.col[i * 4 + k]! ** 2; hatch[i * 3] = m.uv[i * 2]!; hatch[i * 3 + 1] = m.uv[i * 2 + 1]!; hatch[i * 3 + 2] = 1.36; mat[i * 4] = byte(m.mat[i * 4 + 3]!); mat[i * 4 + 1] = byte((m.col[i * 4 + 3]! * 1.25) / 1.4); mat[i * 4 + 2] = byte(m.mat[i * 4]!); wei[i * 4] = 1; }
  g.setAttribute('position', new THREE.BufferAttribute(m.pos.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(color, 3)); g.setAttribute('hatchDir', new THREE.BufferAttribute(hatch, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wei, 4)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from(m.idx), 1)); g.userData.body = m.idx.length; return g;
}
/** … und zurück: ein Figurenteil als Netz der Werkstatt, ohne Tuschehülle */
export function meshOfFigure(g: THREE.BufferGeometry): Mesh {
  const ix = g.index!.array, end = (g.userData.body as number | undefined) ?? ix.length, to = new Map<number, number>(), from: number[] = [], idx = new Uint32Array(end); for (let i = 0; i < end; i++) { let n = to.get(ix[i]!); if (n === undefined) { to.set(ix[i]!, (n = from.length)); from.push(ix[i]!); } idx[i] = n; } const m = emptyMesh(from.length, end / 3), read = (n: string) => g.getAttribute(n).array, P = read('position'), N = read('normal'), C = read('color'), H = read('hatchDir'), M = read('aMat');
  from.forEach((v, i) => { for (let k = 0; k < 3; k++) { m.pos[i * 3 + k] = P[v * 3 + k]!; m.nor[i * 3 + k] = N[v * 3 + k]!; m.col[i * 4 + k] = Math.sqrt(Math.min(1, Math.max(0, C[v * 3 + k]!))); } const metal = M[v * 4]! > 60; m.col[i * 4 + 3] = Math.min(1, ((M[v * 4 + 1]! / 255) * 1.4) / 1.25); m.mat[i * 4] = M[v * 4 + 2]! / 255; m.mat[i * 4 + 2] = (metal ? SURF.metal : SURF.plain) * SURF_STEP; m.mat[i * 4 + 3] = metal ? 0.6 : 0; m.uv[i * 2] = H[v * 3]!; m.uv[i * 2 + 1] = H[v * 3 + 1]!; }); m.idx.set(idx); return m;
}
/** Teil einer Figur in seiner Ruhelage, um den eigenen Anfasser herum */
export function pieceGeometry(m: FigureModel, id: string): THREE.BufferGeometry {
  const l = partsOf(m), n = findPart(l, id); if (n < 0) throw new Error('Dieses Teil gibt es an der Figur nicht mehr.'); const part = l.parts[n]!, src = cutFor(l, [n]).pieces.get(n)!, g = src.clone(), at = part.way === 'bone' ? m.rig.at(part.bone) : part.at, count = g.getAttribute('position').count, wei = new Float32Array(count * 4); for (let i = 0; i < count; i++) wei[i * 4] = 1; g.translate(-at[0], -at[1], -at[2]); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(count * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wei, 4)); g.userData.body = src.userData.body; return g;
}
/** Bauplan einer Figur samt Dateien, geladen wie im Spiel */
export async function modelOfFigure(id: string, look?: FigureLook | null): Promise<FigureModel> {
  if (untouchable(id)) throw new Error(NO_CATS); for (let i = 0; !figureReady(id); i++) { if (packFailed(id) || i > 400) throw new Error('Das Paket dieser Figur ließ sich nicht laden.'); await wait(50); } const own = look ?? CARRY_LOOK(id), files = filesOfFigure(id, own ?? CARRY_LOOK('')!); for (let i = 0; i < 240 && !files.map(importedSettled).every(Boolean); i++) await wait(50); return finishSteps(figureModelSteps(id, own, 1));
}
async function build(from: string): Promise<THREE.BufferGeometry> {
  if (untouchable(from)) throw new Error(NO_CATS); if (from.startsWith('figure:')) { const cut = from.indexOf('/'); return pieceGeometry(await modelOfFigure(from.slice(7, cut)), from.slice(cut + 1)); }
  if (from.startsWith('own:')) { const d = ownObjects.now[from.slice(4)]; if (!d) throw new Error('Diesen eigenen Gegenstand gibt es nicht mehr.'); const home = themeFor(d.region); await Promise.all([...new Set(Object.values(d.parts).flatMap((p) => (p.src ? [p.src.from] : [])))].map((f) => sources.load(f, home))); return figureGeometry(compile(d, sources.get, home, home, true).mesh); }
  const home = themeFor('woods'); await sources.load(from, home); const m = sources.get(from, home); if (!m) throw new Error('Dieses Modell ließ sich nicht laden.'); return figureGeometry(m);
}
/** Netz zu einer Herkunft; jedes wird nur einmal gebaut, ein eigener Gegenstand je Fassung */
export function modelOf(from: string): Promise<THREE.BufferGeometry> { const key = from.startsWith('own:') ? `${from}|${ownObjects.rev}` : from; let p = known.get(key); if (!p) { p = build(from); known.set(key, p); p.catch(() => known.delete(key)); } return p; }
