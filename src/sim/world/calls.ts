/** Zwischenrufe in der Wüste: Der Begleiter, sonst der vorderste Spieler, sagt etwas zu dem, was gerade zu sehen ist. Je Anlass höchstens einmal im Lauf. */
import type { CompanionId } from '../../contracts/ids';
import { LIGHT_CALLS, type LightCall } from '../../data/story/light';
import { dist } from '../../core/math';
import { leadPlayer } from '../party';
import type { World } from '../World';
import { isLit, isShaded, litSoon } from './beam';
import { fightIn } from './encounters';

/** Abstand zwischen zwei Rufen, s */ const GAP = 6;
export function calls(w: World, dt: number) {
  if (w.state.spec.regionId !== 'lightsands' || w.state.spec.quest || w.state.run.phase !== 'active' || w.state.time < 8) return; const m = (w.mem.calls ??= { t: 0, wait: 0, said: {} }) as { t: number; wait: number; said: Partial<Record<LightCall, boolean>> };
  m.wait -= dt; if ((m.t -= dt) > 0 || m.wait > 0) return; m.t = 0.3; const mate = w.state.actors.find((a) => a.kind === 'companion' && w.isAlive(a)), lead = leadPlayer(w, w.map.arena ? [w.map.arena] : []), by = mate ?? lead; if (!by || !lead || !w.isAlive(lead)) return;
  const call = (k: LightCall) => { m.said[k] = true; m.wait = GAP; const l = (LIGHT_CALLS[mate ? (mate.defId as CompanionId) : 'hero'] ?? LIGHT_CALLS.hero)[k]; w.emit({ type: 'bark', actorId: by.id, text: l.text, tone: l.tone }); };
  if (!m.said.crank && (w.state.run.cranks ?? 0) > 0) return call('crank');
  if (!m.said.beam && !isShaded(w, lead.x, lead.z) && !isLit(w, lead.x, lead.z) && litSoon(w, lead.x, lead.z, 1.4)) return call('beam');
  if (w.state.run.bossId) return; const ahead = (type: string, tag: string) => w.map.rooms.find((r) => (r.type === type || r.tags.includes(tag)) && dist(r.x, r.z, lead.x, lead.z) < r.r + 7 && !w.state.run.cleared.includes(r.id) && !fightIn(w, r.id));
  if (!m.said.marshal && ahead('', 'mini:chain_marshal')) return call('marshal'); if (!m.said.tower && ahead('boss', '')) call('tower');
}
