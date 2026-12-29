/** Bewegungen der Weberin. Ihr Leib bleibt klein und krumm, die vier Webarme auf dem Rücken holen für sie aus: Jeder Angriff hat eine eigene Stellung der Arme, die man schon beim Ausholen von Weitem erkennt. */
import type { V3 } from '../core/rig';
import type { ClipSet, MoveSet } from '../anim/clips';
import { C, type ClipOpt, type Key } from '../anim/pose';
import { bolder, forge, harder } from './force_kit';
import { lean as W } from './enemies_c_bits';
import { ease } from './morning_kit';

const strike = (heft: number, o: ClipOpt = {}): ClipOpt => ({ strike: true, heft, gaze: 0.6, blend: 0.16, follow: 0.16, ...o }), hold = (dur: number, o: ClipOpt = {}): ClipOpt => ({ phased: false, dur, blend: 0.22, ...o });
const SEAT = { hip: [0, -0.56, -0.06] as V3, hipR: [0.06, 0, 0] as V3, fR: [-0.02, 0.01, -0.08, 0.3], fL: [0.02, 0.01, -0.08, 0.3] };
const SWEEP: Key[] = [
  { u: 0.5, R: [-0.66, -0.3, 0.2], dR: [-0.7, 0.2, 0.6], L: [0.14, -0.4, 0.6], hip: [0, -0.06, -0.05], hipR: [0.06, -0.3, 0], spine: [0.24, -0.2, 0], chest: [0.2, -0.28, 0.04], head: [-0.36, 0.5, 0] },
  { u: 0.86, R: [-0.8, -0.14, -0.1], dR: [-0.9, 0.2, 0.2], L: [0.1, -0.3, 0.64], hip: [-0.04, -0.09, -0.09], hipR: [0.05, -0.5, 0], spine: [0.2, -0.32, 0], chest: [0.14, -0.46, 0.06], head: [-0.34, 0.95, 0] },
  { u: 1.06, R: [-0.24, -0.34, 0.86], dR: [-0.1, 0, 1], L: [0.4, -0.4, 0.3], hip: [0, -0.12, 0.1], hipR: [0.12, 0.08, 0], spine: [0.3, 0.04, 0], chest: [0.24, 0.04, 0], head: [-0.5, -0.05, 0], fL: [0.03, 0, 0.26] },
  { u: 1.4, R: [0.4, -0.32, 0.68], dR: [0.7, 0, 0.7], L: [0.64, -0.4, -0.1], hip: [0.05, -0.11, 0.08], hipR: [0.1, 0.46, 0], spine: [0.28, 0.32, 0], chest: [0.22, 0.42, -0.05], head: [-0.5, -0.7, 0], fL: [0.03, 0, 0.26] },
  { u: 2.2, R: [0, -0.46, 0.6], dR: [0.3, 0.3, 0.9], hipR: [0.08, 0.16, 0], spine: [0.26, 0.12, 0], chest: [0.22, 0.14, 0], fL: [0.03, 0, 0.16] } ];
