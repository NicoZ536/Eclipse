/**
 * Rechenzeit des Netzbaus der Requisiten ohne Browser, in JavaScriptCore (`jsc`, Paket libjavascriptcoregtk-bin) und V8, samt Fingerabdruck aller Netze: gleiche Zahl heißt bitgleich.
 *   npx vite build -c tools/messen/netzbau.config.ts && jsc /tmp/netzbau/netzbau.js; node /tmp/netzbau/netzbau.js
 */
import { propGeometry, propLod, propShadow, propStages } from '../../src/render/props';
import { PropDefs } from '../../src/render/props/kit';
import '../../src/render/props/parts/all';
import { THEMES } from '../../src/render/environment/theme';

const say = (globalThis as unknown as { print?: (s: string) => void }).print ?? console.log, now = () => (globalThis.performance ? performance.now() : Date.now()); let hash = 2166136261, points = 0; const spent = { bauen: 0, stufen: 0, schatten: 0 };
const mark = (g: ReturnType<typeof propGeometry>) => { for (const a of [...Object.values(g.attributes), g.index!]) { const b = new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength); for (let i = 0; i < b.length; i += 1) hash = Math.imul(hash ^ b[i]!, 16777619); } points += g.attributes.position!.count; };
for (const region of ['woods', 'hub', 'citadel'] as const) for (const kind of Object.keys(PropDefs)) {
  const t = THEMES[region]; if (!t) continue; let at = now(); const g = propGeometry(kind, 0, t); spent.bauen += now() - at;
  at = now(); const s = propStages(g, 'medium'), l = propLod(g, 0.12); spent.stufen += now() - at; at = now(); const c = propShadow(g); spent.schatten += now() - at; for (const q of [g, s, l, c]) mark(q);
}
say(`bauen ${spent.bauen.toFixed(0)} ms, Stufen ${spent.stufen.toFixed(0)} ms, Schatten ${spent.schatten.toFixed(0)} ms, ${points} Punkte, Fingerabdruck ${(hash >>> 0).toString(16)}`);
