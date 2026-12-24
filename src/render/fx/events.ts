import type { Actor } from '../../contracts/sim';
import { BossTrails } from './recipes/bossesA';
import { createBossesB } from './recipes/bossesB';
import { createBossesC } from './recipes/bossesC';
import { createBossesD } from './recipes/bossesD';
import { createBossesE } from './recipes/bossesE';
import { createBossesF } from './recipes/bossesF';
import { onCast } from './recipes/casts';
import { updateCharges } from './recipes/charge';
import { onHeal, onHit, onMiss, onParry } from './recipes/hits';
import { onBoon, onBossDown, onBossIntro, onBossPhase, onCleared, onDeath, onDodge, onDowned, onGate, onInteract, onLevel, onPickup, onPing, onReward, onRevived, onSpawn, onStagger, onStep } from './recipes/moments';
import { onMidboss } from './recipes/midbosses';
import { atRest } from './recipes/morningFoes';
import { onFx } from './recipes/named';
import { createStatusAura, hidden, onStatus } from './recipes/status';
import { Steps } from './recipes/steps';
import { onSynergy } from './recipes/synergy';
import { Stage } from './recipes/util';
import type { FxKit, FxModule } from './types';

/** Setzt Simulationsereignisse in Bilder um; die Rezepte liegen nach Themen getrennt in recipes/. */
export function createEventFx(k: FxKit): FxModule {
  const st = new Stage(k), bossesB = createBossesB(st), bossesC = createBossesC(st, bossesB.shapes), bossesD = createBossesD(st, bossesB.shapes), bossesE = createBossesE(st, bossesB.shapes), bossesF = createBossesF(st, bossesB.shapes), aura = createStatusAura(st), steps = new Steps(), boss = { x: 0, z: 0, scale: 2, def: '' }, trails = new BossTrails(), step = (a: Actor) => onStep(st, a);
  return {
    handle(e, s) {
      st.s = s; if (bossesB.handle(e, s) || bossesC.handle(e, s) || bossesD.handle(e, s) || bossesE.handle(e, s) || bossesF.handle(e, s)) return;
      switch (e.type) {
        case 'hit': return onHit(st, e);
        case 'heal': return onHeal(st, e);
        case 'miss': return onMiss(st, e);
        case 'parry': return onParry(st, e);
        case 'cast': return onCast(st, e);
        case 'fx': return onFx(st, e);
        case 'synergy': return onSynergy(st, e);
        case 'death': if (e.boss) { boss.x = e.x; boss.z = e.z; boss.scale = st.actor(e.actorId)?.scale ?? 2; boss.def = e.defId; } return atRest(st, e.x, e.z) ? undefined : onDeath(st, e); // Wer sich im Licht hinlegt, zerfällt nicht
        case 'bossDown': return onBossDown(st, boss.x, boss.z, boss.scale, boss.def);
        case 'interact': { const i = s.state.interactables.find((q) => q.id === e.interactableId), a = st.actor(e.actorId), o = i ?? a; if (o) onInteract(st, e.kind, o.x, o.z); return; }
        case 'gate': return onGate(st, e);
        case 'room': if (e.what === 'cleared') onCleared(st, e.roomId); return;
        case 'midboss': { const a = st.actor(e.actorId); if (a) onMidboss(st, a, e.midboss, e.what); return; }
        case 'shake': return k.ctx.shake(e.x, e.z, e.power);
        case 'ping': return onPing(st, e.x, e.z);
        case 'dodge': case 'step': case 'status': case 'stagger': case 'downed': case 'revived': case 'spawn': case 'bossIntro': case 'bossPhase': {
          const a = st.actor(e.actorId); if (!a) return;
          if (e.type === 'dodge') onDodge(st, a); else if (e.type === 'step') onStep(st, a); else if (e.type === 'status') onStatus(st, a, e.status, e.on); else if (e.type === 'stagger') onStagger(st, a); else if (e.type === 'downed') onDowned(st, a); else if (e.type === 'revived') onRevived(st, a); else if (e.type === 'spawn') onSpawn(st, a, e.look); else if (e.type === 'bossIntro') onBossIntro(st, a); else onBossPhase(st, a, e.phase); return;
        }
        case 'pickup': case 'reward': case 'boon': { const a = st.actor(e.playerId); if (!a) return; if (e.type === 'pickup') onPickup(st, a, e); else if (e.type === 'reward') onReward(st, a, e.xp); else onBoon(st, a, e.boon.id); return; }
      }
    },
    update(dt, s, cam) { st.s = s; st.update(dt); bossesC.update(dt, s); bossesD.update(dt, s); bossesE.update(dt, s); bossesF.update(dt, s); bossesB.update(dt, s, cam); if (!s) return; aura.update(dt, s); updateCharges(st, s); steps.update(s, k.ctx.u.uFocus.value, hidden, step); const b = s.state.run.bossId ? st.actor(s.state.run.bossId) : undefined; if (b) { boss.x = b.x; boss.z = b.z; boss.scale = b.scale; boss.def = b.defId; } trails.update(st, dt); },
    levelUp(id) { const a = st.actor(id); if (a) onLevel(st, a); }, reset() { st.reset(); bossesB.reset(); bossesC.reset(); bossesD.reset(); bossesE.reset(); bossesF.reset(); steps.reset(); trails.reset(); st.s = null; }, dispose() { st.reset(); st.s = null; bossesB.dispose(); },
  };
}