const SLAM: Key[] = [
  { u: 0.4, R: W(0.3, -0.24, -0.6, 0.5), L: W(0.3, 0.24, -0.6, 0.5), hip: [0, -0.14, -0.02], hipR: [0.1, 0, 0], spine: [0.34, 0, 0], chest: [0.28, 0, 0], head: [-0.3, 0, 0] },
  { u: 0.86, R: [-0.4, 0.62, 0.3], dR: [-0.2, 1, 0], L: [0.42, 0.62, 0.3], dL: [0.2, 1, 0], hip: [0, 0.04, -0.07], hipR: [-0.06, 0, 0], spine: [-0.06, 0, 0], chest: [-0.14, 0, 0], head: [-0.12, 0, 0], jaw: 0.5, fR: [0, 0, -0.08, 0.4], fL: [0, 0, 0.1, 0.4] },
  { u: 1.06, R: [-0.24, -0.4, 0.84], dR: [0, -0.4, 0.9], L: [0.24, -0.4, 0.84], dL: [0, -0.4, 0.9], hip: [0, -0.26, 0.12], hipR: [0.26, 0, 0], spine: [0.4, 0, 0], chest: [0.32, 0, 0], head: [-0.7, 0, 0], jaw: 0.3, fR: [-0.03, 0, -0.24, 0.5], fL: [0.03, 0, 0.26] },
  { u: 1.5, R: [-0.24, -0.46, 0.8], dR: [0, -0.5, 0.9], L: [0.24, -0.46, 0.8], dL: [0, -0.5, 0.9], hip: [0, -0.3, 0.12], hipR: [0.3, 0, 0], spine: [0.42, 0, 0], chest: [0.34, 0, 0], head: [-0.74, 0, 0], fR: [-0.03, 0, -0.24, 0.5], fL: [0.03, 0, 0.26] },
  { u: 2.2, hip: [0, -0.12, 0.05], hipR: [0.14, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.5, 0, 0], fL: [0.03, 0, 0.18] } ];
/** Stich: alle vier Arme schnellen nach vorn */
const THRUST: Key[] = [
  { u: 0.86, R: [-0.5, -0.3, -0.1], dR: [0, 0.1, 1], L: [0.4, -0.36, 0.3], hip: [0, -0.06, -0.13], hipR: [0.02, -0.24, 0], spine: [0.12, -0.12, 0], chest: [0.06, -0.2, 0], head: [-0.2, 0.4, 0], fL: [0.03, 0.05, 0.06], fR: [-0.03, 0, -0.16] },
  { u: 1.06, R: [-0.1, -0.24, 0.98], dR: [0.02, 0, 1], L: [0.4, -0.5, 0.1], hip: [0, -0.16, 0.2], hipR: [0.2, 0.12, 0], spine: [0.34, 0.06, 0], chest: [0.26, 0.08, 0], head: [-0.6, -0.1, 0], fL: [0.03, 0, 0.36], fR: [-0.03, 0, -0.3, 0.6] },
  { u: 1.5, R: [-0.08, -0.26, 0.98], dR: [0.02, 0, 1], L: [0.4, -0.5, 0.06], hip: [0, -0.17, 0.22], hipR: [0.22, 0.14, 0], spine: [0.36, 0.08, 0], chest: [0.28, 0.1, 0], head: [-0.62, -0.14, 0], fL: [0.03, 0, 0.36], fR: [-0.03, 0, -0.3, 0.6] }, { u: 2.3, fL: [0.03, 0, 0.2], fR: [-0.03, 0, -0.14] } ];
/** Schiffchen werfen, hin und zurück: Die Rechte schleudert unterarm, die Hand bleibt offen stehen und fängt es wieder */
const THROW: Key[] = [
  { u: 0.5, R: [-0.6, -0.5, -0.1], dR: [-0.3, -0.3, 0.9], L: [0.1, -0.2, 0.7], dL: [0, 0.4, 1], hip: [0, -0.08, -0.06], hipR: [0.06, -0.3, 0], spine: [0.24, -0.16, 0], chest: [0.18, -0.24, 0], head: [-0.36, 0.46, 0] },
  { u: 0.86, R: [-0.72, -0.44, -0.42], dR: [-0.4, -0.2, 0.7], L: [0.04, -0.1, 0.76], dL: [0, 0.4, 1], hip: [0, -0.11, -0.12], hipR: [0.02, -0.46, 0], spine: [0.18, -0.26, 0], chest: [0.12, -0.36, 0], head: [-0.32, 0.8, 0], fL: [0.03, 0.05, 0.04], fR: [-0.03, 0, -0.16] },
  { u: 1.06, R: [-0.16, -0.16, 0.96], dR: [0, 0.1, 1], L: [0.5, -0.4, 0], hip: [0, -0.1, 0.14], hipR: [0.12, 0.2, 0], spine: [0.24, 0.12, 0], chest: [0.18, 0.14, 0], head: [-0.46, -0.2, 0], fL: [0.03, 0, 0.3], fR: [-0.03, 0, -0.22, 0.4] },
  { u: 1.5, R: [-0.1, 0.06, 0.94], dR: [0.1, 0.4, 0.9], L: [0.56, -0.4, -0.1], hip: [0, -0.08, 0.14], hipR: [0.1, 0.22, 0], spine: [0.22, 0.12, 0], chest: [0.14, 0.16, 0], head: [-0.44, -0.24, 0], fL: [0.03, 0, 0.3], fR: [-0.03, 0, -0.22, 0.4] },
  { u: 2.3, R: [-0.24, 0, 0.8], dR: [0, 0.4, 0.9], hip: [0, -0.05, 0.05], hipR: [0.06, 0.06, 0], fL: [0.03, 0, 0.16] }, { u: 2.6, R: [-0.36, -0.2, 0.5], dR: [-0.1, 0.4, 0.8], chest: [0.16, -0.12, 0] } ];
