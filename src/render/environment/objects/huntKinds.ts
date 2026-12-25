/** Darstellung der Jagd: Brett im Hof, Spuren, Lager und Funde; dazu, was davon beim Laden schon gebaut wird. Die Jagd stellt ihre Dinge erst nach dem Start hin. */
import * as THREE from 'three';
import type { InteractableKind, Interactable } from '../../../contracts/sim';
import type { RegionId } from '../../../contracts/ids';
import { clamp, damp, smoothstep } from '../../../core/math';
import { captainsOf } from '../../../data/hunts/captains';
import { HUNTS_READY } from '../../../data/stages';
import { JOBS, jobById } from '../../../data/hunts/jobs';
import { propGeometry } from '../../props';
import { FINDS, captainAt } from './huntModels';
import type { Rig, Spec } from './kinds';

const GOLD = '#ffd58a', flag = (i: Interactable) => (i.state >= 2 ? 1 : 0);
/** Welches Fundstück: Eicheln, Kraut oder Kohle nach dem Auftrag, sonst nach dem Gebiet; Seiten sind Schrift oder Noten */
const FIND_OF: Record<string, number> = { gather_bertil: 0, gather_maera: 1, gather_bruna: 2, pages_anselm: 4 }, BY_REGION: Partial<Record<RegionId, number>> = { woods: 0, sanctum: 1, ashlands: 2 };
export const findOf = (data: Record<string, unknown>, region: string): number => FIND_OF[String(data.job)] ?? ((data.rule ?? jobById(data.job as string)?.rule) === 'pages' ? 3 : (BY_REGION[region as RegionId] ?? 0));
const links = (i: Interactable) => clamp(Math.round(Number(i.data?.links) || 0), 0, 11);

export const HUNT_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  /** Anschlagbrett; je Glied hängt ein Barren mehr an der Kette */
  hunt_board(r, i) {
    const m = r.solid({ tall: true }), g = r.solid(); r.part('h_board', 0, m); let n = links(i), pulse = 0; const bars = r.part('h_links', n, g);
    return { tint: GOLD, ring: 1.5, usable: () => true, draw(q, dt, t) { const now = links(q); if (now !== n) { n = now; bars.geometry = propGeometry('h_links', n, r.ctx.theme); pulse = 1; } pulse = damp(pulse, 0, 1.2, dt); g.k.x = 0.92 + 0.08 * Math.sin(t * 1.7) + pulse; } };
  },
  /** Spur: goldene Stäubchen, bis sie gelesen ist */
  hunt_track(r, i) {
    const m = r.solid(), g = r.solid(), hint = r.part('h_hint', 0, g); let v = 1 - flag(i); hint.castShadow = false; r.part('h_track', captainAt(i.data?.captain) * 2 + (i.data?.k === 1 ? 1 : 0), m).scale.setScalar(1.2);
    return { tint: GOLD, ring: 1, usable: (q) => q.state === 0 && !!q.prompt, draw(q, dt) { v = damp(v, q.state !== 0 ? 0 : q.prompt ? 1 : 0.35, 3, dt); hint.visible = v > 0.03; hint.scale.setScalar(Math.max(0.001, v)); g.k.x = v; } };
  },
  /** Lager: state 2 = verlassen, das Feuer sinkt zusammen und raucht noch */
  hunt_camp(r, i) {
    const m = r.solid({ tall: true }), o = r.solid({ tall: true }), g = r.solid(), hearth = new THREE.Group(), fire = r.part('h_camp_fire', 0, g, hearth), cold = r.part('h_camp_cold', 0, g, hearth), f = r.fx('flame', '#ff9a2c', '#f0700f', 0.95, 1.15, 0.06); let l = 1 - flag(i); fire.castShadow = cold.castShadow = false; r.part('h_camp', 0, m); r.part('h_camp_own', captainAt(i.data?.captain), o); hearth.position.set(0.1, 0, 0.55); f.q.position.set(0.1, 0.08, 0.55); r.root.add(hearth); r.root.scale.setScalar(0.9);
    return { tint: GOLD, ring: 0, usable: () => false, draw(q, dt, t) { l = damp(l, 1 - flag(q), 1.1, dt); f.f.k.x = l; f.q.visible = l > 0.05; fire.visible = l > 0.12; cold.visible = l < 0.3; g.k.x = 0.2 + 0.8 * l + 0.05 * Math.sin(t * 9) * l; } };
  },
  /** Fund eines Auftrags: hebt ab und vergeht, sobald ihn jemand nimmt */
  hunt_find(r, i) {
    const m = r.solid(), g = r.solid(), p = r.part('h_find', findOf(i.data ?? {}, r.ctx.theme.id), m), hint = r.part('h_hint', 0, g); let l = 1 - flag(i); hint.castShadow = false;
    return { tint: GOLD, ring: 0.9, usable: (q) => q.state === 0, draw(q, dt) { l = damp(l, 1 - flag(q), 6, dt); const s = smoothstep(l) * 1.15; p.visible = hint.visible = l > 0.02; p.scale.setScalar(Math.max(0.001, s)); p.position.y = (1 - l) * 0.7; p.rotation.y = (1 - l) * 2.5; g.k.x = l; hint.scale.setScalar(Math.max(0.001, s)); } };
  },
};
/**
 * Muster für die Ladezeit: Spuren, Lager und Funde, die in diesem Gebiet auftauchen können. Wer jagt und welcher Auftrag gilt, weiß die Karte noch nicht, darum alle Hauptleute des Gebiets.
 * Erst wenn die Etappe freigeschaltet ist (`HUNTS_READY`).
 */
export function huntSamples(region: RegionId, ready = HUNTS_READY): Pick<Interactable, 'kind' | 'data'>[] {
  if (!ready || region === 'hub') return []; const finds = new Map<number, Record<string, unknown>>(); for (const j of JOBS) if ((j.rule === 'gather' || j.rule === 'pages') && (!j.region || j.region === region)) { const data = { rule: j.rule, job: j.id }; finds.set(findOf(data, region), data); }
  return [...captainsOf(region).flatMap(({ id }) => [{ kind: 'hunt_track' as const, data: { captain: id, k: 0 } }, { kind: 'hunt_track' as const, data: { captain: id, k: 1 } }, { kind: 'hunt_camp' as const, data: { captain: id } }]), ...[...finds.values()].map((data) => ({ kind: 'hunt_find' as const, data }))];
}
export { FINDS };
