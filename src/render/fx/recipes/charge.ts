import type { GameSession } from '../../../contracts/app';
import type { AbilityDef } from '../../../contracts/defs';
import type { Actor } from '../../../contracts/sim';
import { lerp } from '../../../core/math';
import { Abilities } from '../../../sim/registry';
import { ELEM, TINT } from '../palette';
import { SPR, type FxKit, type Held } from '../types';
import { TAU, type Stage } from './util';

const RANGE = 17, MOST = 7;
/** Zauber sammeln Kraft, Waffen nicht */
export const isSpell = (d: AbilityDef) => /cast|summon|channel/.test(d.anim);
/** Hat diese Fähigkeit ein sichtbares Ausholen? */
export const charges = (d: AbilityDef, windup: number) => d.slot !== 'light' && windup >= 0.14 && (isSpell(d) || d.element !== 'physical' || d.slot === 'heavy' || (d.slot === 'enemy' && !!d.armored));

/**
 * Ausholen: Sammellicht und Klingenblitz hängen jedes Bild neu am Sockel der Figur. Bricht die Aktion ab oder springt die Figur, sind sie sofort weg bzw. mit ihr gewandert.
 * Zauber ziehen Striche zur Hand, die Glut wächst bis zum Wurf; Waffen zeigen in der letzten Hälfte ein Aufblitzen, das die Klinge entlang zur Spitze wächst.
 */
export function updateCharges(st: Stage, s: GameSession) {
  const k = st.k, f = k.ctx.u.uFocus.value; let n = 0;
  for (const a of s.state.actors) {
    const act = a.action; if (n >= MOST) return; if (!act || act.phase !== 'windup' || a.dead || Math.abs(a.x - f.x) > RANGE || Math.abs(a.z - f.z) > RANGE) continue;
    const d = Abilities.find(act.id); if (!d || !charges(d, act.windup)) continue; const u = Math.min(1, (act.t + s.alpha / 60) / act.windup); n++; draw(st, a, d, u);
  }
}
/** Ein Eintrag für alle gehaltenen Teilchen: Der Vorrat schreibt ihn sofort ab */
const H: Held = { sprite: 0, x: 0, y: 0, z: 0, size: 1, color: '', hdr: 1, alpha: 1, rot: 0, vx: 0, vy: 0, vz: 0, stretch: 0 };
const put = (k: FxKit, sprite: number, x: number, y: number, z: number, size: number, color: string, hdr: number, rot: number, alpha: number, vx = 0, vy = 0, vz = 0, stretch = 0) => { H.sprite = sprite; H.x = x; H.y = y; H.z = z; H.size = size; H.color = color; H.hdr = hdr; H.rot = rot; H.alpha = alpha; H.vx = vx; H.vy = vy; H.vz = vz; H.stretch = stretch; k.hold(H); };
function draw(st: Stage, a: Actor, d: AbilityDef, u: number) {
  const k = st.k, c = ELEM[d.element], spell = isSpell(d), foe = a.team === 'foes', big = Math.sqrt(a.scale), phys = d.element === 'physical', p = st.socket(a, spell && d.anim !== 'cast' ? 'hand' : 'weaponTip'), x = p.x, y = p.y, z = p.z, main = phys ? (foe ? TINT.foe : '#ffe2a8') : c.main;
  if (spell) { // Kern wächst, Striche laufen im Takt von außen hinein
    const n = 6, R = (0.75 + 0.35 * u) * big; for (let i = 0; i < n; i++) { const q = i * 2.399 + a.id, ph = (st.time * 3.1 + i / n) % 1, h = Math.sin(q * 1.7) * 0.5, r = R * (1 - ph * ph) + 0.08, dx = Math.sin(q), dz = Math.cos(q); put(k, d.element === 'shadow' ? SPR.ash : SPR.streak, x + dx * r, y + h * r, z + dz * r, (0.16 + 0.12 * ph) * big, d.element === 'shadow' ? '#6a2ac0' : main, 1.7, 0, Math.min(1, ph * 5), -dx * 4, -h * 4, -dz * 4, 1.4); }
    put(k, SPR.splat, x, y, z, lerp(0.3, 0.72, u) * big, TINT.ink, 1, st.time * 2, 0.9); put(k, SPR.star, x, y, z, lerp(0.3, 0.85, u * u) * big * (1 + 0.08 * Math.sin(st.time * 40)), main, 2, st.time * 1.5, 1);
    k.ctx.lights.hold(x, y, z, main, 5 + 12 * u, 6); return;
  }
  if (u < 0.45) return; const v = (u - 0.45) / 0.55, size = (0.35 + 0.75 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.62)) * big; // Klingenblitz
  put(k, SPR.star, x, y, z, size, foe ? '#ff5a30' : phys ? '#fff4dc' : main, 2.2, v * TAU * 0.12, 1);
  if (!phys && n3(a.id + Math.floor(st.time * 20))) k.emit({ sprite: d.element === 'fire' ? SPR.flame : d.element === 'shadow' ? SPR.ash : SPR.streak, n: 1, x, y, z, r: 0.12, up: [0.6, 1.6], life: [0.2, 0.4], size: [0.2, 0.4], color: main, color2: c.dark, hdr: 1.6 });
}
/** jedes dritte Zwanzigstel */
const n3 = (i: number) => i % 3 === 0;
