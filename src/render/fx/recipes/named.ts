/** Benannte Effekte der Simulation. Jeder Name hat ein eigenes Rezept; die Form folgt der Trefferfläche (Kreis, Kegel, Bahn). */
import type { HitSpec } from '../../../contracts/defs';
import type { Element } from '../../../contracts/ids';
import type { Actor, Shape, SimEvent } from '../../../contracts/sim';
import { Abilities } from '../../../sim/registry';
import { bossFx } from './bossesA';
import { ELEM, TINT } from '../palette';
import { SPR, type FxKit } from '../types';
import { ground, sprinkle } from './casts';
import { chips, dust, embers, fan, fissure, gather, mark, motes, nova, spikes, strike, ward } from './elements';
import { SYNERGY } from './synergy';
import { rnd, TAU, tall, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
type Tone = (typeof ELEM)[Element];
type Draw = (st: Stage, e: FxEv, c: Tone) => void;
const at = (st: Stage, x: number, z: number) => st.s?.state.actors.find((b) => Math.abs(b.x - x) < 0.35 && Math.abs(b.z - z) < 0.35);
/** Höhe der Figur am Ort des Ereignisses */
const heightAt = (st: Stage, x: number, z: number) => { const a = at(st, x, z); return a ? tall(a) : 1.8; };
const alongX = (e: FxEv, t: number) => e.x + ((e.x2 ?? e.x) - e.x) * t, alongZ = (e: FxEv, t: number) => e.z + ((e.z2 ?? e.z) - e.z) * t;

// ------------------------------------------------------------ Trefferform
const cone = (r: number, arc: number): Shape => ({ k: 'cone', r, arc }), rect = (l: number, w: number): Shape => ({ k: 'rect', l, w });
/** Formen von Treffern, die nicht in AbilityDef.hits stehen (im Code ausgelöst); r = Reichweite laut Ereignis */
const FORMS: Record<string, (r: number) => Shape> = {
  earthsplitter: (r) => rect(r, r * 0.32), aftershock: (r) => rect(r, r * 0.32), lament: (r) => cone(r, 1.7), shield_bash: (r) => cone(r, 1.9), shield_crush: (r) => cone(r, 1.9), shadow_cut: (r) => cone(r, 2.2), deathblades: (r) => cone(r, 2.8), deathblades_end: (r) => cone(r, 2.8),
};
const formOf = new Map<string, HitSpec[]>();
/** Alle Treffer aus den Fähigkeiten mit diesem Effektnamen */
function specs(id: string) { let l = formOf.get(id); if (!l) formOf.set(id, (l = Abilities.all().flatMap((d) => d.hits?.filter((h) => h.fx === id) ?? []))); return l; }
/** Trefferform eines Ereignisses: feste Angabe, laufende Aktion am Ort, sonst eindeutige Fähigkeit. Nur Kreise dürfen ohne Fundstelle als Kreis gezeichnet werden. */
export function shapeOf(st: Stage, e: FxEv): Shape {
  const known = FORMS[e.fx]; if (known) return known(e.r); let best: Shape | null = null, bd = 0.9;
  if (st.s) for (const a of st.s.state.actors) {
    const act = a.action, d = act && Math.hypot(a.x - e.x, a.z - e.z) < 14 ? Abilities.find(act.id) : undefined; if (!d?.hits) continue;
    for (const h of d.hits) { if (h.fx !== e.fx) continue; const s = h.shape, o = s.k === 'circle' ? s.offset ?? 0 : 0, ox = (h.origin === 'aim' ? act!.aimX : a.x) + Math.sin(e.dir ?? 0) * o, oz = (h.origin === 'aim' ? act!.aimZ : a.z) + Math.cos(e.dir ?? 0) * o, q = Math.hypot(ox - e.x, oz - e.z); if (q < bd) { bd = q; best = s; } }
  }
  if (!best) { const all = specs(e.fx), like = all.find((h) => Math.abs((h.shape.k === 'rect' ? h.shape.l : h.shape.r) - e.r) < 0.05) ?? (all.every((h) => h.shape.k === all[0]?.shape.k) ? all[0] : undefined); best = like?.shape ?? null; }
  if (!best) return { k: 'circle', r: e.r };
  return best.k === 'rect' ? rect(e.r, (best.w * e.r) / best.l) : best.k === 'cone' ? cone(e.r, best.arc) : { k: 'circle', r: e.r };
}
/** Einschlag in der wahren Form */
const slam: Draw = (st, e) => { const s = shapeOf(st, e), dir = e.dir ?? 0; if (s.k === 'rect') fissure(st, e.element, e.x, e.z, dir, s.l, s.w); else if (s.k === 'cone') fan(st, e.element, e.x, e.z, dir, s.r, s.arc, 1.1); else ground(st, e.x, e.z, e.r, e.element, true, e.r > 3.2); };
/** Entladung in der wahren Form */
const wave = (p = 1, noMark = false): Draw => (st, e) => { const s = shapeOf(st, e), dir = e.dir ?? 0; if (s.k === 'rect') fissure(st, e.element, e.x, e.z, dir, s.l, s.w); else if (s.k === 'cone') fan(st, e.element, e.x, e.z, dir, s.r, s.arc, p); else nova(st, e.element, e.x, e.z, e.r, p, noMark); };

// ------------------------------------------------------------ Bewegung
/** Verschwinden bzw. Auftauchen: Fetzen und Funken lösen die Figur auf oder ziehen sich zu ihr zusammen */
export function vanish(k: FxKit, el: Element, x: number, z: number, h: number, out: boolean) {
  const c = ELEM[el], dark = el === 'shadow'; k.emit({ sprite: SPR.star, n: 1, x, y: h * 0.55, z, life: 0.14, size: 1.3, grow: out ? 0.3 : 1.1, spin: 0, color: c.main, hdr: 1.9 });
  k.emit({ sprite: dark ? SPR.ash : SPR.streak, n: 14, x, y: h * 0.5, z, r: 0.35, speed: out ? [0.6, 2.4] : [-1.6, -0.4], up: [0.4, 3], drag: 2.5, life: [0.25, 0.5], size: [0.4, 0.85], stretch: 0.5, color: dark ? '#2a0d4c' : c.main, color2: dark ? TINT.ink : c.dark, hdr: dark ? 1 : 1.7 });
  k.emit({ sprite: SPR.smoke, n: 4, x, y: h * 0.35, z, r: 0.4, speed: [0.5, 1.4], up: [0.3, 0.9], drag: 2, life: [0.3, 0.5], size: [0.5, 0.8], grow: 1.35, color: dark ? '#2a0f48' : TINT.smoke, color2: TINT.ink });
}
const blink: Draw = (st, e, c) => {
  const x2 = e.x2 ?? e.x, z2 = e.z2 ?? e.z, L = Math.hypot(x2 - e.x, z2 - e.z); vanish(st.k, e.element, e.x, e.z, 1.8, true); if (L < 0.3) return;
  st.k.lance(e.x, 1, e.z, Math.atan2(x2 - e.x, z2 - e.z), L, 0.34, c.main, 0.26, 1.7); const n = Math.min(8, Math.ceil(L * 1.2)); for (let i = 0; i < n; i++) sprinkle(st, e.element, alongX(e, i / n), 0.9, alongZ(e, i / n), 0.3, 1); st.later(0.06, () => vanish(st.k, e.element, x2, z2, 1.8, false));
};
// ------------------------------------------------------------ Verbindungen
/** Strahl zwischen zwei Akteuren mit wandernden Funken; Richtung = Fluss von → nach. Ohne Ziel sammelt sich dieselbe Kraft am Ort. */
const flow = (color: string, core: string, jag = 0, el: Element = 'spirit'): Draw => (st, e) => {
  const k = st.k; if (e.x2 === undefined || e.z2 === undefined) { gather(k, el, e.x, 1.1, e.z, Math.max(1, e.r * 0.7), 0.4, 16); motes(k, e.x, e.z, e.r * 0.5, 8, color); return; }
  const L = Math.hypot(e.x2 - e.x, e.z2 - e.z), an = Math.atan2(e.x2 - e.x, e.z2 - e.z); k.beam(e.x, 1.15, e.z, e.x2, 1.15, e.z2, color, 0.13, 0.5, jag); k.beam(e.x, 1.1, e.z, e.x2, 1.1, e.z2, core, 0.05, 0.36, jag);
  k.emit({ sprite: SPR.glow, n: 5 + L, x: e.x, y: 1.1, z: e.z, r: 0.2, dir: an, spread: 0.03, speed: L / 0.42, delay: [0, 0.22], life: 0.42, size: [0.16, 0.3], grow: 0.6, color, hdr: 1.8 }); k.emit({ sprite: SPR.ring, n: 1, x: e.x2, y: 1.1, z: e.z2, life: 0.3, delay: 0.25, size: 0.6, grow: 2, color, hdr: 1.6 });
};
/** Funke springt über: gezackter Faden, Treffer am Ziel */
const leap = (color: string): Draw => (st, e) => { const k = st.k, x2 = e.x2 ?? e.x, z2 = e.z2 ?? e.z; k.beam(e.x, 1.1, e.z, x2, 1.1, z2, color, 0.1, 0.34, 0.3); strike(st, e.element, x2, 1.1, z2, Math.atan2(x2 - e.x, z2 - e.z), 0.9); };
const chain: Draw = (st, e) => {
  const k = st.k, x2 = e.x2 ?? e.x, z2 = e.z2 ?? e.z, el: Element = e.element === 'physical' ? 'lightning' : e.element, c = ELEM[el]; k.beam(e.x, 1.1, e.z, x2, 1.1, z2, c.main, 0.16, 0.28, 0.85);
  if (st.room(x2, z2, 0.25, 2)) { k.beam(e.x, 1.1, e.z, x2, 1.1, z2, c.core, 0.07, 0.18, 1); strike(st, el, x2, 1.1, z2, Math.atan2(x2 - e.x, z2 - e.z), 0.8); st.light(x2, 1.4, z2, c.main, 14, 7, 0.2); }
};
// ------------------------------------------------------------ Stärkung, Schutz, Ruf
/** Stärkung an der Figur: Zeichen steigen am Rand auf, am Boden bleibt es dunkel (kein Kreis, keine Warnfarbe) */
const buff = (color: string, sprite: number = SPR.flame, color2?: string): Draw => (st, e) => {
  const k = st.k, h = heightAt(st, e.x, e.z), r = Math.min(0.95, Math.max(0.6, e.r * 0.6)); st.light(e.x, 1.4, e.z, color, 10, 5, 0.35);
  k.emit({ sprite, n: 9, x: e.x, y: 0.3, z: e.z, r, rim: true, up: [1.8, 3.4], drag: 1, delay: [0, 0.16], life: [0.4, 0.7], size: [0.22, 0.42], grow: 0.5, color, color2, hdr: 1.6, spin: sprite === SPR.flame ? undefined : 2, keep: true }); k.emit({ sprite: SPR.streak, n: 10, x: e.x, y: 0.2, z: e.z, r: r * 1.1, rim: true, up: [h * 2, h * 3.4], drag: 2, life: [0.3, 0.5], size: [0.25, 0.5], stretch: 1.4, color, hdr: 1.7 });
};
const shield = (color: string): Draw => (st, e) => { ward(st.k, e.x, e.z, heightAt(st, e.x, e.z), Math.min(1.5, e.r), color); motes(st.k, e.x, e.z, Math.min(1.4, e.r), 6, color); };
/** Ruf eines Helden: ein einziger dünner Ring zeigt die Reichweite */
const call = (color: string): Draw => (st, e) => { const k = st.k; k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color, life: 0.5, hdr: 1.4, from: 0.15 }); k.emit({ sprite: SPR.streak, n: 20, x: e.x, y: 1.4, z: e.z, r: 0.7, rim: true, speed: [6, 11], up: [0, 1], drag: 4, life: [0.2, 0.35], size: [0.35, 0.6], stretch: 1.2, color, hdr: 1.6 }); dust(k, e.x, e.z, 1, 9, 0.55); };
/** Ruf eines Gegners: Laub, Fetzen oder Funken stieben auf, kein Bodenring (nichts, dem man ausweichen müsste) */
const howl = (sprite: number, color: string, color2: string): Draw => (st, e) => { const k = st.k; k.emit({ sprite, n: 22, x: e.x, y: 0.6, z: e.z, r: 1.1, rim: true, speed: [1.5, 5], up: [1.5, 4.5], drag: 1.6, gravity: 2, life: [0.6, 1.1], size: [0.22, 0.42], color, color2, spin: 3 }); dust(k, e.x, e.z, 1.2, 9, 0.7); };
/** Gegner stärkt die Seinen: Glut fliegt zu jedem Verbündeten und wird dort zum Zeichen über dem Kopf */
const rally: Draw = (st, e) => {
  const k = st.k; k.emit({ sprite: SPR.flame, n: 6, x: e.x, y: heightAt(st, e.x, e.z), z: e.z, r: 0.3, up: [1, 2.2], life: [0.3, 0.5], size: [0.3, 0.55], grow: 0.5, color: TINT.gold, color2: ELEM.fire.dark, hdr: 1.4, keep: true });
  const src = at(st, e.x, e.z); let n = 0; if (st.s) for (const a of st.s.state.actors) {
    const L = Math.hypot(a.x - e.x, a.z - e.z); if (a.dead || (src && a.team !== src.team) || (!src && a.team !== 'foes') || L > e.r || n >= 10) continue; n++; const T = 0.2 + L * 0.03, sign = () => { const b = st.actor(a.id); if (b) mightSign(k, b); }; if (L < 0.4) { sign(); continue; }
    k.emit({ sprite: SPR.streak, n: 5, x: e.x, y: 1.6, z: e.z, r: 0.12, dir: Math.atan2(a.x - e.x, a.z - e.z), spread: 0.02, speed: L / T, up: 1.5, gravity: 3 / T, delay: [0, 0.12], life: T, size: [0.25, 0.4], stretch: 1.2, color: '#ffb040', hdr: 1.8 }); st.later(T + 0.05, sign);
  }
};
/** Zeichen „gestärkt" über dem Kopf */
const mightSign = (k: FxKit, a: Actor) => { k.emit({ sprite: SPR.flame, n: 1, x: a.x, y: tall(a) + 0.45, z: a.z, up: 0.5, life: 0.7, size: 0.62, grow: 0.8, spin: 0, color: TINT.gold, color2: ELEM.fire.dark, hdr: 1.4, keep: true }); k.emit({ sprite: SPR.streak, n: 4, x: a.x, y: tall(a) * 0.6, z: a.z, r: 0.45 * a.scale, rim: true, up: [1.2, 2.4], life: [0.3, 0.5], size: [0.16, 0.28], stretch: 1.2, color: '#ffb040', hdr: 1.8 }); };

