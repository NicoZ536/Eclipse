/** Effektmodule des Wächters: geliehene Auren seiner Fähigkeiten und das Verhalten seiner Talente. */
import type { EffectDef } from '../../contracts/defs';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { dist } from '../../core/math';
import { effectsOf } from '../../sim/combat/effects';
import { away, burst, foesNear } from '../../sim/combat/kit';
import type { DamageSpec } from '../../sim/combat/damage';
import { effect, flags } from './build';

// ------------------------------------------------------------ Geliehene Auren
/**
 * Hängt einem Akteur ein Effektmodul an, unabhängig von Klasse oder setup – so wirken Schutzauren auf Spieler wie Begleiter.
 * Zonen rufen dies jeden Tick auf (überlebt damit auch recomputeStats); die Wirkdauer steht im mem-Eintrag des Moduls.
 */
export function lend(w: World, a: Actor, def: EffectDef) {
  const list = effectsOf(w, a);
  if (!list.some((e) => e.def === def)) list.push({ def, value: 1 });
}

/** Banner der Wacht. mem.g_ward: { until, cut, by } – cut = Anteil des abgewehrten Schadens, by = Wächter, von dem er stammt. */
export const WARD: EffectDef = {
  id: 'g_aura_ward',
  incoming: ({ w, a }) => (a.mem.g_ward?.until > w.state.time ? 1 - a.mem.g_ward.cut : 1),
};
/** Bei mehreren Bannern zählt das stärkste. Nur sein eigener Wächter verlängert es, sonst hielte ein schwächeres den höheren Wert fest. */
export function ward(w: World, a: Actor, cut: number, by: number) {
  const now = w.state.time, cur = a.mem.g_ward as { until: number; cut: number; by: number } | undefined;
  lend(w, a, WARD);
  if (cur && cur.until > now && cur.by !== by && cur.cut > cut) return;
  a.mem.g_ward = { until: now + 0.1, cut, by };
}

interface Oath { until: number; by: number; share: number }
/** Wächter, der gerade Schaden für `a` trägt. Umgeleiteter Schaden selbst wird nie weitergereicht. */
function oathOf(w: World, a: Actor): { link: Oath; keeper: Actor } | null {
  const link = a.mem.g_oath as Oath | undefined;
  if (!link || link.until <= w.state.time || a.mem.g_oathBusy) return null;
  const keeper = w.actor(link.by);
  if (!w.isAlive(keeper) || away(w, keeper)) return null; // Getrennte sind unverwundbar und tragen nichts
  return { link, keeper };
}
/** Getragener Schaden lässt dem Wächter immer den letzten Lebenspunkt, ohne „Letzter Stand“ zu verbrauchen. */
const STEADFAST: EffectDef = { id: 'g_aura_steadfast', onLethal: ({ a }) => { if (!a.mem.g_oathBusy) return false; a.hp = Math.min(a.hp, 1); return true; } };
/** Blutschwur: mindert den Schaden des Partners und lädt den fehlenden Teil dem Wächter auf (nie tödlich). */
export const OATH: EffectDef = {
  id: 'g_aura_oath',
  incoming: ({ w, a }) => 1 - (oathOf(w, a)?.link.share ?? 0),
  onHurt: ({ w, a, amount }) => {
    const o = oathOf(w, a); if (!o) return;
    const { keeper, link } = o, moved = (amount * link.share) / (1 - link.share), list = effectsOf(w, keeper);
    if (!list.some((e) => e.def === STEADFAST)) list.unshift({ def: STEADFAST, value: 1 }); // vor allen anderen Rettungen
    keeper.mem.g_oathBusy = true;
    w.damage(null, keeper, { amount: moved, flat: true, raw: true, element: 'physical', dot: true, linked: true, secondary: true, canCrit: false });
    keeper.mem.g_oathBusy = false;
  },
};

/** mem.g_wrath: bonus = zusätzlicher Wellenschaden (0.3 = +30 Prozentpunkte am Ziel). */
export interface Wrath { until: number; next: number; bonus: number }
/** Zorn des Eides: Nahkampftreffer schlagen Schockwellen, am Ziel stark, ringsum schwächer. */
export const WRATH: EffectDef = {
  id: 'g_aura_wrath',
  onHit: ({ w, a, target, tags }) => {
    const m = a.mem.g_wrath as Wrath | undefined, now = w.state.time;
    if (!m || m.until <= now || m.next > now || !tags.includes('melee')) return;
    m.next = now + 0.4 - 1e-6;
    const spec: DamageSpec = { amount: 0.25, element: 'physical', poise: 12, tags: ['aoe'], ability: 'wrath_of_oath', secondary: true }, { x, z } = target;
    burst(w, a, x, z, 2.5, spec, 'wrath_wave', target.id);
    w.damage(a, target, { ...spec, amount: 0.6 + m.bonus, x, z });
  },
};
effect(WARD, OATH, WRATH);

