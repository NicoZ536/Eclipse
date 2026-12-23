/** Aufrechte Körper der Boss-Zonen: Wasserwand, Geysir, Schollengang, Sichel, Staubring, Dornen, Blickstrahl. Alles richtet sich nach Ort, Drehung und Alter der Zone. */
import type { Shape } from '../../contracts/sim';
import type { ZoneForm } from './zonesLooks';
import { FORM } from './zonesUpright';
import { ZONE_SOLID } from './zonesModels';
import type { DrawForm, DrawSolid } from './forms';

export interface FormVis { x: number; y: number; z: number; rot: number; shape: Shape; seed: number; age: number; burst: boolean; look: { form?: ZoneForm } }
const outBack = (t: number) => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + t * t * (2.7 * t + 1.7); };
const frac = (n: number) => n - Math.floor(n), hash = (a: number, b: number) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
/** Zeit, in der eine Scholle der Bodenwelle durchlaufen wird (1,7 m bei 11 m/s) */
const HOP = 0.155;

/** Freie Enden einer Wasserwand: 1 = links, 2 = rechts, 3 = beide. Nachbarn laufen im Abstand einer Bahnbreite mit. */
export function tideEnds(v: FormVis, all: Iterable<FormVis>): number {
  const w = v.shape.k === 'rect' ? v.shape.w : 2, cs = Math.cos(v.rot), sn = Math.sin(v.rot); let l = 1, r = 2;
  for (const q of all) { if (q === v || q.look.form !== 'tide' || Math.abs(Math.sin(q.rot - v.rot)) > 0.02 || Math.cos(q.rot - v.rot) < 0) continue; const dx = q.x - v.x, dz = q.z - v.z, side = dx * cs - dz * sn, on = dx * sn + dz * cs; if (Math.abs(on) > 0.7) continue; if (Math.abs(side - w) < 0.4) r = 0; else if (Math.abs(side + w) < 0.4) l = 0; }
  return l + r;
}

