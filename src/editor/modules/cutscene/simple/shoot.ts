/**
 * Einfache Kamera für neue Filme: rechnet aus der Beschreibung einer Einstellung (`ShotPlan`) eine Fahrt, die die gewählten Figuren sicher im Bild hat.
 * Gerechnet wird in den Maßen des Orts (x nach rechts, z auf die Kamera zu); die Kamera bleibt vor den Figuren, denn Kulissen sind nur nach vorn hin offen.
 */
import type { CamKey, CamPath, P3 } from '../../../../pack/shape/cutscenes';
import { derive, round } from '../model';
import type { Framing, ShotPlan, Side } from './contract';
import { type Place, floorAt, spot } from './places';
import type { Body } from './sizes';

export interface Pose2 { x: number; z: number; /** Blickrichtung (Grad), 0 = zur Kamera, 90 = nach rechts */ yaw: number }
export interface Actor { id: string; body: Body; /** Lage zur Zeit `t` seit Beginn der Einstellung */ at(t: number): Pose2 }
/** Öffnungswinkel je Nähe (Grad) */ const FOV: Record<Framing, number> = { wide: 40, full: 34, half: 30, near: 27, face: 25 };
/** Sichtbare Höhe je Körpergröße */ const TALL: Record<Framing, number> = { wide: 1.95, full: 1.4, half: 0.8, near: 0.52, face: 0.34 };
/** Zwischen den Balken bleibt im Querformat dieser Teil des Bildes; so breit ist es */ const SEEN = 0.79, RATIO = 1.78 / SEEN;
const TURN: Record<Side, number> = { front: 0, frontLeft: 40, frontRight: -40, left: 80, right: -80, back: 180 }, DEG = Math.PI / 180;
/** Weiter dreht sich die Kamera nicht aus der offenen Seite des Orts heraus (Grad): Je weiter weg sie steht, desto eher stünde sie sonst in einem Baum oder hinter einer Wand. */ const MOST: Record<Framing, number> = { wide: 14, full: 20, half: 34, near: 42, face: 46 };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), turnOf = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;

export function shoot(place: Place, plan: ShotPlan, dur: number, all: readonly Actor[]): CamPath {
  const one = all.find((a) => a.id === plan.who), who = one ? [one] : all, k = clamp(plan.amount, 0, 1), follow = plan.drive === 'follow', n = follow ? Math.max(3, Math.ceil(dur / 0.7) + 1) : 2, keys: CamKey[] = [];
  /* Steht die Kamera, gilt die ganze Einstellung: Wer sich bewegt, soll an beiden Enden im Bild sein. */ const times = [0, 0.25, 0.5, 0.75, 1].map((u) => u * dur);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), t = u * dur, poses = who.flatMap((a) => (follow ? [a.at(t)] : times.map((s) => a.at(s))).map((p) => ({ ...p, body: a.body }))); if (!poses.length) poses.push({ x: 0, z: 0, yaw: 0, body: { h: 1.9, eye: 1.6, lean: 0, r: 1.5, quad: false, talks: false } });
    const x0 = Math.min(...poses.map((p) => p.x - p.body.r)), x1 = Math.max(...poses.map((p) => p.x + p.body.r)), z0 = Math.min(...poses.map((p) => p.z)), z1 = Math.max(...poses.map((p) => p.z)), top = Math.max(...poses.map((p) => p.body.h)), last = poses.at(-1)!;
    const near = !!one && (plan.framing === 'half' || plan.framing === 'near' || plan.framing === 'face'), look = near ? last : null, body = one?.body, size = body ? (body.quad ? Math.max(body.h, 0.9) : body.h) : top;
    /** sichtbare Höhe (m) */ const tall = Math.max(TALL[plan.framing] * size, near ? 0 : ((x1 - x0 + (z1 - z0) * 0.5) * (plan.framing === 'wide' ? 1.35 : 1.15) + 0.5) / RATIO);
    const face = one ? (follow ? 0 : last.yaw) : 0, side = clamp(turnOf(face + TURN[plan.side]), -MOST[plan.framing], MOST[plan.framing]) + (plan.drive === 'orbit' ? (u - 0.5) * MOST[plan.framing] * k : 0), dir = side * DEG;
    let cx = near ? look!.x + Math.sin(look!.yaw * DEG) * body!.lean : (x0 + x1) / 2, cz = near ? look!.z + Math.cos(look!.yaw * DEG) * body!.lean : (z0 + z1) / 2; const ground = floorAt(place, cx, cz);
    /* Wer zur Seite schaut, bekommt dort etwas Luft */ if (near) { const lead = Math.sin(turnOf(look!.yaw - side) * DEG) * tall * 0.22; cx += Math.cos(dir) * lead; cz -= Math.sin(dir) * lead; }
    const aim = ground + (near ? body!.eye - tall * (plan.framing === 'half' ? 0.2 : 0.1) : plan.framing === 'wide' ? size * 0.55 : size * 0.52);
    let fov = FOV[plan.framing], dist = tall / 2 / (Math.tan((fov * DEG) / 2) * SEEN); /* Reicht der Platz nicht, rückt die Kamera näher und sieht dafür weiter. */ const roomZ = Math.cos(dir) > 0.05 ? (place.cam - cz) / Math.cos(dir) : Infinity, roomX = Math.abs(Math.sin(dir)) > 0.05 ? (place.side - Math.sign(Math.sin(dir)) * cx) / Math.abs(Math.sin(dir)) : Infinity, most = Math.max(1.1, Math.min(roomZ, roomX));
    const push = plan.drive === 'in' ? (1 - u) * 0.28 * k : plan.drive === 'out' ? u * 0.32 * k : 0; let far = dist * (1 + push); if (dist * (1 + (plan.drive === 'in' || plan.drive === 'out' ? 0.3 * k : 0)) > most) { dist = most / (1 + (plan.drive === 'in' || plan.drive === 'out' ? 0.3 * k : 0)); fov = clamp((2 * Math.atan(tall / 2 / (dist * SEEN))) / DEG, 12, 64); far = dist * (1 + push); }
    const slide = plan.drive === 'left' || plan.drive === 'right' ? (plan.drive === 'left' ? -1 : 1) * (u - 0.5) * tall * 0.7 * k : 0, lift = plan.drive === 'rise' || plan.drive === 'sink' ? (plan.drive === 'rise' ? u : 1 - u) * tall * 0.4 * k : 0;
    const px = cx + Math.sin(dir) * far + Math.cos(dir) * slide, pz = cz + Math.cos(dir) * far - Math.sin(dir) * slide, eye = near ? ground + body!.eye * (size > 2.25 ? 0.72 : 0.98) : ground + clamp(size * (size > 2.25 ? 0.5 : 0.8), 1, 1.7), py = Math.max(floorAt(place, px, pz) + 0.45, eye + lift);
    keys.push({ t: round(t), p: spot(place, px, pz, py), l: spot(place, cx + Math.cos(dir) * slide * 0.5, cz - Math.sin(dir) * slide * 0.5, aim) as P3, ...(i && !follow && keys[0]!.fov === Math.round(fov * 10) / 10 ? {} : { fov: Math.round(fov * 10) / 10 }) });
  }
  return { wide: keys, tall: derive({ wide: keys, tall: [] }, 'tall'), hand: 0.006 };
}