// ------------------------------------------------------------ Entladungen
const explosion: Draw = (st, e, c) => { nova(st, e.element, e.x, e.z, e.r, 1.3); chips(st.k, e.x, e.z, e.r * 0.8, 8, 7, TINT.smoke); dust(st.k, e.x, e.z, e.r * 0.5, 7, 0.8, TINT.smoke); st.light(e.x, 1.2, e.z, c.main, 30, e.r + 5, 0.3); st.k.ctx.shake(e.x, e.z, 0.35); st.k.ctx.shock(e.x, e.z, 0.35); };
const spray: Draw = (st, e) => { // Wasser: Tropfen und Schaumbögen in der Trefferform
  const k = st.k, s = shapeOf(st, e), dir = e.dir ?? 0, c = s.k === 'cone' ? { dir, spread: s.arc * 0.46 } : {}; k.emit({ sprite: SPR.splat, n: 12 + e.r * 3, x: e.x, y: 0.4, z: e.z, r: 0.5, rim: true, ...c, speed: [e.r * 0.8, e.r * 2.1], up: [2, 5], gravity: 13, drag: 1, life: [0.4, 0.75], size: [0.14, 0.38], color: TINT.water, color2: '#3a7a96', hdr: 1.2 });
  if (s.k === 'cone') k.decal({ sprite: SPR.fan, x: e.x, z: e.z, r: e.r, rot: -dir, form: s.arc / 2, color: TINT.water, life: 0.45, hdr: 1.2, from: 1 }); else { k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: TINT.water, life: 0.45, hdr: 1.2, from: 0.3 }); k.decal({ sprite: SPR.splat, x: e.x, z: e.z, r: e.r * 0.6, color: '#2d5f78', life: 0.9, alpha: 0.45, from: 0.5 }); }
};
/** Dornen oder Zacken stoßen aus dem Boden */
const thorns = (color: string, color2: string): Draw => (st, e) => { const k = st.k; k.emit({ sprite: SPR.shard, n: 8 + e.r * 4, x: e.x, y: 0.3, z: e.z, r: e.r * 0.9, delay: [0, 0.08], up: [0.6, 1.5], drag: 6, life: [0.35, 0.6], size: [0.5, 1.1], spin: 0, color, color2, hdr: 1.1 }); dust(k, e.x, e.z, e.r * 0.6, 8, 0.6); chips(k, e.x, e.z, e.r * 0.7, 6, 4); k.decal({ sprite: SPR.cracks, x: e.x, z: e.z, r: e.r * 0.9, color: color2, life: 1.2, from: 1 }); };
/** Seelen steigen an Punkten auf einem Kreis aus dem Boden */
function rising(st: Stage, x: number, z: number, r: number, n: number, color: string, el: Element = 'spirit') { const k = st.k; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.3, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; st.later(i * 0.025, () => { k.decal({ sprite: SPR.cracks, x: px, z: pz, r: 0.8, color, life: 0.9, hdr: 1.5, from: 1 }); k.emit({ sprite: SPR.flame, n: 2, x: px, y: 0.3, z: pz, r: 0.15, up: [2, 3.6], drag: 1, life: [0.4, 0.65], size: [0.55, 0.85], grow: 0.45, color, color2: ELEM[el].dark, hdr: 1.5 }); chips(k, px, pz, 0.4, 2, 3); }); } }
/** Kreis öffnet sich: eine Rune, Materie, Licht */
const summon: Draw = (st, e, c) => { const k = st.k; k.decal({ sprite: SPR.rune, x: e.x, z: e.z, r: Math.min(2.6, e.r), color: c.main, life: 0.6, hdr: 1.6, from: 0.6 }); rising(st, e.x, e.z, e.r * 0.8, 5, c.main, e.element); st.light(e.x, 1, e.z, c.main, 16, 7, 0.5); };
/** Bodenzeichen der Spielwelt: Ring, Lichtfunken, Säulchen */
const omen = (color?: string): Draw => (st, e, c) => { const k = st.k, q = color ?? c.main; k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: q, life: 0.55, hdr: 1.5, from: 0.2 }); motes(k, e.x, e.z, e.r * 0.6, 8 + e.r * 3, q); st.light(e.x, 1.2, e.z, q, 16, e.r + 4, 0.5); };
const release: Draw = (st, e, c) => { rising(st, e.x, e.z, Math.min(1.6, e.r * 0.4), 5, c.main); omen()(st, e, c); };
/** Klingenlicht am Ziel: gekreuzte schmale Schnitte */
const cut = (n: number, color: string): Draw => (st, e, c) => { const k = st.k, d = e.dir ?? 0; for (let i = 0; i < n; i++) st.later(i * 0.05, () => k.slash(e.x - Math.sin(d) * 0.7, 1.1, e.z - Math.cos(d) * 0.7, d, Math.min(2, e.r), 1.7, i % 2 ? c.main : color, 0.2, { side: i % 2 ? 1 : -1, tilt: i % 2 ? 0.7 : -0.7, width: 0.26, hdr: 1.8 })); sprinkle(st, e.element, e.x, 1, e.z, 0.4, 4); };
const sparks = (n = 4): Draw => (st, e, c) => { const a = rnd(0, TAU), s = shapeOf(st, e), an = s.k === 'cone' ? (e.dir ?? 0) + rnd(-0.5, 0.5) * s.arc : a; st.k.emit({ sprite: SPR.streak, n, x: e.x + Math.sin(an) * e.r * 0.75, y: 1, z: e.z + Math.cos(an) * e.r * 0.75, dir: an + 1.4, spread: 0.6, speed: [2, 6], up: [0.4, 2.4], gravity: 9, life: [0.15, 0.3], size: [0.2, 0.36], stretch: 1, color: c.main, hdr: 1.8 }); };
/** Schildstoß: kurzer Stoßstreifen, Funken an der Schildkante, Staub nach vorn */
const bash = (p: number): Draw => (st, e) => {
  const k = st.k, d = e.dir ?? 0, sx = Math.sin(d), sz = Math.cos(d), x = e.x + sx * 0.9, z = e.z + sz * 0.9; for (const s of [-0.5, 0, 0.5]) k.lance(x + sz * s, 0.95, z - sx * s, d + s * 0.5, (e.r - 0.6) * (s ? 0.75 : 1), 0.2, '#ffe4b4', 0.2, 1.6);
  for (const s of [-1, 1]) k.emit({ sprite: SPR.streak, n: 6 * p, x: x + sz * s * 0.45, y: 1.1, z: z - sx * s * 0.45, dir: d + s * 0.7, spread: 0.5, speed: [4, 9], up: [0.5, 3], gravity: 12, life: [0.15, 0.28], size: [0.2, 0.36], stretch: 1.1, color: '#ffd070', color2: ELEM.fire.dark, hdr: 2 });
  k.emit({ sprite: SPR.smoke, n: 7 * p, x, y: 0.3, z, r: 0.35, dir: d, spread: 0.75, speed: [4, 8], up: [0.2, 0.8], drag: 5, life: [0.2, 0.3], size: [0.4, 0.75], grow: 1.6, color: TINT.dust, color2: TINT.dustLo, alpha: 0.85 }); if (p > 1) chips(k, x + sx, z + sz, 0.8, 8, 4.5); k.ctx.shake(x, z, 0.12 * p);
};
/** Stoß aus Licht oder Kraft entlang einer Bahn */
const ray = (color: string, core: string): Draw => (st, e) => {
  const k = st.k, s = shapeOf(st, e), d = e.dir ?? 0, L = e.r, sx = Math.sin(d), sz = Math.cos(d), w = s.k === 'rect' ? s.w : 1.4; k.lance(e.x + sx * 0.6, 1.1, e.z + sz * 0.6, d, L - 0.6, w * 0.42, color, 0.3, 1.8); k.beam(e.x + sx * 0.6, 1.1, e.z + sz * 0.6, e.x + sx * L, 1, e.z + sz * L, core, 0.09, 0.22, 0.12);
  for (const q of [-1, 1]) k.emit({ sprite: SPR.streak, n: 7, x: e.x + (sx * L) / 2 + (sz * q * w) / 2, y: 0.5, z: e.z + (sz * L) / 2 - (sx * q * w) / 2, r: L * 0.4, dir: d, spread: 0.06, speed: [5, 11], drag: 3, life: [0.2, 0.34], size: [0.3, 0.55], stretch: 1.4, color, hdr: 1.7 }); strike(st, e.element, e.x + sx * L, 1, e.z + sz * L, d, 1); st.light(e.x + sx * L * 0.5, 1.3, e.z + sz * L * 0.5, color, 22, 9, 0.25);
};
const shatter: Draw = (st, e, c) => { const k = st.k; k.emit({ sprite: SPR.shard, n: 14 + e.r * 2, x: e.x, y: 1, z: e.z, r: 0.5, rim: true, speed: [2, 3 + e.r], up: [1.5, 5], gravity: 13, life: [0.45, 0.8], size: [0.2, 0.5], color: c.core, color2: c.dark, hdr: 1.3, spin: 6 }); st.light(e.x, 1.2, e.z, c.main, 22, e.r + 4, 0.3); };
const heal = TINT.heal;
/** Einschlag eines Geschosses; r > 1 heißt Fläche */
const impact = (st: Stage, e: FxEv, look: string) => {
  const k = st.k, d = (e.dir ?? 0) + Math.PI; if (/arrow|thorn|dagger|knife/.test(look)) { k.emit({ sprite: SPR.star, n: 1, x: e.x, y: 1, z: e.z, life: 0.14, size: 0.9, grow: 0.5, color: ELEM[e.element].core, hdr: 2.2 }); k.emit({ sprite: SPR.streak, n: 5, x: e.x, y: 1, z: e.z, dir: d, spread: 0.9, speed: [2, 6], up: [0.5, 2.5], gravity: 9, life: [0.15, 0.3], size: [0.2, 0.36], stretch: 0.8, color: '#e8dcc0', color2: TINT.dustLo, hdr: 1.5 }); if (e.element !== 'physical') sprinkle(st, e.element, e.x, 1, e.z, 0.2, 3); return; }
  if (e.r > 1.1) return e.element === 'physical' ? ground(st, e.x, e.z, e.r, e.element, e.r > 2) : nova(st, e.element, e.x, e.z, e.r, 1); strike(st, e.element, e.x, 1, e.z, d, 1); st.light(e.x, 1, e.z, ELEM[e.element].main, 10, 6, 0.2);
};