const SPOT = { v: null as unknown as FormVis, sn: 0, cs: 1 }, OUT: [number, number] = [0, 0];
/** Punkt quer/längs zur Zone; das Ergebnis gilt bis zum nächsten Aufruf (keine Zuteilung je Bild) */
function at(side: number, on: number): [number, number] { const { v, sn, cs } = SPOT; OUT[0] = v.x + cs * side + sn * on; OUT[1] = v.z - sn * side + cs * on; return OUT; }
/** Dornenspur: eigener leichter Stapel ohne Schatten; `each` Dornen je Feld, damit auch viele Spuren hineinpassen */
export const BRIAR: { each: number; put: ((x: number, y: number, z: number, ry: number, rx: number, rz: number, s: number, sy: number) => void) | null } = { each: 6, put: null };
export const BRIAR_CAP = 140, briarEach = (fields: number) => Math.max(3, Math.min(6, Math.floor(BRIAR_CAP / Math.max(1, fields))));
/** `env` = Ausklang 1..0, `eye` = Auge des Verursachers (nur Blickstrahl), `pal` = Farbreihe */
export function drawZoneForm(v: FormVis, env: number, pal: number, ends: number, eye: { x: number; y: number; z: number } | null, up: DrawForm, put: DrawSolid) {
  const s = v.shape, sn = Math.sin(v.rot), cs = Math.cos(v.rot), a = v.age; SPOT.v = v; SPOT.sn = sn; SPOT.cs = cs;
  switch (v.look.form) {
    case 'tide': { // zwei Lagen: hohe Wand hinten, flache Vorwelle; das Muster läuft über alle Bahnen durch
      const w = s.k === 'rect' ? s.w : 2, l = s.k === 'rect' ? s.l : 1.3, k = outBack(a / 0.35) * env, lat = v.x * cs - v.z * sn, [x, z] = at(0, l * 0.1), [x2, z2] = at(0, l * 0.4); up(FORM.wave, x, v.y - 0.05, z, w + 0.04, 2.35 * k, lat, Math.min(1, env * 2), pal, ends, v.rot, 1); up(FORM.wave, x2, v.y - 0.05, z2, w + 0.04, 1.05 * k, lat + 3.7, Math.min(1, env * 2) * 0.92, pal, ends, v.rot, 1.05); return; }
    case 'geyser': { const h = outBack(a / 0.13), k = Math.min(1, a / 0.7), r = s.k === 'rect' ? 1 : s.r; up(FORM.column, v.x, v.y - 0.1, v.z, r * 1.9, 4.7 * h * (1 - 0.35 * k * k), v.seed / 7, 1, pal, k, 0, 1); return; }
    case 'sickle': { if (a > 0.34) return; const w = s.k === 'rect' ? s.w : 1.6, t = Math.min(1, a / HOP), go = a < HOP ? 1 : 1 - (a - HOP) / 0.19, [x, z] = at(0, -0.1 + 1.7 * t); up(FORM.sickle, x, v.y + 0.12, z, w * 1.8, 2.7 * (0.8 + 0.2 * go), v.seed / 7, a < HOP ? 1 : go * 0.55, pal, 0.35 * (1 - go), v.rot, 1.1); return; }
    case 'heave': { // Platten kippen der Reihe nach auf, davor läuft der Staubkamm
      const w = s.k === 'rect' ? s.w : 2.2, n = Math.max(2, Math.round(w / 0.95)), k = a / 0.7, sink = Math.min(1, (1 - k) * 2.6);
      for (let i = 0; i < n; i++) { const t = a - Math.abs(i - (n - 1) / 2) * 0.018, o = outBack(t / 0.12), fall = Math.max(0, (t - 0.16) / 0.3), tilt = -(0.62 + 0.3 * hash(i, v.seed)) * o * Math.max(0.3, 1 - fall * fall), [x, z] = at(((i + 0.5) / n - 0.5) * w, 0.35 + 0.3 * hash(i + 3, v.seed)); if (t <= 0) continue; put(ZONE_SOLID.slab, x, v.y + 0.02 - (1 - sink) * 0.6, z, v.rot + (hash(i + 7, v.seed) - 0.5) * 0.5, tilt, (hash(i, v.seed + 2) - 0.5) * 0.35, 1.45 * Math.min(1, t / 0.05), 1.7); }
      if (a < 0.26) { const t = Math.min(1, a / HOP), [x, z] = at(0, 0.7 + 1.1 * t); up(FORM.crest, x, v.y, z, w * 1.15, 0.75 * outBack(a / 0.08), v.seed / 7, 1, pal, a / 0.28, v.rot, 1); } return; }
    case 'wall': { // Staubwand läuft am Ring um und bricht zusammen
      if (s.k !== 'ring') return; const R = (s.r + s.inner) / 2, n = Math.min(34, Math.max(8, Math.ceil((R * Math.PI * 2) / 2.3))), wide = ((R * Math.PI * 2) / n) * 1.5;
      for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2 + v.seed, t = a - 0.05 * hash(i, v.seed); if (t <= 0) continue; const d = R - 0.3 + t * 1.1; up(FORM.crest, v.x + Math.sin(q) * d, v.y, v.z + Math.cos(q) * d, wide, (1.15 + 0.5 * hash(i + 2, v.seed)) * outBack(t / 0.13) * (1 - 0.3 * Math.min(1, t / 0.7)), hash(i, 4), Math.min(1, env * 3), pal, Math.min(1, t / 0.66), q, 1); } return; }
    case 'thorns': { // Dornen in Reihe, alle vom Rufer weg gebogen
      const k = v.burst ? Math.min(1, env * 2.4) : Math.min(1, env * 1.6), base = v.burst ? 1.5 : 1.08; if (k <= 0.01) return;
      if (s.k === 'ring') { const R = (s.r + s.inner) / 2, n = Math.min(26, Math.ceil((R * Math.PI * 2) / 1.05)); for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2, o = outBack((a - 0.05 * hash(i, v.seed)) / 0.16), d = R + (hash(i, v.seed + 5) - 0.5) * (s.r - s.inner) * 0.5; if (o > 0.01) put(ZONE_SOLID.thorn, v.x + Math.sin(q) * d, v.y - (1 - k) * 0.7, v.z + Math.cos(q) * d, q, 0.1 + 0.25 * hash(i + 1, v.seed), (hash(i + 2, v.seed) - 0.5) * 0.4, base * (0.75 + 0.45 * hash(i + 4, v.seed)) * Math.min(1, o), base * o * k * (0.8 + 0.5 * hash(i + 4, v.seed))); } return; }
      const w = s.k === 'rect' ? s.w : s.r * 1.4, l = s.k === 'rect' ? s.l : s.r * 1.4, off = s.k === 'rect' ? s.offset ?? 0 : -l / 2, rows = Math.max(1, Math.round(l / 0.75)), cols = Math.max(2, Math.round(w / 0.62));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const id = j * 7 + i, o = outBack((a - j * 0.045 - 0.02 * hash(id, 1)) / 0.13); if (o <= 0.01) continue; const [x, z] = at(((i + 0.5 + (j & 1 ? 0.22 : -0.22)) / cols - 0.5) * w * 0.9, off + ((j + 0.4) / rows) * l), g = base * (0.72 + 0.5 * hash(id, v.seed)); put(ZONE_SOLID.thorn, x, v.y - (1 - k) * 0.7, z, v.rot + (hash(id, v.seed + 3) - 0.5) * 0.7, 0.12 + 0.2 * hash(id + 1, v.seed), (hash(id + 2, v.seed) - 0.5) * 0.5, g * Math.min(1, o), g * o * k); } return; }
    case 'briar': { // Spur eines Laufs: wenige leichte Dornen, zwei Reihen, vom Läufer weg gebogen
      if (s.k !== 'rect') return; const k = Math.min(1, env * 1.6), n = BRIAR.each, off = s.offset ?? 0; if (k <= 0.01) return;
      for (let i = 0; i < n; i++) { const row = i >> 1, rows = (n + 1) >> 1, o = outBack((a - row * 0.06 - 0.03 * hash(i, 1)) / 0.13); if (o <= 0.01) continue; const [x, z] = at((i & 1 ? 0.24 : -0.24) * s.w + (hash(i, v.seed + 9) - 0.5) * 0.3 * s.w, off + ((row + 0.25 + 0.5 * hash(i + 4, v.seed)) / rows) * s.l), g = 1.2 * (0.7 + 0.6 * hash(i, v.seed)); BRIAR.put?.(x, v.y - (1 - k) * 0.7, z, v.rot + (hash(i, v.seed + 3) - 0.5) * 1.1, 0.1 + 0.3 * hash(i + 1, v.seed), (hash(i + 2, v.seed) - 0.5) * 0.7, g * Math.min(1, o), g * o * k); } return; }
    case 'chain': case 'hotChain': { // Glieder abwechselnd flach und hochkant; Bahn: rollen vom Rufer weg aus, Ring: springen reihum auf, Kreis: ziehen sich zu
      const kind = v.look.form === 'hotChain' ? ZONE_SOLID.hotLink : ZONE_SOLID.link, k = Math.min(1, env * (v.burst ? 2.2 : 1.6)); if (k <= 0.01) return;
      if (s.k === 'rect') { const n = Math.min(26, Math.max(3, Math.round(s.l / 0.95))), g = (s.l / n) * 1.3, off = s.offset ?? 0, whip = v.burst ? 0.012 : 0.02; for (let i = 0; i < n; i++) { const t = a - i * whip, o = outBack(t / 0.12); if (t <= 0) continue; const hop = v.burst ? Math.sin(Math.min(1, t / 0.3) * Math.PI) * 0.45 : 0, [x, z] = at((hash(i, v.seed) - 0.5) * 0.12, off + ((i + 0.5) / n) * s.l); put(kind, x, v.y + 0.12 + hop - (1 - k) * 0.4, z, v.rot, 0, i % 2 ? 1.35 : 0.2, g * Math.min(1, o), g * Math.min(1, o)); } return; }
      const R = s.k === 'ring' ? (s.r + s.inner) / 2 : s.r * (v.burst ? 1 - 0.5 * Math.min(1, a / 0.16) : 0.6), n = Math.min(34, Math.max(7, Math.round((R * Math.PI * 2) / 0.95))), g = ((R * Math.PI * 2) / n) * 1.35;
      for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2 + v.seed, t = a - (s.k === 'ring' ? (i / n) * 0.22 : 0), o = outBack(t / 0.16); if (t <= 0) continue; put(kind, v.x + Math.sin(q) * R, v.y + 0.14 + (s.k === 'ring' ? 0.12 * Math.sin(a * 5 + i * 1.7) : 0.2) - (1 - k) * 0.5, v.z + Math.cos(q) * R, q + Math.PI / 2, 0, i % 2 ? 1.35 : 0.25, g * Math.min(1, o), g * o); } return; }
    case 'linkfall': { // ein großes Glied schlägt ein und steckt schräg im Boden
      const r = s.k === 'rect' ? 1 : s.r, k = Math.min(1, env * 2.4), fall = Math.max(0, 1 - a / 0.07); if (k > 0.01) put(ZONE_SOLID.link, v.x, v.y + r * 0.45 + fall * 5 - (1 - k) * 0.8, v.z, v.seed, 1.1 + 0.3 * hash(1, v.seed), 0.4, r * 1.7, r * 1.7); if (a < 0.4) for (let i = 0; i < 5; i++) { const q = (i / 5) * Math.PI * 2 + v.seed; up(FORM.crest, v.x + Math.sin(q) * (r * 0.7 + a * 3), v.y, v.z + Math.cos(q) * (r * 0.7 + a * 3), r * 1.2, 0.8 * outBack(a / 0.1), hash(i, 4), 1 - a / 0.4, pal, a / 0.4, q, 1); } return; }
    case 'ravens': { if (s.k !== 'rect') return; const off = s.offset ?? 0; // dicht über dem Boden die Bahn hinunter, am Ende wieder hoch
      for (let i = 0; i < 4; i++) { const t = (a - i * 0.045) / 0.42; if (t <= 0 || t >= 1.25) continue; const [x, z] = at((hash(i, v.seed) - 0.5) * s.w * 0.62, off + s.l * t), lift = t < 0.25 ? 1 - t * 4 : t > 0.85 ? (t - 0.85) * 4 : 0, flap = Math.sin(a * 34 + i * 2) * 0.35, g = 1.25 * (t > 1 ? (1.25 - t) * 4 : 1); put(ZONE_SOLID.raven, x, v.y + 0.75 + lift * 1.5, z, v.rot, t < 0.25 ? 0.5 : t > 0.85 ? -0.4 : 0, flap, g, g); } return; }
    case 'gaze': { if (!eye || s.k !== 'rect') return; // fällt vom Auge steil auf den Boden und läuft dort genau in der Gefahrenbahn weiter
      const off = s.offset ?? 0, knee = Math.min(s.l * 0.3, 1.4), k = Math.min(1, a / 0.12) * env, al = Math.min(1, env * 2), [x, z] = at(0, off + knee), dx = x - eye.x, dz = z - eye.z; up(FORM.ray, x, v.y + 0.3, z, s.w * 1.2 * k, off + s.l - knee, v.seed / 7, al, pal, 0, v.rot, 1.05); up(FORM.ray, eye.x, eye.y, eye.z, s.w * 1.2 * k, Math.hypot(dx, dz) + 0.35, v.seed / 7 + 0.4, al, pal, eye.y - v.y - 0.3, Math.atan2(dx, dz), 1.05); return; }
  }
}
