import type { AudioApi, GameSession } from '../contracts/app';
import type { BossId, Rarity } from '../contracts/ids';
import type { Gate, InteractableKind, SimEvent } from '../contracts/sim';
import { PRIO, type BusName, type Cue, type Point, type Prio } from './desk';

/** Welt, Beute und Oberfläche: Ereignisse der Simulation -> Klangaufträge. */
export const LOOT_SOUND: Record<Rarity, string> = { common: 'item', uncommon: 'item', rare: 'item_rare', epic: 'item_epic', legendary: 'legendary', mythic: 'item_mythic' };
/** null = still, weil Bild oder Dialog schon einen Klang mitbringt; nicht genannte Arten klingen wie ein Fundstück */
export const USE_SOUND: Partial<Record<InteractableKind, string | null>> = { chest: 'chest', exit_portal: 'portal', shrine: 'shrine', cursed_shrine: 'shrine', blood_altar: 'shrine', lost_soul: 'shrine', lore: 'shrine', npc: null, building: null, breakable: null };
/** Effekte der Welt: Name, dB, Ersatz */
export const WORLD_FX: Record<string, [name: string, db: number, fallback?: string]> = {
  wall_crumble: ['wall_crumble', 0, 'gate'], rest: ['fire', -3], potion: ['potion', 0, 'heal'], trade: ['trade', 0, 'coin_up'], seal_break: ['seal_break', 0, 'gate'], seal_complete: ['seal_break', -4, 'shrine'],
};
/** Namen aus der Oberfläche -> Klang und Ersatz */
export const UI_SOUND: Record<Parameters<AudioApi['ui']>[0], [name: string, fallback?: string]> = {
  click: ['ui_tap', 'click'], hover: ['hover'], open: ['ui_panel_open', 'open'], close: ['ui_panel_close', 'close'], equip: ['equip'], error: ['ui_deny', 'error'], success: ['ui_confirm', 'success'], levelup: ['ui_talent', 'success'], forge: ['forge', 'equip'], trade: ['trade', 'coin_up'],
};
/** Klangteppich je Bossarena; er ersetzt den Weltgrund des Gebiets. */
export const ARENA: Record<BossId, string> = { hollow_stag: 'arena_hs', fallen_guardian: 'arena_fg', drowned_oracle: 'arena_do', ash_tyrant: 'arena_at', eclipse_heart: 'arena_eh' };
/** Geheimwände bröckeln, das meldet ihr eigener Effekt. */
export const gateSound = (g: Pick<Gate, 'look'>, closed: boolean) => (g.look === 'hidden' ? null : `gate_${g.look}_${closed ? 'close' : 'open'}`);

export function worldCues(e: SimEvent, g: GameSession, play: (c: Cue) => void) {
  const me = g.localId, actor = (id: number) => g.state.actors.find((a) => a.id === id), N = PRIO.normal;
  const cue = (name: string, bus: BusName, prio: Prio, at?: Point, o: Partial<Cue> = {}) => play({ name, bus, prio, at: at && { x: at.x, z: at.z }, ...o });
  switch (e.type) {
    case 'fx': { const s = WORLD_FX[e.fx]; if (s) cue(s[0], 'world', PRIO.own, e, { db: s[1], fallback: s[2] }); else if (e.fx.startsWith('break_')) cue('break_object', 'world', N, e, { fallback: 'hit' }); break; }
    case 'dialog': if (e.playerId === me) cue('ui_panel_open', 'ui', N, undefined, { fallback: 'open' }); break;
    case 'pickup': if (e.playerId === me) cue(e.kind === 'item' ? LOOT_SOUND[e.item?.rarity ?? 'common'] ?? 'item' : e.kind === 'resource' ? 'coin_up' : 'heal', 'ui', e.kind === 'item' ? PRIO.own : N, undefined, { fallback: e.kind === 'item' ? 'item' : 'gold' }); break;
    case 'boon': if (e.playerId === me) cue('shrine', 'ui', PRIO.own); break;
    case 'interact': { const n = USE_SOUND[e.kind]; if (n !== null) cue(n ?? 'item', 'world', N, actor(e.actorId)); break; }
    case 'gate': { const t = g.state.gates?.find((x) => x.id === e.gateId), n = t && gateSound(t, e.closed); if (n) cue(n, 'world', PRIO.own, t, { fallback: 'gate' }); break; }
    case 'ping': cue('ping_mark', 'ui', PRIO.own, undefined, { fallback: 'success' }); break;
    case 'denied': if (e.playerId === me && e.reason !== 'cooldown') cue('ui_deny', 'ui', N, undefined, { fallback: 'error' }); break;
  }
}