/** Fäden spannen: Sie bückt sich tief, zieht den Faden aus dem Boden und spreizt die Hände */
const GROUND: Key[] = [
  { u: 0.5, R: W(0.2, -0.2, 0.2, 0.7), L: W(0.2, 0.2, 0.26, 0.7), dL: [0, 0.6, 0.8], dR: [0, 0.6, 0.8], hip: [0, 0, -0.05], hipR: [0.02, 0, 0], spine: [0.1, 0, 0], chest: [0.06, 0, 0], head: [-0.3, 0, 0] },
  { u: 0.9, R: W(0.1, -0.16, 0.42, 0.66), L: W(0.1, 0.16, 0.48, 0.66), dL: [0, 0.8, 0.6], dR: [0, 0.8, 0.6], hip: [0, 0.01, -0.08], hipR: [-0.02, 0, 0], spine: [0.04, 0, 0], chest: [-0.02, 0, 0], head: [-0.28, 0, 0] },
  { u: 1.06, R: W(1, -0.3, -0.66, 0.7), L: W(1, 0.3, -0.66, 0.7), dR: W(1, -0.3, -0.6, 0.7), dL: W(1, 0.3, -0.6, 0.7), hip: [0, -0.32, 0.06], hipR: [0.26, 0, 0], spine: [0.42, 0, 0], chest: [0.34, 0, 0], head: [-0.76, 0, 0], fR: [-0.03, 0.02, -0.26, 0.7], fL: [0.03, 0, 0.24] },
  { u: 1.9, R: W(1, -0.62, -0.6, 0.54), L: W(1, 0.62, -0.6, 0.54), dR: W(1, -0.6, -0.5, 0.6), dL: W(1, 0.6, -0.5, 0.6), hip: [0, -0.34, 0.06], hipR: [0.26, 0, 0], spine: [0.42, 0, 0], chest: [0.34, 0, 0], head: [-0.74, 0, 0], fR: [-0.03, 0.02, -0.26, 0.7], fL: [0.03, 0, 0.24] } ];
/** Weben: Die Hände werfen den Faden hin und her, der Leib wiegt im Takt */
const WEAVE: Key[] = [
  { u: 0.7, R: W(0.4, -0.3, -0.1, 0.66), dR: [0.3, 0.4, 0.9], L: W(0.4, 0.3, -0.1, 0.66), dL: [-0.3, 0.4, 0.9], hip: [0, -0.06, 0], hipR: [0.06, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.1, 0, 0] }, { u: 2.3, R: W(0.4, -0.3, -0.06, 0.66), dR: [0.3, 0.4, 0.9], L: W(0.4, 0.3, -0.06, 0.66), dL: [-0.3, 0.4, 0.9], hip: [0, -0.06, 0], hipR: [0.06, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.08, 0, 0] } ];
