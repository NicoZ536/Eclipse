/**
 * Gleiche Dinge eines Stapels in einem Befehl. Safari zeichnet über ANGLE auf Metal, und dort ist ein Mehrfachaufruf nur eine Schleife: Jeder Abschnitt wird ein eigener
 * Befehl und bekommt vorher alle Festwerte des Programms neu (`MultiDrawElementsGeneral` in ANGLEs renderer_utils.cpp). Dinge mit derselben Dreiecksliste gehen darum als
 * Exemplare eines Abschnitts hinüber. Gezeichnet wird dasselbe, nur in anderer Reihenfolge.
 *
 * Die Nummerntafel des Stapels (`_indirectTexture`, eine Zahl je Platz) trägt unten 16 Bit die Nummer des Dings und oben 16 Bit, wo die Exemplare des so vielten Abschnitts
 * beginnen, plus eins. Steht oben 0, ist die Tafel die gewöhnliche von Three.js.
 */
import * as THREE from 'three';

/** Felder des Stapels, die Three.js nicht nach außen gibt */
interface Raw { _visibilityChanged: boolean; _instanceInfo: { visible: boolean; active: boolean; geometryIndex: number }[]; _geometryInfo: { start: number; count: number }[]; _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _multiDrawBytesPerElement: number; _indirectTexture: THREE.DataTexture }
interface MultiDraw { multiDrawElementsWEBGL(mode: number, counts: Int32Array, co: number, type: number, starts: Int32Array, so: number, n: number): void; multiDrawElementsInstancedWEBGL(mode: number, counts: Int32Array, co: number, type: number, starts: Int32Array, so: number, times: Int32Array, to: number, n: number): void }
/** Exemplare je Abschnitt, zur Längenliste des Stapels */ const TIMES = new WeakMap<Int32Array, Int32Array>();
/** Baustein der Nummerntafel ergänzen. Erst mit dem Renderer: Die Helfer bauen Modelle, aber keine Shader, ihnen fehlen die Bausteine */
function patch() {
  const c = THREE.ShaderChunk, was = c.batching_pars_vertex, from = 'return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );'; if (was.includes('gl_InstanceID')) return; if (!was.includes(from)) throw new Error('Baustein batching_pars_vertex hat sich geändert');
  c.batching_pars_vertex = was.replace(from, 'uint e = texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r; if ( e > 65535u ) { int k = int( e >> 16u ) - 1 + gl_InstanceID; e = texelFetch( batchingIdTexture, ivec2( k % size, k / size ), 0 ).r & 65535u; } return float( e );');
}
/** Ohne die Erweiterung zeichnet Three.js jeden Abschnitt einzeln und ohne Exemplare; dann bleibt es bei der gewöhnlichen Liste */ export const runs = { on: false };