// ------------------------------------------------------------ Bollwerk
flags(
  'g_banner_ward', // Banner: zusätzliche Schadensminderung (Prozentpunkte)
  'g_banner_carried', // Banner folgt dem Wächter
  'g_ward_shield', // Schutzfelder geben beim Errichten Schild (% Leben)
  'g_uny_shield', 'g_uny_dur', // Unerschütterlich: Schild (Prozentpunkte), Dauer (s)
  'g_uny_share', // Unerschütterlich: Anteil des Schilds für den nächsten Gefährten (%)
);
effect(
  // „Eherner Wille“: gilt für den Zustand Unerschütterlich, gleich woher er stammt.
  { id: 'g_uny_might', outgoing: ({ w, a, value }) => (w.has(a, 'fortify') ? 1 + value / 100 : 1) },
  { id: 'g_parry_heal', onParry: ({ w, a, value }) => { w.heal(null, a, (a.stats.maxHp * value) / 100); } },
  { id: 'g_thorns', onHurt: ({ w, a, value, source }) => {
    if (!source || source.team === a.team || (a.mem.g_thornsT ?? 0) > w.state.time || dist(a.x, a.z, source.x, source.z) > 4 + source.radius) return;
    a.mem.g_thornsT = w.state.time + 0.5;
    w.emit({ type: 'fx', fx: 'thorns', x: source.x, z: source.z, r: 0.8, element: 'physical' });
    w.damage(a, source, { amount: value / 100, element: 'physical', poise: 8, secondary: true });
  } },
  // value = Sperrzeit in Sekunden
  { id: 'g_last_stand', onLethal: ({ w, a, value }) => {
    if ((a.mem.g_lastStandT ?? 0) > w.state.time) return false;
    a.mem.g_lastStandT = w.state.time + value; a.hp = 1;
    w.status(a, 'invulnerable', 3, { src: a });
    w.emit({ type: 'fx', fx: 'last_stand', x: a.x, z: a.z, r: 3, element: 'spirit' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 });
    return true;
  } },
);

// ------------------------------------------------------------ Zorn
flags(
  'g_bash_crush', // Schildstoß: mehr Schaden, kein Rückstoß
  'g_charge_fire', // Ansturm: Feuerspur (% Schaden je Tick)
  'g_wrath_wave', 'g_wrath_dur', // Zorn des Eides: Wellenschaden am Ziel (Prozentpunkte), Dauer (s)
);
effect(
  { id: 'g_kill_heal', onKill: ({ w, a, value }) => { w.heal(null, a, (a.stats.maxHp * value) / 100); } },
  { id: 'g_dmg_controlled', outgoing: ({ w, target, value }) => (w.has(target, 'stun') || w.has(target, 'root') || w.has(target, 'freeze') ? 1 + value / 100 : 1) },
  { id: 'g_fury',
    outgoing: ({ w, a, value }) => 1 + (furyOf(w, a) * value) / 100,
    onHit: ({ w, a, heavy }) => {
      // Ein Schlag zählt einmal, egal wie viele er trifft.
      if (!heavy || a.mem.g_fury?.tick === w.state.tick) return;
      const n = Math.min(5, furyOf(w, a) + 1);
      a.mem.g_fury = { n, until: w.state.time + 6, tick: w.state.tick };
      w.emit({ type: 'fx', fx: 'oath_fury', x: a.x, z: a.z, r: 0.6 + 0.2 * n, element: 'fire' }); // wächst mit den Stapeln
    } },
);
/** Aktuelle Stapel von „Eid der Raserei“. */
export const furyOf = (w: World, a: Actor): number => (a.mem.g_fury?.until > w.state.time ? a.mem.g_fury.n : 0);

// ------------------------------------------------------------ Erschütterung
flags(
  'g_split_after', // Erdspalter: schwächer, dafür zwei Nachbeben
  'g_split_pull', // Erdspalter: Sog in der Spalte
  'g_leap_pull', // Urteilssprung: Sog am Zielpunkt
  'g_roar_dmg', 'g_roar_poise', // Herausforderung: Schaden (%), Haltungsschaden
  'g_bash_stun', // Schildstoß: Betäubung (s)
);
effect(
  { id: 'g_dmg_stunned', outgoing: ({ w, target, value }) => (w.has(target, 'stun') ? 1 + value / 100 : 1) },
  // Jedes Taumeln wird je Wächter nur einmal gewertet: erkennbar am Aktionsobjekt des Gegners.
  { id: 'g_epicenter', onTick: ({ w, a, value }) => {
    const key = `g_quake${a.id}`;
    for (const e of foesNear(w, a, a.x, a.z, 12)) {
      if (e.action?.id !== 'stagger' || e.mem[key] === e.action) continue;
      e.mem[key] = e.action;
      if ((a.mem.g_quakeT ?? 0) > w.state.time) continue;
      a.mem.g_quakeT = w.state.time + 1.5;
      burst(w, a, e.x, e.z, 4, { amount: value / 100, element: 'physical', heavy: true, poise: 40, tags: ['aoe'], secondary: true }, 'epicenter');
      w.emit({ type: 'shake', x: e.x, z: e.z, power: 0.45 });
    }
  } },
);