/** Zuhängen und rufen: Das ganze Tuch hebt sich über ihr wie ein Segel */
const SUMMON: Key[] = [
  { u: 0.2, R: W(0.3, -0.4, -0.5, 0.5), L: W(0.3, 0.4, -0.5, 0.5), hip: [0.05, -0.1, 0], hipR: [0.06, 0.16, 0.04], spine: [0.24, 0.08, 0.04], chest: [0.2, 0.1, 0.06], head: [-0.2, 0, -0.05] },
  { u: 0.86, R: W(0.6, -0.14, -0.62, 0.56), L: W(0.6, 0.14, -0.62, 0.56), hip: [-0.03, -0.32, 0.02], hipR: [0.2, -0.06, 0], spine: [0.42, 0, 0], chest: [0.36, 0, 0], head: [0.1, 0, 0], fR: [-0.04, 0, -0.14], fL: [0.05, 0, 0.16] },
  { u: 1.06, R: [-0.5, 0.72, 0.3], dR: [-0.2, 1, 0.1], L: [0.5, 0.72, 0.3], dL: [0.2, 1, 0.1], hip: [0, 0.03, -0.02], hipR: [-0.04, 0, 0], spine: [-0.04, 0, 0], chest: [-0.12, 0, 0], head: [-0.36, 0, 0], jaw: 0.6, fR: [0, 0, -0.04, 0.4], fL: [0, 0, 0.08, 0.4] },
  { u: 2.05, R: [-0.62, 0.62, 0.26], dR: [-0.3, 1, 0.1], L: [0.62, 0.62, 0.26], dL: [0.3, 1, 0.1], hip: [0, 0.03, -0.02], hipR: [-0.04, 0, 0], spine: [-0.05, 0, 0], chest: [-0.14, 0, 0], head: [-0.34, 0, 0], jaw: 0.4, fR: [0, 0, -0.04, 0.3], fL: [0, 0, 0.08, 0.3] } ];
const ROAR: Key[] = [
  { u: 0.86, R: W(0.8, 0.05, -0.4, 0.5), L: W(0.8, -0.05, -0.44, 0.5), hip: [0, -0.36, -0.06], hipR: [0.24, 0, 0], spine: [0.48, 0, 0], chest: [0.42, 0, 0], head: [0.16, 0, 0] },
  { u: 1.06, R: [-0.86, 0.1, 0.2], dR: [-0.6, 0.5, 0.4], L: [0.88, 0.16, 0.2], dL: [0.6, 0.5, 0.4], hip: [0, 0.03, 0], hipR: [-0.04, 0, 0], spine: [-0.08, 0, 0], chest: [-0.2, 0, 0], head: [-0.3, 0, 0.05], jaw: 1, fR: [-0.03, 0, -0.1], fL: [0.03, 0, 0.12] },
  { u: 2.05, R: [-0.88, 0.02, 0.18], dR: [-0.6, 0.5, 0.4], L: [0.9, 0.08, 0.18], dL: [0.6, 0.5, 0.4], hip: [0, 0.02, 0], hipR: [-0.03, 0, 0], spine: [-0.06, 0, 0], chest: [-0.17, 0, 0], head: [-0.26, 0, 0.05], jaw: 0.8, fR: [-0.03, 0, -0.1], fL: [0.03, 0, 0.12] } ];