/** Je Stapel: Zähler und Beginn je Dreiecksliste, wiederverwendet */ const DESKS = new WeakMap<THREE.BatchedMesh, { size: Int32Array; at: Int32Array; order: Int32Array; shown: Int32Array }>();
/** Liste der sichtbaren Dinge schreiben wie `BatchedMesh._updateDrawParameters`, gleiche Dreieckslisten zusammengefasst. Nur für Stapel ohne eigene Sichtprüfung und Sortierung; true = erledigt */
export function listRuns(mesh: THREE.BatchedMesh): boolean {
  const b = mesh as unknown as Raw, info = b._instanceInfo, geo = b._geometryInfo; if (!runs.on || info.length > 65534 || mesh.sortObjects || mesh.perObjectFrustumCulled || (mesh.material as THREE.MeshBasicMaterial).wireframe) return false; if (!b._visibilityChanged) return true;
  let d = DESKS.get(mesh); if (!d || d.size.length < geo.length || d.shown.length < info.length) DESKS.set(mesh, (d = { size: new Int32Array(geo.length), at: new Int32Array(geo.length), order: new Int32Array(geo.length), shown: new Int32Array(info.length) }));
  const { size, at, order, shown } = d, starts = b._multiDrawStarts, counts = b._multiDrawCounts, ids = b._indirectTexture.image.data as unknown as Uint32Array, bytes = mesh.geometry.index!.array.BYTES_PER_ELEMENT, /** Dinge am Bildrand, von denen nur Abschnitte gezeichnet werden (environment/clumps.ts): jeder für sich */ cut = mesh.userData.spans as { n: Uint8Array; list: Int32Array; room: number } | undefined; let times = TIMES.get(counts); if (!times) TIMES.set(counts, (times = new Int32Array(counts.length)));
  let n = 0, m = 0, own = 0; for (let i = 0; i < info.length; i++) { const q = info[i]!; if (!q.visible || !q.active) continue; if (cut && cut.n[i]) { shown[info.length - ++own] = i; continue; } const g = q.geometryIndex; shown[m++] = i; if (!size[g]!) order[n++] = g; size[g]!++; }
  let k = 0; for (let r = 0; r < n; r++) { const g = order[r]!; starts[r] = geo[g]!.start * bytes; counts[r] = geo[g]!.count; times[r] = size[g]!; at[g] = k; k += size[g]!; size[g] = 0; }
  for (let j = 0; j < m; j++) { const i = shown[j]!; ids[at[info[i]!.geometryIndex]!++] = i; }
  for (let j = 1, spare = Math.min(starts.length, ids.length) - m - own; j <= own; j++) { const i = shown[info.length - j]!, from = geo[info[i]!.geometryIndex]!, parts = cut!.n[i]!, o = i * cut!.room * 2; if (parts - 1 > spare) { starts[n] = from.start * bytes; counts[n] = from.count; times[n++] = 1; ids[k++] = i; continue; } /* kein Platz mehr für weitere Abschnitte: ganz */ spare -= parts - 1; for (let q = 0; q < parts; q++) { starts[n] = (from.start + cut!.list[o + q * 2]!) * bytes; counts[n] = cut!.list[o + q * 2 + 1]!; times[n++] = 1; ids[k++] = i; } }
  for (let r = 0, s = 0; r < n; r++) { ids[r] = (ids[r]! & 65535) | ((s + 1) << 16); s += times[r]!; }
  b._indirectTexture.needsUpdate = true; b._multiDrawCount = n; b._multiDrawBytesPerElement = bytes; b._visibilityChanged = false; return true;
}
/** Liste schreiben, notfalls die gewöhnliche */
export function writeList(mesh: THREE.BatchedMesh, gl: THREE.WebGLRenderer, cam: THREE.Camera) { if (!listRuns(mesh)) THREE.BatchedMesh.prototype.onBeforeRender.call(mesh, gl, null as never, cam, mesh.geometry, mesh.material as THREE.Material, null as never); }
/** nur für Werkzeuge und Tests: Abschnitte des Mehrfachaufrufs mit den Nummern ihrer Dinge */
export function runsOf(mesh: THREE.BatchedMesh): { start: number; count: number; ids: number[] }[] {
  const b = mesh as unknown as Raw, ids = b._indirectTexture.image.data as unknown as Uint32Array, times = TIMES.get(b._multiDrawCounts);
  return Array.from({ length: b._multiDrawCount }, (_, r) => { const e = ids[r]!, s = (e >>> 16) - 1; return { start: b._multiDrawStarts[r]! / b._multiDrawBytesPerElement, count: b._multiDrawCounts[r]!, ids: s < 0 ? [e] : Array.from({ length: times![r]! }, (_, i) => ids[s + i]! & 65535) }; });
}

/**
 * Am Anfang und nach einem Kontextverlust. Three.js kennt nur den Mehrfachaufruf ohne Exemplare, darum wird er hier umgeleitet, wenn zur Längenliste Exemplare gehören.
 */
export function installDrawRuns(gl: THREE.WebGLRenderer) {
  patch();
  const ext = gl.extensions.has('WEBGL_multi_draw') ? (gl.extensions.get('WEBGL_multi_draw') as unknown as MultiDraw) : null; runs.on = !!ext?.multiDrawElementsInstancedWEBGL; if (!ext || !runs.on) return; const plain = ext.multiDrawElementsWEBGL;
  ext.multiDrawElementsWEBGL = function (mode, counts, co, type, starts, so, n) {
    const times = TIMES.get(counts); if (!times) return plain.call(ext, mode, counts, co, type, starts, so, n);
    ext.multiDrawElementsInstancedWEBGL(mode, counts, co, type, starts, so, times, 0, n); let more = 0; for (let i = 0; i < n; i++) more += counts[i]! * (times[i]! - 1); gl.info.render.triangles += more / 3; // Three.js zählt jeden Abschnitt einmal
  };
}
