/** Gemeinsames für die Darsteller des Films: Lidschlag und Modellhülle. */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { V3, Rig } from '../../figures/core/rig';
import type { Paint, Sculpt } from '../../figures/core/sculpt';
import type { ExtraCtx, FigureModel } from '../../figures/model';
import { C, type Pose } from '../../figures/anim/pose';
import { INK } from '../../figures/parts/face';

/** Lidknochen im Augapfel; vor dem Zeichnen anlegen */
export function lidBones(rig: Rig) { const c = rig.at('head'), H = rig.body.head; for (const [n, g] of [['L', 1], ['R', -1]] as const) rig.bone('x_lid' + n, 'head', [c[0] + g * 0.132 * H, c[1] + 0.492 * H, c[2] + 0.362 * H]); }
/** Geschlossenes Lid mit Wimpernstrich über dem gezeichneten Auge. Skaliert wird es über seinen Knochen. */
export function lids(s: Sculpt, skin: Paint, deep: Paint) {
  const c = s.rig.at('head'), H = s.rig.body.head, P = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H];
  s.both(() => { const k = 'x_lidL';
    s.ball(P(0.132, 0.494, 0.374), [0.085 * H, 0.062 * H, 0.068 * H], skin, { skin: k, seg: 10, rows: 7, noOcc: true, line: false });
    s.tube([P(0.05, 0.47, 0.41), P(0.1, 0.452, 0.436), P(0.165, 0.452, 0.428), P(0.218, 0.474, 0.384)], (t) => H * (0.007 + 0.006 * Math.sin(t * Math.PI)), INK, { skin: k, seg: 4, steps: 6, noOcc: true, line: false });
    s.tube([P(0.055, 0.528, 0.412), P(0.12, 0.552, 0.43), P(0.205, 0.532, 0.392)], H * 0.006, deep, { skin: k, seg: 4, steps: 5, noOcc: true, line: false }); });
}
/** Brauenknochen für Köpfe aus einer Modelldatei: Dort gehören die Brauen zum Netz und werden nur geneigt */
export function browBones(rig: Rig) { const c = rig.at('head'), H = rig.body.head; for (const [n, g] of [['L', 1], ['R', -1]] as const) rig.bone('x_brow' + n, 'head', [c[0] + g * 0.15 * H, c[1] + 0.58 * H, c[2] + 0.4 * H]); }
/** Brauen des Bauplans an diesen Knochen */
export function brows(s: Sculpt, hair: Paint) { const c = s.rig.at('head'), H = s.rig.body.head, P = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H]; s.both(() => s.tube([P(0.05, 0.57, 0.44), P(0.13, 0.6, 0.44), P(0.24, 0.58, 0.39)], H * 0.022, hair, { skin: 'x_browL', seg: 5, steps: 5, noOcc: true, line: false })); }
const TILT = new Quaternion(), Z = new Vector3(0, 0, 1);
/** Neigt beide Brauen gespiegelt; `a` größer 0 hebt die inneren Enden (Trauer), Bogenmaß */
export function setBrows(c: ExtraCtx, a: number) { for (const [n, g] of [['L', -1], ['R', 1]] as const) c.S.q[c.rig.id('x_brow' + n)]!.multiply(TILT.setFromAxisAngle(Z, a * g)); }
/** `k` 0 = offen, 1 = geschlossen */
export function setLids(c: ExtraCtx, k: number) { const s = Math.max(0.02, k); for (const n of ['x_lidL', 'x_lidR']) { const i = c.rig.id(n); c.S.s[i] = s; } }
/** Lidschlag zu festen Zeiten; ein Schlag dauert rund 0,2 s */
export const blink = (t: number, at: number[], base = 0): number => { let k = base; for (const a of at) { const d = t - a; if (d > -0.07 && d < 0.17) k = Math.max(k, d < 0 ? 1 + d / 0.07 : d < 0.05 ? 1 : 1 - (d - 0.05) / 0.12); } return k; };
/** Reesa trägt im Film eine eigene, frei geführte Laterne; die am Modell verschwindet */
export const noLamp = (c: ExtraCtx) => { c.S.s[c.rig.id('x_lamp')] = 0.0001; };
/** Maera hält die Feuerschale im Film tief vor dem Leib: In ihrer Haltung aus dem Spiel stünde die Flamme aus Augenhöhe vor dem Gesicht. */
export const lowBowl = (P: Pose, k = 1) => { P[C.L + 1]! -= 0.22 * k; P[C.R + 1]! -= 0.22 * k; };
const HX = new Vector3(), HY = new Vector3(), HZ = new Vector3(), HM = new Matrix4(), HQ = new Quaternion();
/** Offene Hand trägt von unten: Finger entlang `f` (Raum der Figur), Handfläche nach oben; `k` = Anteil */
export function carry(c: ExtraCtx, side: 'L' | 'R', f: V3, k = 1) {
  if (k <= 0) return; const g = side === 'L' ? 1 : -1; HY.set(-f[0], -f[1], -f[2]).normalize(); HX.set(0, -g, 0).addScaledVector(HY, g * HY.y).normalize(); HZ.crossVectors(HX, HY);
  c.S.q[c.rig.id('hand' + side)]!.slerp(HQ.setFromRotationMatrix(HM.makeBasis(HX, HY, HZ)), k);
}
/** Hand liegt flach auf: Finger entlang `f` (Raum der Figur), Handfläche nach unten; `k` = Anteil */
export function press(c: ExtraCtx, side: 'L' | 'R', f: V3, k = 1) {
  if (k <= 0) return; const g = side === 'L' ? 1 : -1; HY.set(-f[0], -f[1], -f[2]).normalize(); HX.set(0, g, 0).addScaledVector(HY, -g * HY.y).normalize(); HZ.crossVectors(HX, HY);
  c.S.q[c.rig.id('hand' + side)]!.slerp(HQ.setFromRotationMatrix(HM.makeBasis(HX, HY, HZ)), k);
}
/** Nach dem Schnitt gleich im ersten Bild richtig stehen: Wer länger nicht zu sehen war, rechnete sonst nur jedes vierte Bild (figure.ts) und zeigte einen Augenblick die alte Haltung. Nach `reset()` aufrufen. */
export function wake(fig: object) { const f = fig as { drawn: number; frame: number; time: number; gesture: null; gestAt: number; stirAt: number; rest(): void }; f.drawn = f.frame; f.time = 7; f.gesture = null; f.gestAt = f.stirAt = Infinity; /* keine zufälligen Ruhegesten aus dem Spiel dazwischen */ f.rest(); }
/** Bewohner als Darsteller: dasselbe Netz, aber ohne die Gesten und das Ausweichen der Hände aus dem Spiel, und er darf knien und sitzen */
export const asActor = (m: FigureModel): FigureModel => ({ ...m, key: 'film_' + m.key, worn: 0, opts: { ...m.opts, tuck: true } });