const tremble = (from: number, to: number, a: number): NonNullable<ClipOpt['add']> => (p, t, u) => { const k = ease(u, from, from + 0.1) * (1 - ease(u, to - 0.1, to)) * a; p[C.chest]! += Math.sin(t * 37) * 0.03 * k; p[C.head + 2]! += Math.sin(t * 31) * 0.05 * k; p[C.R + 1]! += Math.sin(t * 41) * 0.03 * k; p[C.L + 1]! += Math.sin(t * 35 + 1) * 0.03 * k; };
/** Taumeln: Die Webarme hängen herab, sie hält sich an der Schürze fest und sieht ins Helle */
const STAGGER: Key[] = [
  { u: 0.08, R: [-0.6, -0.2, 0.3], L: [0.6, -0.1, 0.3], hip: [0, -0.04, -0.14], hipR: [-0.1, 0.1, 0], spine: [-0.06, 0, 0], chest: [-0.14, 0, 0.05], head: [-0.4, 0, 0.1] },
  { u: 0.24, R: W(0.8, 0.02, -0.7, 0.4), L: W(0.3, 0.2, 0.36, 0.44), dL: [-0.4, 0.9, 0], ...SEAT, spine: [0.32, 0, 0.03], chest: [0.26, -0.05, 0.03], head: [0.02, 0.2, 0.1] },
  { u: 0.76, R: W(0.8, 0.02, -0.7, 0.4), L: W(0.3, 0.16, 0.4, 0.46), dL: [-0.4, 0.9, 0], ...SEAT, spine: [0.3, 0, -0.03], chest: [0.24, 0.05, -0.03], head: [-0.1, 0.1, -0.06] },
  { u: 0.9, hip: [0, -0.2, 0], fR: [-0.02, 0, -0.16, 0.4], fL: [0.02, 0, 0.12] } ];
/** Tod: Sie merkt, dass das Licht nicht wehtut, setzt sich hinein und legt die Hände in den Schoß */
const REST: Key[] = [
  { u: 0.1, R: [-0.5, -0.1, 0.5], L: [0.5, 0, 0.5], hip: [0, -0.03, -0.05], spine: [0.06, 0, 0], chest: [0, 0, 0], head: [-0.4, 0, 0.05] },
  { u: 0.26, R: W(0.3, -0.2, 0.1, 0.7), dR: [0, 0.6, 0.6], L: W(0.3, 0.2, 0.14, 0.7), dL: [0, 0.6, 0.6], hip: [0, -0.12, -0.02], hipR: [0.04, 0, 0], spine: [0.18, 0, 0], chest: [0.1, 0, 0], head: [0.1, 0, 0] },
  { u: 0.48, R: W(0.4, -0.1, -0.6, 0.5), L: W(0.4, 0.12, -0.6, 0.5), ...SEAT, spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.5, 0.1, 0] },
  { u: 0.7, R: W(0.44, 0.02, -0.66, 0.42), dR: [0.7, 0, 0.5], L: W(0.44, 0.06, -0.7, 0.44), dL: [-0.7, 0, 0.5], ...SEAT, spine: [0.22, 0, 0.02], chest: [0.18, 0, 0.02], head: [-0.46, 0.14, 0.05] },
  { u: 1, R: W(0.5, 0.02, -0.66, 0.42), dR: [0.7, 0, 0.5], L: W(0.5, 0.06, -0.7, 0.44), dL: [-0.7, 0, 0.5], ...SEAT, spine: [0.26, 0, 0.04], chest: [0.2, 0, 0.05], head: [0.12, 0.12, 0.2] } ];
/** Auftritt: über das Tuch gebeugt, webt noch drei Takte, bemerkt den Besuch, die Arme gehen auf */
const INTRO: Key[] = [
  { u: 0.01, R: W(0.7, -0.2, -0.4, 0.6), L: W(0.7, 0.2, -0.4, 0.6), hip: [0, -0.12, 0], hipR: [0.1, 0, 0], spine: [0.4, 0, 0], chest: [0.34, 0, 0], head: [0.2, 0, 0] }, { u: 0.36, R: W(0.7, 0.1, -0.4, 0.6), L: W(0.7, 0.3, -0.3, 0.6), hip: [0, -0.12, 0], hipR: [0.1, 0, 0], spine: [0.4, 0, 0], chest: [0.34, 0, 0], head: [0.2, 0.1, 0] },
  { u: 0.5, R: W(0.5, -0.3, -0.5, 0.5), L: W(0.5, 0.3, -0.5, 0.5), hip: [0, -0.08, 0], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0.1, 0.16] },
  { u: 0.72, R: [-0.7, -0.1, 0.4], dR: [-0.4, 0.5, 0.6], L: [0.7, 0, 0.4], dL: [0.4, 0.5, 0.6], hip: [0, 0.02, 0], hipR: [-0.02, 0, 0], spine: [0, 0, 0], chest: [-0.1, 0, 0], head: [-0.3, 0, 0.05], jaw: 0.5 } ];