const NAMED: Record<string, Draw> = {
  // Körperliche Einschläge
  slam, forge_slam: slam, totem_slam: slam, king_shockwave: slam, epicenter: slam, iron_answer: slam, judgement_leap: slam, aftershock: slam, earthsplitter: slam, wrath_wave: slam, forge_strike: slam, shockwave: slam, quake: slam, ground_wave: slam,
  wall_crash(st, e) { ground(st, e.x, e.z, e.r, 'physical', true); chips(st.k, e.x, e.z, 1.2, 12, 6); }, wall_crumble(st, e) { dust(st.k, e.x, e.z, 1.2, 14, 1); chips(st.k, e.x, e.z, 1.6, 18, 6); },
  thorn_snare: thorns('#a9c46a', '#2c3d16'), thorn_burst: thorns('#7a4ab8', '#150a26'), thorns: thorns('#c9d2e0', '#2a2d36'),
  shield_bash: bash(1), shield_crush: bash(1.6), boulder(st, e) { dust(st.k, e.x, e.z, 0.6, 6, 0.7); }, // Flug: projectiles.ts, Einschlag: Zone „boulder"
  iron_charge(st, e) { const k = st.k, d = e.dir ?? 0; for (let i = 0; i < 6; i++) st.later(i * 0.055, () => dust(k, e.x + Math.sin(d) * i * 1.1, e.z + Math.cos(d) * i * 1.1, 0.5, 4, 0.7, TINT.dust, d + Math.PI, 0.9)); k.decal({ sprite: SPR.fissure, x: e.x + Math.sin(d) * 3.4, z: e.z + Math.cos(d) * 3.4, r: 3.4, rot: -d, form: 0.16, color: '#e8a050', life: 1.3, hdr: 1.2, from: 1 }); },
  pass_through(st, e) { st.k.lance(e.x - Math.sin(e.dir ?? 0) * 1.6, 1, e.z - Math.cos(e.dir ?? 0) * 1.6, e.dir ?? 0, 3.6, 0.22, '#dfe6f4', 0.22, 1.5); },
  // Klingen
  blade_storm: sparks(4), deathblades: sparks(5), deathblades_end(st, e) { const k = st.k, d = e.dir ?? 0; k.slash(e.x, 1.05, e.z, d, e.r, 2.8, '#ffe4b4', 0.26, { side: 1, tilt: 0.5, width: 0.34 }); k.slash(e.x, 0.9, e.z, d, e.r * 0.9, 2.6, '#c9a4ff', 0.28, { side: -1, tilt: -0.4, width: 0.26 }); dust(k, e.x + Math.sin(d) * e.r * 0.6, e.z + Math.cos(d) * e.r * 0.6, 0.7, 5, 0.5, TINT.dust, d, 0.9); },
  shadow_cut(st, e, c) { st.k.slash(e.x, 1.05, e.z, e.dir ?? 0, e.r, 2.2, c.main, 0.26, { side: 1, tilt: 0.3, width: 0.3 }); sprinkle(st, 'shadow', e.x + Math.sin(e.dir ?? 0) * e.r * 0.7, 1, e.z + Math.cos(e.dir ?? 0) * e.r * 0.7, 0.5, 4); },
  shadowstrike(st, e, c) { cut(2, c.core)(st, e, c); nova(st, 'shadow', e.x, e.z, e.r, 0.6, true); }, shadow_echo_strike: cut(2, '#e8b8ff'), echo_blade: cut(2, '#fff4dc'), dance_cut: cut(1, '#e8b8ff'), execution(st, e, c) { cut(2, '#fff4dc')(st, e, c); ground(st, e.x, e.z, 1.3, 'physical', true); }, execution_reset: buff('#c9a4ff', SPR.streak), execution_dash(st, e, c) { st.k.lance(e.x, 1, e.z, e.dir ?? 0, 5, 0.3, c.main, 0.24, 1.7); vanish(st.k, 'shadow', e.x, e.z, 1.8, true); },
  dance_finale(st, e, c) { nova(st, 'shadow', e.x, e.z, e.r, 1.3, true); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; st.k.slash(e.x + Math.sin(a) * e.r * 0.45, 1, e.z + Math.cos(a) * e.r * 0.45, a, 1.9, 2, i % 2 ? c.main : c.core, 0.26, { side: 1, tilt: 0.3, width: 0.26 }); } },
  night_of_knives(st, e, c) { const k = st.k; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; vanish(k, 'shadow', e.x + Math.sin(a) * 1.6, e.z + Math.cos(a) * 1.6, 1.8, false); k.slash(e.x + Math.sin(a) * 1.7, 1.1, e.z + Math.cos(a) * 1.7, a, 1.7, 2.2, c.main, 0.28, { side: 1, tilt: 0.5, width: 0.26 }); } k.decal({ sprite: SPR.rune, x: e.x, z: e.z, r: 2.4, color: c.main, life: 0.55, hdr: 1.6, from: 0.5 }); k.emit({ sprite: SPR.ash, n: 22, x: e.x, y: 0.6, z: e.z, r: 1.6, rim: true, speed: [1, 4], up: [0.6, 2.6], drag: 2, life: [0.35, 0.6], size: [0.45, 0.85], color: '#2a0d4c', color2: TINT.ink }); },
  // Feuer
  explosion, ignition: explosion, burning_death: explosion, last_ember: explosion, ember_oath: wave(1.1), white_heat_nova: wave(1.4, true), chain_break: explosion, cleanse: buff('#ffb040', SPR.flame), vigil_done: buff('#ffd070'), rest: buff('#ffc070'), set_ash_voices(st, e, c) { explosion(st, e, c); embers(st.k, e.x, e.z, e.r, 14); },
  meteor_impact(st, e) { const k = st.k; chips(k, e.x, e.z, e.r * 0.8, 16, 8, '#5a4a48'); dust(k, e.x, e.z, e.r * 0.6, 9, 1, TINT.smoke); st.light(e.x, 1.6, e.z, ELEM.fire.main, 46, e.r * 2 + 4, 0.4); k.ctx.shock(e.x, e.z, 0.5); }, // Flamme, Kranz und Krater zeichnet die Zone
  wrath_of_oath(st, e) { nova(st, 'fire', e.x, e.z, e.r, 0.9, true); dust(st.k, e.x, e.z, 1.6, 10, 0.8); }, oath_fury: buff('#ffb040'), /* Schild bricht: Scherben und ein Ring nach außen, keine Hülle – die hieße „geschützt“ */ shield_break(st, e, c) { shatter(st, { ...e, r: 3 }, c); st.k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: 3, color: c.core, life: 0.4, hdr: 1.4, from: 0.35 }); st.k.emit({ sprite: SPR.impact, n: 1, x: e.x, y: heightAt(st, e.x, e.z) * 0.55, z: e.z, life: 0.22, size: 2.6, grow: 1.5, color: c.main, hdr: 1.8 }); },
  // Eis und Wasser
  frost_nova: wave(1.2), frost_spread: wave(0.8), absolute_zero(st, e, c) { nova(st, 'ice', e.x, e.z, e.r, 1.3); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; spikes(st.k, e.x + Math.sin(a) * e.r * 0.7, e.z + Math.cos(a) * e.r * 0.7, 0.8, 4, 1.5, 0.05); } st.k.ctx.shock(e.x, e.z, 0.6); st.light(e.x, 2, e.z, c.main, 40, 14, 0.5); },
  water_lash: spray, water_burst: spray, flood_burst: spray, splash: spray, tide_call: spray, water_wave(st, e) { const k = st.k, dir = e.dir ?? 0; for (let i = 0; i < 4; i++) st.later(i * 0.06, () => { const t = 0.8 + (i / 4) * e.r; k.slash(e.x + Math.sin(dir) * (t - 1.4), 0.35 + i * 0.1, e.z + Math.cos(dir) * (t - 1.4), dir, 2.3, 1.7, TINT.water, 0.42, { side: i % 2 ? 1 : -1, width: 0.45, hdr: 1.3, tilt: 0.15 }); }); k.emit({ sprite: SPR.splat, n: 18, x: e.x, y: 0.4, z: e.z, r: 1, dir, spread: 0.35, speed: [e.r * 0.9, e.r * 2.4], up: [2, 5], gravity: 13, drag: 1, life: [0.45, 0.8], size: [0.16, 0.42], color: TINT.water, color2: '#3a7a96', hdr: 1.3 }); },
  steam(st, e) { steam(st, e.x, e.z, e.r); }, mirror_rise(st, e) { shatter(st, { ...e, r: 1 }, ELEM.ice); spikes(st.k, e.x, e.z, 1, 7, 1.3); }, mirror_break: shatter, mirror_ward: shield('#a8e0ff'),
  // Arkanes
  phase_burst: wave(0.9, true), prism_tear: wave(0.8, true), surge_cast: wave(0.8, true), surge_ready: buff(ELEM.arcane.main, SPR.rune), arcane_beam: ray(ELEM.arcane.main, ELEM.arcane.core), mirror_beam: ray(ELEM.arcane.main, ELEM.arcane.core), rune_ring(st, e, c) { nova(st, e.element, e.x, e.z, e.r, 1); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; st.k.emit({ sprite: SPR.rune, n: 1, x: e.x + Math.sin(a) * 1.2, y: 0.9, z: e.z + Math.cos(a) * 1.2, dir: a, spread: 0, speed: e.r * 1.6, drag: 2, life: 0.45, size: 0.6, spin: 2, color: c.main, hdr: 1.7 }); } },
  cursed_chapter(st, e, c) { const k = st.k; k.decal({ sprite: SPR.rune, x: e.x, z: e.z, r: e.r, color: c.main, life: 0.6, hdr: 1.6, from: 0.7 }); k.emit({ sprite: SPR.leaf, n: 12, x: e.x, y: 0.3, z: e.z, r: e.r * 0.7, speed: [0.4, 1.6], up: [1.8, 4], drag: 1.2, gravity: 2, life: [0.6, 1], size: [0.3, 0.5], color: TINT.bone, color2: '#6a5a8a', spin: 4 }); nova(st, e.element, e.x, e.z, e.r, 0.7, true); },
  lightning_strike(st, e) { sprinkle(st, 'lightning', e.x, 0.4, e.z, 0.6, 1); if (st.room(e.x, e.z, 0.25, 2)) { st.k.beam(e.x + rnd(-0.8, 0.8), 8, e.z + rnd(-0.8, 0.8), e.x, 0.1, e.z, ELEM.lightning.main, 0.16, 0.26, 0.9); mark(st.k, 'lightning', e.x, e.z, 1, 1.4); strike(st, 'lightning', e.x, 0.4, e.z, 0, 0.8); st.light(e.x, 1.5, e.z, ELEM.lightning.main, 22, 8, 0.2); } }, chain, chain_lightning: chain,
  // Schatten und Finsternis
  implosion(st, e, c) { collapse(st, e.x, e.z, e.r, c.main, e.element); }, bursting_husk: wave(0.9), snare_burst(st, e) { nova(st, 'shadow', e.x, e.z, e.r, 0.9); thorns('#7a4ab8', '#150a26')(st, { ...e, r: e.r * 0.6 }, ELEM.shadow); }, eclipse_eye: wave(0.8, true), void_sweep: wave(1.1), first_shadow: wave(0.7, true), lament: wave(1.1), lament_round: wave(1), dark_bite: sparks(6),
  eclipse_nova(st, e) { eclipse(st, e.x, e.z, e.r, 1); }, eclipse_dusk(st, e) { eclipse(st, e.x, e.z, Math.min(12, e.r), 1); }, eclipse_burst(st, e) { nova(st, 'shadow', e.x, e.z, e.r, 1.2); embers(st.k, e.x, e.z, e.r * 0.8, 10, TINT.gold); }, eclipse_gather(st, e, c) { drawIn(st, e.x, e.z, e.r, c.main, 0.8); st.k.decal({ sprite: SPR.rune, x: e.x, z: e.z, r: 2.6, color: c.main, life: 0.6, hdr: 1.6, from: 0.7 }); }, dance_gather(st, e, c) { drawIn(st, e.x, e.z, 4, c.main, 0.35); },
  eclipse_beam(st, e) { // Finsternisstrahl: dunkler Mantel, heller Kern, der Boden reißt darunter auf
    const k = st.k, dir = e.dir ?? 0, L = e.r, sx = Math.sin(dir), sz = Math.cos(dir); k.beam(e.x + sx * 0.6, 1.2, e.z + sz * 0.6, e.x + sx * L, 0.9, e.z + sz * L, TINT.eclipse, 0.42, 0.45, 0.12); k.beam(e.x + sx, 1.2, e.z + sz, e.x + sx * L, 0.9, e.z + sz * L, '#f0dcff', 0.1, 0.28, 0.6); k.emit({ sprite: SPR.impact, n: 1, x: e.x + sx * 0.7, y: 1.2, z: e.z + sz * 0.7, life: 0.3, size: 1.6, grow: 1.3, color: TINT.eclipse, hdr: 2 });
    k.decal({ sprite: SPR.fissure, x: e.x + (sx * L) / 2, z: e.z + (sz * L) / 2, r: L / 2, rot: -dir, form: 1.3 / L, color: TINT.eclipse, life: 1.5, hdr: 1.8, from: 1 }); for (let i = 1; i < 6; i++) { const t = (i / 5.5) * L, x = e.x + sx * t, z = e.z + sz * t; st.later(i * 0.025, () => sprinkle(st, 'shadow', x, 0.6, z, 0.5, 3)); if (i % 2) st.light(x, 1.2, z, TINT.eclipse, 18, 7, 0.35); } k.ctx.shake(e.x, e.z, 0.3); },
  miststep(st, e) { vanish(st.k, 'shadow', e.x, e.z, 1.8, true); smoke(st, e.x, e.z, e.r); }, smoke(st, e) { smoke(st, e.x, e.z, e.r); }, mist_veil(st, e) { smoke(st, e.x, e.z, e.r, '#a8b4b8'); }, curse_bind: flow('#8a35e8', '#e8b8ff', 0, 'shadow'), hunger: buff('#8a35e8', SPR.ash), obelisk_wrong: wave(0.6, true), blood_rite(st, e) { nova(st, 'shadow', e.x, e.z, e.r, 0.8, true); st.k.emit({ sprite: SPR.splat, n: 14, x: e.x, y: 0.5, z: e.z, r: 0.5, speed: [1, 4], up: [2, 5], gravity: 12, life: [0.4, 0.8], size: [0.14, 0.32], color: TINT.blood }); }, trade: buff('#c9a4ff', SPR.ash), dice_lose: buff('#8a35e8', SPR.ash), rift_close(st, e, c) { collapse(st, e.x, e.z, e.r * 0.6, c.main, 'arcane'); },
  // Gift
  plague_burst: wave(1.1), venom_fan(st, e) { fan(st, 'poison', e.x, e.z, e.dir ?? 0, e.r, 1.1, 0.5); }, poison_leap: leap(ELEM.poison.main), curse_leap: leap(ELEM.shadow.main), shadow_echo_leap: leap(ELEM.shadow.main),
  // Geister
  soul_wave: wave(1.1, true), soul_exchange: wave(1, true), spirit_arrival(st, e, c) { nova(st, 'spirit', e.x, e.z, e.r, 0.9, true); rising(st, e.x, e.z, 1, 3, c.main); }, last_breath: wave(0.8, true), soulbell(st, e) { call(TINT.soul)(st, { ...e, r: e.r }, ELEM.spirit); motes(st.k, e.x, e.z, e.r * 0.5, 14, TINT.soul); },
  grave_grasp(st, e, c) { rising(st, e.x, e.z, e.r * 0.65, 8, c.main); st.k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: c.main, life: 0.5, hdr: 1.5, from: 0.5 }); dust(st.k, e.x, e.z, e.r * 0.6, 10, 0.7); }, soul_rise(st, e, c) { rising(st, e.x, e.z, 0.1, 1, c.main); motes(st.k, e.x, e.z, 0.5, 5, c.main); },
  army_of_lost(st, e, c) { nova(st, 'spirit', e.x, e.z, e.r, 0.9, true); rising(st, e.x, e.z, e.r * 0.72, 9, c.main); }, requiem(st, e, c) { const k = st.k; k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: c.main, life: 0.58, hdr: 1.5, from: 0.12 }); k.emit({ sprite: SPR.flame, n: 34, x: e.x, y: 0.7, z: e.z, r: 1.8, rim: true, speed: [e.r * 1.6, e.r * 2.6], up: [0.2, 1.2], drag: 2, life: [0.45, 0.6], size: [0.5, 0.95], grow: 0.6, stretch: 0.3, color: c.main, color2: c.dark, hdr: 1.5 }); rising(st, e.x, e.z, 3.6, 6, c.main); k.emit({ sprite: SPR.leaf, n: 16, x: e.x, y: 0.5, z: e.z, r: 2.4, rim: true, speed: [1, 4], up: [1.5, 4], drag: 1.2, life: [0.7, 1.1], size: [0.18, 0.32], color: TINT.bone, color2: c.main, spin: 3 }); },
  bulwark(st, e, c) { // Schildkranz: Platten aus Licht stoßen am Rand aus dem Boden
    const k = st.k; k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: '#ffd58a', life: 0.55, hdr: 1.5, from: 0.25 }); dust(k, e.x, e.z, e.r * 0.5, 18, 1); chips(k, e.x, e.z, e.r * 0.7, 14, 6); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = e.x + Math.sin(a) * e.r * 0.94, z = e.z + Math.cos(a) * e.r * 0.94; st.later(0.1 + i * 0.012, () => { k.emit({ sprite: SPR.shard, n: 1, x, y: 0.9, z, up: 0.7, drag: 4, life: 0.5, size: 1.7, spin: 0, color: i % 2 ? '#ffe6b4' : '#ffd58a', color2: '#7a4a12', hdr: 1.3 }); dust(k, x, z, 0.3, 2, 0.5); }); } st.light(e.x, 2, e.z, c.main, 30, 12, 0.5); },
  soul_drain: flow('#a24bff', '#e8ccff', 0, 'shadow'), blood_drain: flow('#8e1626', '#ffc0c8', 0, 'shadow'), soul_link: flow(TINT.soul, '#e8fff6'), soul_bind: flow(TINT.soul, '#e8fff6', 0.15), oath_link: flow('#ffd58a', '#fff4dc'), life_return: flow(heal, '#f4ffe6'), soul_return: flow(heal, '#f4ffe6'), heal_beam: flow(heal, '#f4ffe6'), mend_beam: flow(heal, '#f4ffe6'), ward_beam: flow('#7fb0ff', '#e6f0ff'),
  soul_release: release, echo_rest: release, light_fades(st, e, c) { drawIn(st, e.x, e.z, Math.min(4, e.r), c.main, 0.5); }, wisp_touch: buff(TINT.soul, SPR.glow), soul_choir: buff(TINT.soul, SPR.glow), grave_choir(st, e, c) { rising(st, e.x, e.z, 0.6, 3, c.main); },
  // Heilung und Stärkung
  heal: buff(heal, SPR.leaf, '#2f5a2c'), potion: buff(heal, SPR.bubble, '#2f5a2c'), regen: buff(heal, SPR.leaf, '#2f5a2c'), benediction: buff(heal, SPR.leaf, '#2f5a2c'), wish: buff('#ffd58a', SPR.star), bless: buff('#ffd070', SPR.star), shrine_bless(st, e, c) { omen('#ffd58a')(st, e, c); }, dice_win: buff('#ffd070', SPR.star), scales_tip: buff('#ffd58a', SPR.star), oath: buff('#ffd58a', SPR.rune),
  enrage: buff(TINT.gold, SPR.flame, ELEM.fire.dark), empower: buff('#ffc04a', SPR.flame, ELEM.fire.dark), haste: buff('#9cc4ff', SPR.streak), charge_ready: buff('#ffd58a', SPR.streak), ambush_ready: buff('#c9a4ff', SPR.ash), oath_alone: buff('#ffd58a', SPR.rune), last_stand: buff('#ffd58a', SPR.star), last_watch: buff(TINT.soul, SPR.star),
  // Schutz
  shield: shield('#7fb0ff'), protect: shield('#7fb0ff'), shield_gain: shield('#7fb0ff'), unyielding: shield('#ffd08a'), perfect_dodge: buff('#9cc4ff', SPR.streak), ward(st, e, c) { call('#7fb8ff')(st, e, c); }, warding_banner(st, e) { st.k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: '#ffd58a', life: 0.55, hdr: 1.5, from: 0.2 }); dust(st.k, e.x, e.z, 0.6, 7, 0.6); chips(st.k, e.x, e.z, 0.6, 6, 4); }, shot_absorbed(st, e, c) { st.k.emit({ sprite: SPR.ring, n: 1, x: e.x, y: 1.1, z: e.z, life: 0.24, size: 0.5, grow: 2.2, color: c.main, hdr: 1.6 }); }, set_last_oath: shield('#ffd58a'), reflect(st, e, c) { flow(c.main, c.core, 0.2)(st, e, c); strike(st, e.element, e.x, 1.1, e.z, e.dir ?? 0, 1); },
  // Rufe und Zeichen
  rally, taunt: call('#ffd38a'), challenge: call('#ffd38a'), stag_call: howl(SPR.leaf, '#8aa05a', '#3a4a2a'),
  mark(st, e) { const k = st.k, h = heightAt(st, e.x, e.z); k.emit({ sprite: SPR.rune, n: 1, x: e.x, y: h + 0.5, z: e.z, life: 0.7, size: 1.4, grow: 0.5, spin: 1.5, color: '#c05bff', hdr: 1.8, keep: true }); k.emit({ sprite: SPR.star, n: 1, x: e.x, y: h + 0.5, z: e.z, delay: 0.25, life: 0.24, size: 1, grow: 0.4, spin: 0, color: TINT.gold, hdr: 2, keep: true }); },
  markprey(st, e, c) { NAMED.mark!(st, e, c); if (e.x2 !== undefined) st.k.lance(e.x2, 1.1, e.z2!, Math.atan2(e.x - e.x2, e.z - e.z2!), Math.hypot(e.x - e.x2, e.z - e.z2!), 0.14, '#c05bff', 0.24, 1.7); }, prey_claimed: flow('#c05bff', '#f0dcff', 0, 'shadow'),
  // Beschwören, Auftauchen, Spielwelt
  blink, shadowstep: blink, companion_step: blink, step: blink, tide_step: blink, mist_step: blink, fold_step: blink, summon_circle: summon, summon, portal_pull: summon, summon_fade(st, e) { vanish(st.k, e.element, e.x, e.z, 1.6, true); },
  seal_complete(st, e, c) { const k = st.k; k.decal({ sprite: SPR.rune, x: e.x, z: e.z, r: e.r, color: '#ffe0a0', life: 0.6, hdr: 1.7, from: 1 }); k.pillar(e.x, e.z, 6, e.r * 0.4, c.main, 0.6, 1.8); motes(k, e.x, e.z, e.r * 0.8, 18, '#ffe0a0'); k.ctx.shock(e.x, e.z, 0.4); st.light(e.x, 2, e.z, '#ffe0a0', 30, 10, 0.5); }, seal_break(st, e, c) { shatter(st, { ...e, r: Math.min(4, e.r) }, c); omen('#ffd58a')(st, e, c); }, obelisk_right: omen('#ffd58a'),
  rune_on: omen(), rune_off(st, e) { st.k.emit({ sprite: SPR.smoke, n: 3, x: e.x, y: 0.3, z: e.z, r: 0.4, up: [0.4, 1], life: [0.35, 0.6], size: [0.4, 0.6], grow: 1.4, color: TINT.smoke, color2: TINT.ink }); }, chest_open(st, e) { motes(st.k, e.x, e.z, 0.7, 10, TINT.gold); }, harvest(st, e) { chips(st.k, e.x, e.z, 0.7, 7, 4, '#a8c8e8'); },
  heart_collapse(st, e, c) { drawIn(st, e.x, e.z, Math.min(9, e.r), c.main, 0.1); st.later(0.34, () => eclipse(st, e.x, e.z, e.r, 1)); },
};
NAMED.void_heart = NAMED.pull = NAMED.void_implosion = NAMED.implosion!; NAMED.mirror = NAMED.reflect!;

