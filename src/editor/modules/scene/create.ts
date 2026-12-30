import { FORMS, MADE, type MadeKind, OWN_EFFECT, PARTICLES, type Value, type Vec } from '../../../pack/shape/scene';
import { REGION_OWN, THINGS, THING_HINT } from '../../../pack/shape/things';
import type { Store } from './store';

export interface Creation { label: string; icon: string; kind: MadeKind; p?: Record<string, Value>; hint?: string }
const FORM_ICON = 'cube', LOOK: Record<string, Record<string, Value>> = { embers: { count: 60, dot: 0.06 }, sparks: { color: '#ffd35c', count: 60, dot: 0.06, life: 1, rise: 2.4 }, smoke: { color: '#8a8490', count: 24, dot: 1.1, life: 5, rise: 0.9 }, dust: { color: '#d8c8a4', count: 60, dot: 0.07, life: 6, rise: 0.05 }, fireflies: { color: '#c8ff7a', count: 26, dot: 0.09, life: 6, rise: 0.05 }, leaves: { color: '#b58a46', count: 24, dot: 0.16, life: 6, rise: -0.8, drift: 0.8 }, snow: { color: '#eef4ff', count: 160, dot: 0.07, life: 6, rise: -1 }, bubbles: { color: '#a8e0ff', count: 30, dot: 0.16, life: 4, rise: 0.7 } };
/** Abstand in s, in dem ein kurzer Klang wiederkehrt */ export const SHORT_EVERY = 6;
/** Angaben einer Partikelquelle, wie Menü und Palette sie anlegen */ export const particlesOf = (style: string): Record<string, Value> => ({ style, ...LOOK[style] });
/** Alles, was sich neu anlegen lässt, in der Ordnung von Menü und Palette; null = Trennstrich */
export function creations(): (Creation | { label: string; icon: string; items: Creation[] } | null)[] {
  const one = (kind: MadeKind, label = MADE[kind].title, p?: Record<string, Value>): Creation => ({ label, icon: MADE[kind].icon, kind, p, hint: MADE[kind].hint });
  return [one('empty', 'Leeres Objekt'), { label: 'Grundkörper', icon: FORM_ICON, items: FORMS.map(([form, label]) => one('shape', label, { form })) }, { label: 'Licht', icon: 'light', items: [one('light', 'Punktlicht', { type: 'point' }), one('light', 'Scheinwerfer', { type: 'spot' }), one('light', 'Richtungslicht', { type: 'sun' })] }, one('camera'), null, { label: 'Benutzbares', icon: 'chest', items: [...THINGS.filter(([v]) => v !== 'event').map(([what, label]) => ({ ...one('thing', label, { what }), hint: THING_HINT[what] })), { ...one('thing', 'Händler', { what: 'event', event: 'shop' }), hint: 'Der erste Händler, der in dieses Gebiet passt; andere stehen im Inspektor' }, { ...one('thing', 'Ereignis', { what: 'event', event: 'any' }), hint: THING_HINT.event }] }, one('room', 'Raum mit Durchgang'), one('gate'), one('spawn'), one('trigger'), one('collider'), one('path'), null, one('sound'), { label: 'Partikel', icon: 'effect', items: [...PARTICLES.map(([style, label]) => one('particles', label, particlesOf(style))), { ...one('particles', 'Eigener Effekt', { style: OWN_EFFECT }), hint: 'Aus dem Fenster „Effekte“; welcher, steht im Inspektor' }] }];
}
export const flatCreations = (): Creation[] => creations().flatMap((c) => (!c ? [] : 'items' in c ? c.items : [c]));
/** Legt ein Objekt an, gleich so eingestellt, dass man es sieht: Ein Pfad beginnt mit drei Wegpunkten, ein Spawnpunkt mit einem Gegner des Gebiets. */
export function createAt(s: Store, kind: MadeKind, at: Vec, p: Record<string, Value> = {}): string[] {
  let out = ''; const b = s.need(); s.together(`${MADE[kind].title} erstellen`, () => {
    if (kind === 'spawn' && !p.enemy) { const k = s.ctx.game.need(), own = (k.registry.Regions.find(b.region as never) as { enemies?: { id: string }[] } | undefined)?.enemies?.[0]?.id; p = { ...p, enemy: own ?? k.catalog.enemies[0]?.id ?? '' }; }
    if (kind === 'thing' && (p.event === 'shop' || p.event === 'any')) { const e = s.events().find((q) => q.shop === (p.event === 'shop')); if (!e) throw new Error(p.event === 'shop' ? 'In dieses Gebiet kommt kein Händler.' : 'Für dieses Gebiet gibt es kein Ereignis.'); p = { ...p, event: e.id }; } if (kind === 'thing' && p.what === 'resource' && !p.resource) p = { ...p, resource: REGION_OWN[b.region] ?? 'moonwood' };
    if (kind === 'room') { const w = 18, q = s.part.roomSpot(at[0], at[2], w / 2); out = s.add('room', [q.x, 0, q.z], p); return; }
    if (kind === 'gate') { const f = s.part.fit(at[0], at[2]); if (f) { out = s.add('gate', [f.x, 0, f.z], { ...p, len: p.len ?? f.len }, { more: { rot: [0, f.yaw, 0] } }); return; } }
    const size: Partial<{ size: Vec; at: Vec }> = {}; if (kind === 'shape' && p.form === 'plane') { size.size = [4, 0.02, 4]; at = [at[0], -0.45, at[2]]; } out = s.add(kind, at, p, { more: size });
    if (kind === 'light' && p.type === 'spot') s.setMade([out.slice(5)], '', (m) => { m.at = [m.at[0], 6, m.at[2]]; m.p.range = 14; m.p.intensity = 24; }); if (kind === 'light' && p.type === 'sun') s.setMade([out.slice(5)], '', (m) => { m.at = [m.at[0], 6, m.at[2]]; m.rot = [35, 0, 0]; m.p.intensity = 6; });
    if (kind === 'camera') s.setMade([out.slice(5)], '', (m) => { m.at = [m.at[0], 9, m.at[2] + 9]; m.rot = [45, 180, 0]; });
    if (kind === 'path') [[0, 0], [4, 0], [4, 4]].forEach(([x, z], order) => s.add('waypoint', [at[0] + x!, 0, at[2] + z!], { order }, { parent: out }));
  }); return [out];
}