export const WEAVER_STANCE = { hip: [0, -0.05, 0], hipR: [0.06, -0.06, 0], spine: [0.24, 0, 0.02], chest: [0.2, 0.02, 0.03], head: [-0.42, 0.06, 0.08], R: W(0.46, -0.4, -0.6, 0.42), dR: [-0.1, 0.4, 0.9], L: W(0.46, 0.24, -0.42, 0.56), dL: [-0.3, 0.4, 0.8], fR: [0, 0, -0.06], fL: [0.01, 0, 0.1] } satisfies Omit<Key, 'u'>;
/**
 * Mechthild ist rund, krumm und sitzt sonst: Unter dem Rock wuchtet sie sich von einem Fuß auf den anderen, der Leib rollt voraus und der Webstuhl auf dem Rücken schwingt ihm nach.
 * Sie schlägt nicht zu, sie scheucht weg, was ihren Toten zu nahe kommt – wie Hühner vom Tuch.
 */
const { blow, revise } = forge('focus', WEAVER_STANCE), loomy = { raw: true, gaze: 0.6, blend: 0.18 } as const, big = (k: Key[], n = 1.6) => bolder(k, n, 1);
const sweep = blow(big(SWEEP), { ...loomy, swing: 0.22, follow: 0.26, heft: 0.8 }), slam = blow(big(SLAM, 1.25), { ...loomy, main: 'both', swing: 0.19, follow: 0.14, heft: 1, lead: 0.8 }), thrust = blow(big(THRUST, 1.3), { ...loomy, swing: 0.17, heft: 0.6 }), toss = blow(big(THROW), { ...loomy, swing: 0.19, follow: 0.22, heft: 0.5 }), ground = blow(big(GROUND, 1.2), { ...loomy, main: 'both', swing: 0.2, follow: 0.16, heft: 0.6, lead: 0.8 }), rise = blow(SUMMON, { ...loomy, main: 'both', swing: 0.3, follow: 0.24, heft: 0.2, settle: 0.2, add: tremble(1.1, 2.1, 0.6) }), flap = blow(ROAR, { ...loomy, main: 'both', swing: 0.2, follow: 0.2, heft: 0.6, lead: 0.7, add: tremble(1.1, 2.1, 1) }), harsh = (k: Key[]) => harder(k, 0.05, 0.12, 0.6);
export const WEAVER_CLIPS: ClipSet = {
  attack1: sweep, attack2: thrust, sweep, slam, heavy: slam, thrust, throw: toss, cast: toss,
  castGround: ground, channel: { k: WEAVE, o: { blend: 0.25, add: (p, t, u) => { const k = ease(u, 0.4, 0.8) * (1 - ease(u, 2.2, 2.7)), a = Math.sin(t * 5.6); p[C.R]! += 0.24 * a * k; p[C.L]! += 0.24 * a * k; p[C.R + 1]! += 0.12 * Math.cos(t * 5.6) * k; p[C.L + 1]! -= 0.12 * Math.cos(t * 5.6) * k; p[C.chest + 1]! += 0.18 * a * k; p[C.head + 1]! += 0.2 * a * k; p[C.hip]! += 0.09 * a * k; p[C.hipR + 1]! += 0.12 * a * k; p[C.hipR + 2]! -= 0.05 * a * k; p[C.hip + 1]! -= 0.05 * a * a * k; } } },
  summon: rise, castUp: rise, roar: flap, shout: flap,
  dash: { k: THRUST, o: { ...strike(0.4), run: true } }, spawn: { k: INTRO, o: hold(1.6) }, stagger: { k: STAGGER, o: hold(2, { add: (p, t) => { p[C.chest]! += 0.03 * Math.sin(t * 3.2); } }) }, death: { k: REST, o: hold(3.4, { hold: true, fix: true, fullBody: true }) },
};
const scenes: MoveSet = { intro: { k: INTRO, o: hold(2.6) }, phase: { k: [{ ...STAGGER[1]!, u: 0.12 }, ...ROAR.map((q) => ({ ...q, u: 0.2 + q.u * 0.32 }))], o: hold(3.2, { add: tremble(0.5, 0.9, 1) }) }, stagger: { k: STAGGER, o: hold(2.4, { add: (p, t) => { p[C.chest]! += 0.03 * Math.sin(t * 3.2); } }) } };