/** Dampf oder Nebel: Ballen quellen vom Rand der Mitte nach außen, dazwischen steigen Schwaden auf */
export function steam(st: Stage, x: number, z: number, r: number, color = '#e8e2d4', color2 = '#8f98a4') { const k = st.k; k.emit({ sprite: SPR.smoke, n: 8 + r * 3, x, y: 0.5, z, r: r * 0.3, rim: true, speed: [r * 1.4, r * 2.4], up: [0.3, 1.4], drag: 3.4, life: [0.45, 0.8], size: [0.7, 1.25], grow: 1.5, color, color2, spin: 0.6, alpha: 0.9 }); k.emit({ sprite: SPR.smoke, n: 6, x, y: 0.7, z, r: r * 0.55, delay: [0.05, 0.2], up: [2.2, 4], drag: 1.4, life: [0.5, 0.85], size: [0.45, 0.8], grow: 1.7, color, color2, alpha: 0.8 }); }
const smoke = (st: Stage, x: number, z: number, r: number, color = '#6a6478') => { for (let i = 0; i < 2; i++) dust(st.k, x, z, r * (0.35 + i * 0.3), 6 + i * 4, 1, color); st.k.emit({ sprite: SPR.ash, n: 10, x, y: 0.5, z, r: r * 0.6, up: [0.4, 1.6], life: [0.4, 0.7], size: [0.4, 0.7], color: '#2a0d4c', color2: TINT.ink }); };
/** Sog zur Mitte über `dur` Sekunden */
const drawIn = (st: Stage, x: number, z: number, r: number, color: string, dur: number) => { const k = st.k, T = 0.36, v = -(r - 1) / T; k.emit({ sprite: SPR.streak, n: 14 + r * 3, x, y: 0.7, z, r, rim: true, speed: [v, v * 0.85], up: [0, 0.6], delay: [0, dur], life: T, size: [0.45, 0.85], stretch: 1.4, color, hdr: 1.7 }); k.emit({ sprite: SPR.ash, n: 12 + r * 2, x, y: 0.8, z, r: r * 0.9, rim: true, speed: [v * 0.8, v * 0.6], delay: [0, dur], life: T, size: [0.5, 0.95], stretch: 0.6, color: '#2a0d4c', color2: TINT.ink }); };
/** Kollaps: alles stürzt nach innen, dann Entladung */
export function collapse(st: Stage, x: number, z: number, r: number, color: string, el: Element) {
  const k = st.k; drawIn(st, x, z, r, color, 0.06); k.decal({ sprite: SPR.splat, x, z, r: r * 0.6, color: '#1a0630', life: 1.1, alpha: 0.6, from: 1.3 }); st.later(0.32, () => { nova(st, el, x, z, r * 0.95, 1.1, true); k.ctx.shock(x, z, 0.7); k.ctx.shake(x, z, 0.35); });
}
/** Finsterniswelle: die schwarze Sonne steht über der Szene, ein Ring läuft aus, Schattenfetzen und Strahlen fallen herab */
export function eclipse(st: Stage, x: number, z: number, r: number, p: number) {
  const k = st.k, y = 4.4 + p * 0.6, R = Math.min(9, r); const orb = (sprite: number, size: number, life: number, color: string, hdr: number, spin = 0) => k.emit({ sprite, n: 1, x, y, z, life, size: size * p, grow: 1.15, spin, color, hdr, keep: true });
  orb(SPR.impact, 4.2, 0.6, '#ffd58a', 1.8, 0.5); orb(SPR.bubble, 1.75, 0.6, '#ffd58a', 1.6); orb(SPR.splat, 1.5, 0.62, '#0c0618', 1); orb(SPR.glow, 3.4, 0.62, '#0c0618', 1, 0.6);
  k.decal({ sprite: SPR.ring, x, z, r, color: TINT.eclipse, life: 0.58, hdr: 1.8, from: 0.15 }); k.decal({ sprite: SPR.rune, x, z, r: Math.min(4.2, r * 0.5), color: '#ffc27a', life: 0.6, hdr: 1.5, from: 0.5 }); nova(st, 'shadow', x, z, R, 1.2, true);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + rnd(-0.2, 0.2), q = Math.min(6, r * 0.55); k.beam(x, y, z, x + Math.sin(a) * q, 0.2, z + Math.cos(a) * q, TINT.eclipse, 0.1, rnd(0.2, 0.36), 0.7); mark(k, 'arcane', x + Math.sin(a) * q, z + Math.cos(a) * q, 0.9, 1.4); }
  st.flash('#8a35e8', 0.08); k.ctx.shock(x, z, 1.1); k.ctx.shake(x, z, 0.8); st.light(x, 3, z, TINT.eclipse, 70, 18, 0.7);
}

