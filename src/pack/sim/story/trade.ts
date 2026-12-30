import type { Actor, DialogOption, Interactable } from '../../../contracts/sim';
import { RESOURCE_NAME, type ResourceId } from '../../../contracts/ids';
import { SHOPS, type ShopDef, type WareDef } from '../../../data/shops';
import { npcById, voiceOf } from '../../../data/npcs/book';
import { dist } from '../../../core/math';
import { DialogHandlers } from '../../../sim/registry';
import type { World } from '../../../sim/World';
import { offerBoons } from '../../../sim/world/api';
import { showDialog } from '../../../sim/world/dialogs';
import { desk, makeItem, meets } from './act';

/** Läden unterwegs: Man zahlt mit dem, was man in diesem Lauf gefunden hat. In der Zuflucht öffnet sich stattdessen das Fenster des Ladens (src/ui/panels/shop). */
const HANDLER = 'x_shop', FAR = 7; interface Deal { shop: string; i?: number }
const sold = (w: World, p: Actor, s: ShopDef, n: number): number => (w.mem.packSold?.[`${p.id}:${s.id}:${n}`] as number | undefined) ?? 0;
const priceText = (g: WareDef): string => Object.entries(g.price).map(([k, n]) => `${n} ${RESOURCE_NAME[k as ResourceId]}`).join(', ') || 'geschenkt';
const lack = (w: World, p: Actor, g: WareDef): string => { const r = w.lootOf(p.id).resources; for (const [k, n] of Object.entries(g.price)) if ((r[k as ResourceId] ?? 0) < n) return `du hast nur ${r[k as ResourceId] ?? 0} ${RESOURCE_NAME[k as ResourceId]}`; return ''; };
function show(w: World, playerId: number, s: ShopDef, i?: Interactable): void {
  const p = w.actor(playerId); if (!p) return; const options: DialogOption[] = []; s.wares.forEach((g, n) => { if (!meets(w, p, g.wants)) return; const left = g.stock ? g.stock - sold(w, p, s, n) : 1, why = left <= 0 ? 'ausverkauft' : lack(w, p, g); options.push({ id: `w${n}`, label: g.name, desc: `Preis: ${priceText(g)}${g.stock > 1 && left > 0 ? `, noch ${left}` : ''}${why ? ` (${why})` : ''}`, ...(why ? { disabled: true } : {}) }); });
  options.push({ id: 'close', label: 'Weitergehen', tone: 'neutral' }); const keeper = s.keeper ? npcById(s.keeper) : undefined;
  showDialog(w, playerId, { id: `shop_${(w.mem.packDialog = (w.mem.packDialog ?? 0) + 1)}`, kind: 'merchant', title: s.name, ...(keeper ? { speaker: keeper.name, who: voiceOf(keeper.id), tone: 'happy' as const } : {}), text: options.length > 1 ? s.hello || 'Seht euch in Ruhe um.' : 'Heute habe ich leider nichts für euch.', options }, HANDLER, { shop: s.id, ...(i ? { i: i.id } : {}) } satisfies Deal);
}
desk.shop = (w, playerId, id, i) => { const s = SHOPS.get(id); if (!s) return; if (w.state.run.phase === 'hub') w.emit({ type: 'panel', playerId, panel: `shop:${id}` }); else show(w, playerId, s, i); };
if (!DialogHandlers.find(HANDLER)) DialogHandlers.add(HANDLER, (w, playerId, option, d: Deal) => {
  const s = SHOPS.get(d.shop), p = w.actor(playerId), n = Number(option.slice(1)), g = s?.wares[n]; if (option === 'close' || !s || !p || !g) return; const i = d.i === undefined ? undefined : w.state.interactables.find((o) => o.id === d.i), no = (t: string) => w.toast(playerId, t, 'bad');
  // Alles erneut prüfen: Seit dem Öffnen ist Zeit vergangen
  if (!w.isAlive(p)) return no('Das geht nicht, solange du am Boden liegst.'); if (i && dist(p.x, p.z, i.x, i.z) > FAR) return no('Du bist zu weit weg.'); if (!meets(w, p, g.wants) || (g.stock && sold(w, p, s, n) >= g.stock)) return no('Das gibt es nicht mehr.'); const why = lack(w, p, g); if (why) return no(`Das geht nicht: ${why}.`);
  const r = w.lootOf(playerId).resources; for (const [k, v] of Object.entries(g.price)) r[k as ResourceId]! -= v; const m = (w.mem.packSold ??= {}) as Record<string, number>, key = `${playerId}:${s.id}:${n}`; m[key] = (m[key] ?? 0) + 1;
  switch (g.kind) {
    case 'potion': p.potions += g.n; break; case 'resource': { const k = g.what ?? 'gold'; r[k] = (r[k] ?? 0) + g.n; w.emit({ type: 'pickup', playerId, kind: 'resource', resource: k, amount: g.n }); break; } case 'heal': w.heal(null, p, p.stats.maxHp); break; case 'boon': offerBoons(w, playerId, { title: g.name }); return;
    default: for (let k = 0; k < g.n; k++) w.spawnPickup({ kind: 'item', ownerId: playerId, amount: 1, item: makeItem(w, p, g.rarity ?? 'uncommon', g.base), x: p.x + w.rng.range(-0.6, 0.6), z: p.z + w.rng.range(-0.6, 0.6) });
  }
  w.toast(playerId, `Gekauft: ${g.name}.`, 'good'); show(w, playerId, s, i);
});