/** Das halbe Tuch ist verbrannt: Sie wirft sich in jede Bewegung */
export const WEAVER_MOVES: MoveSet = {
  intro: revise({ ...scenes.intro!, o: { fullBody: true, ...scenes.intro!.o } }), phase: revise({ ...scenes.phase!, o: { fullBody: true, ...scenes.phase!.o } }), stagger: scenes.stagger!,
  'me_sweep@2': blow(harsh(big(SWEEP, 1.8)), { ...loomy, swing: 0.19, follow: 0.3, heft: 1 }), 'me_flap@2': blow(harsh(ROAR), { ...loomy, main: 'both', swing: 0.17, follow: 0.22, heft: 0.9, lead: 0.7, add: tremble(1.1, 2.1, 1.4) }), 'me_shuttle@2': blow(harsh(big(THROW, 1.8)), { ...loomy, swing: 0.17, follow: 0.26, heft: 0.7 }), 'me_lanes@2': blow(harsh(big(THROW, 1.5)), { ...loomy, swing: 0.17, follow: 0.26, heft: 0.7 }),
};

// ---------------------------------------------------------------- Webarme
/** Stellung eines Arms: heben, nach vorn, Ellbogen heben, Ellbogen nach vorn (rad) */ export type Limb4 = readonly [number, number, number, number];
/** oben links, oben rechts, unten links, unten rechts */ export type Loom = readonly [Limb4, Limb4, Limb4, Limb4];
const all = (o: Limb4, u: Limb4): Loom => [o, o, u, u];
export const REST_LOOM: readonly [Loom, Loom] = [[[-0.12, 0.2, -0.1, 0.35], [-0.02, 0.1, 0, 0.25], [0.0, 0.2, -0.05, 0.3], [0.06, 0.12, 0, 0.2]], [[0.34, 0.1, 0.3, 0.4], [0.42, 0.02, 0.36, 0.3], [0.02, 0.05, -0.2, 0.55], [-0.04, 0.0, -0.2, 0.5]]];
const FOLD = all([-0.75, 0.5, -0.9, 0.9], [-0.35, 0.5, -0.4, 0.9]), UP = all([0.62, 0.0, 0.5, 0.2], [0.9, -0.1, 0.55, 0.1]), HANG = all([-0.95, 0.25, -0.75, 0.35], [-0.55, 0.2, -0.45, 0.3]), WIDE = all([0.28, -0.12, 0.1, -0.05], [-0.1, -0.12, 0.05, -0.05]), AHEAD = all([-0.3, 1.1, -0.1, 0.42], [0.2, 1.1, 0.12, 0.4]);
/** Schlüssel je Clip in Clipzeit; davor und danach gilt die Ruhestellung */
export const LOOMS: Record<string, readonly (readonly [number, Loom])[]> = {
  sweep: [[0.86, [[-0.1, 0.7, 0, 0.4], [0.25, -0.7, 0.2, -0.3], [0, 0.6, 0, 0.4], [0.1, -0.7, 0.1, -0.3]]], [1.06, [[0, 0.2, 0, 0], [-0.3, 1.0, -0.15, 0.3], [0, 0.1, 0, 0], [0.05, 1.0, 0.1, 0.3]]], [1.4, [[0.1, -0.5, 0, -0.2], [-0.4, 1.6, -0.2, 0.6], [0, -0.5, 0, -0.2], [0, 1.6, 0.1, 0.6]]], [2, [[0.1, -0.4, 0, -0.1], [-0.3, 1.3, -0.1, 0.5], [0, -0.4, 0, -0.1], [0, 1.3, 0, 0.5]]]],
  slam: [[0.5, all([0.2, 0.3, 0.3, 0.3], [0.4, 0.2, 0.3, 0.3])], [0.86, all([0.75, -0.25, 0.75, -0.1], [1.1, -0.25, 0.7, 0])], [1.06, all([-0.55, 1.15, -0.6, 0.35], [-0.3, 1.0, -0.4, 0.4])], [1.7, all([-0.6, 1.15, -0.65, 0.35], [-0.34, 1.0, -0.42, 0.4])]],
  thrust: [[0.86, all([0.1, -0.6, 0.2, 0.9], [0, -0.6, 0.1, 0.9])], [1.06, AHEAD], [1.6, AHEAD]],
  throw: [[0.55, all([0.1, 1.0, 0.1, 0.25], [0.15, 1.0, 0.1, 0.25])], [0.88, all([0.1, 1.15, 0.1, 0.2], [0.15, 1.15, 0.1, 0.2])], [1.06, WIDE], [2.2, WIDE]],
  castGround: [[0.6, all([-0.2, 0.8, 0, 0.5], [0.8, 0.0, 0.5, 0.3])], [0.9, all([-0.25, 0.95, 0, 0.55], [1.1, -0.1, 0.6, 0.2])], [1.06, all([0.1, 0.5, 0.1, 0.4], [-0.62, 0.95, -0.7, 0.5])], [2, all([0.3, 0.2, 0.2, 0.3], [-0.5, 0.6, -0.62, 0.5])]],
  channel: [[0.6, all([0.05, 0.7, 0, 0.6], [0.2, 0.7, 0.1, 0.6])], [2.4, all([0.05, 0.7, 0, 0.6], [0.2, 0.7, 0.1, 0.6])]],
  summon: [[0.45, all([-0.4, 0.4, -0.3, 0.5], [-0.2, 0.4, -0.2, 0.5])], [1, UP], [2.1, UP]], roar: [[0.55, FOLD], [1.06, WIDE], [2.1, WIDE]],
  dash: [[0.8, all([0, -0.7, -0.2, -0.3], [0.1, -0.7, 0, -0.3])], [1.06, AHEAD], [2, AHEAD]],
  stagger: [[0.05, WIDE], [0.22, HANG], [0.78, HANG]], death: [[0.1, WIDE], [0.45, HANG], [0.7, all([-0.8, 0.75, -0.7, 0.7], [-0.6, 0.7, -0.4, 0.7])], [1, all([-0.85, 0.85, -0.75, 0.8], [-0.62, 0.8, -0.42, 0.8])]],
  intro: [[0, FOLD], [0.45, FOLD], [0.72, WIDE], [0.85, WIDE]], phase: [[0.05, WIDE], [0.12, HANG], [0.34, FOLD], [0.54, UP], [0.7, WIDE], [0.88, WIDE]],
};
for (const [a, b] of [['attack1', 'sweep'], ['attack2', 'thrust'], ['heavy', 'slam'], ['cast', 'throw'], ['castUp', 'summon'], ['shout', 'roar'], ['spawn', 'intro']] as const) LOOMS[a] = LOOMS[b]!;