/** Hat dieser Effektname ein eigenes Rezept? (Prüfung in Tests) */
export const hasRecipe = (id: string) => id in NAMED || id.startsWith('impact_') || id.startsWith('break_') || (id.startsWith('syn_') && id.slice(4) in SYNERGY);
export function onFx(st: Stage, e: FxEv) {
  const c = ELEM[e.element] ?? ELEM.arcane, id = e.fx; if (bossFx(st, e)) return; if (id.startsWith('impact_')) return impact(st, e, id.slice(7)); const own = NAMED[id]; if (own) return own(st, e, c);
  if (id.startsWith('syn_')) { const syn = SYNERGY[id.slice(4)]; if (syn) return syn(st, e.x, e.z, e.r); }
  if (id.startsWith('break_')) { dust(st.k, e.x, e.z, 0.5, 5, 0.55); chips(st.k, e.x, e.z, 0.8, 9, 4.5, '#8a6a4a'); return; }
  // Unbekannter Name: neutral in Element und wahrer Form, ohne Deutung des Wortes
  if (e.x2 !== undefined) return flow(c.main, c.core, e.element === 'lightning' ? 0.6 : 0)(st, e, c); if (e.r > 1.1 && (e.dir === undefined || shapeOf(st, e).k !== 'circle')) return wave(0.8)(st, e, c);
  if (e.r > 1.1) return ground(st, e.x + Math.sin(e.dir!) * 0.5, e.z + Math.cos(e.dir!) * 0.5, Math.min(1.6, e.r * 0.5), e.element, false); strike(st, e.element, e.x, 1, e.z, e.dir ?? 0, 1); mark(st.k, e.element, e.x, e.z, 0.9, 1.2);
}
