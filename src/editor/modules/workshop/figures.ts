import type { Ctx } from '../../core/module';
import type { GearSlot } from '../../../contracts/sim';
import type { EntitiesData, KindPatch } from '../../../pack/shape/entities';
import { colorInput, numberInput, selectInput } from '../../ui/controls';
import { type PickItem, pickInput } from '../../ui/picker';
import { button, h } from '../../ui/dom';
import type { AssetPart } from '../assets/game';
import { partsList } from '../parts/view';
import type { Desk } from './desk';

/** Figur auf der Bühne. Was man ihr anlegt, ist eine Anprobe; Größe und Einfärbung einer Gegnerart gehören zum Projekt (Abschnitt „Wesen“). */
export interface HeroId { id: string; name: string; hero: boolean; gear: Partial<Record<GearSlot, string>>; tier: number; tint: string }
const SLOTS: readonly [GearSlot, string][] = [['weapon', 'Waffe'], ['offhand', 'Nebenhand'], ['helm', 'Kopf'], ['chest', 'Brust'], ['gloves', 'Hände'], ['legs', 'Beine'], ['boots', 'Füße']] as never;
export const heroes = ['guardian', 'shade', 'arcanist', 'soulcaller', 'c_guardian', 'c_arcanist', 'c_hunter', 'c_healer'];
export const figureList = (ctx: Ctx): { id: string; name: string }[] => (ctx.game.kit ? ctx.game.kit.part<AssetPart>('assets').figures().filter((f) => !/cat_/.test(f.id)).map((f) => ({ id: f.id, name: f.name ?? f.id })) : []);

export async function openFigure(desk: Desk, id: string, name: string): Promise<void> {
  const { ctx } = desk; if (/cat_|kuschel|gizmo/i.test(id)) throw new Error('Diese Figur ist gesperrt und bleibt, wie sie ist.'); await ctx.game.ready(); ctx.game.mode = 'edit'; desk.busy = `„${name}“ wird geholt …`; desk.bus.emit('view', undefined);
  try { const hero = heroes.includes(id); desk.figure = { id, name, hero, gear: {}, tier: 2, tint: '#2f5fb0' }; desk.enter(); desk.target = { key: `figure:${id}`, name }; desk.tool = 'move'; desk.clip = null; ctx.selection.set(null); const { bench } = desk.part; bench.show({ name, of: null, region: desk.region, order: [], parts: {} }); bench.setFloor(null); bench.stage.light(desk.region, desk.hour); await drawFigure(desk); bench.first(`figure:${id}`); } finally { desk.busy = ''; } ctx.scene.changed(); desk.bus.emit('open', undefined);
}
const patchOf = (ctx: Ctx, id: string): KindPatch => { const d = ctx.project.raw<EntitiesData>('entities'); return d.kinds?.[id] ?? d.tweaks?.[id] ?? {}; }, enemy = (ctx: Ctx, id: string) => ctx.game.kit?.registry.Enemies.find(id);
const usual = new Map<string, number>();
/** Größe im Verhältnis zur Art im Spiel */ const scaleOf = (ctx: Ctx, id: string) => { const e = enemy(ctx, id); if (!e) return 1; const p = patchOf(ctx, id); if (p.scale === undefined) { usual.set(id, e.scale); return 1; } return p.scale / (usual.get(id) ?? p.scale); };
export async function drawFigure(desk: Desk): Promise<void> { const f = desk.figure; if (!f) return; await desk.part.figure(f.id, { gear: f.gear, tier: f.tier, tint: f.tint, scale: scaleOf(desk.ctx, f.id) }); desk.bus.emit('view', undefined); }

/** Liste der Teile in der Karte; mit jedem Aufbau der Karten entsteht sie neu */ let list: ReturnType<typeof partsList> | null = null;
/** Karten zu einer Figur */
export function figureCards(desk: Desk, card: (title: string, icon: string, ...body: (HTMLElement | null)[]) => HTMLElement): HTMLElement[] {
  const { ctx } = desk, f = desk.figure!, e = enemy(ctx, f.id), again = () => void drawFigure(desk).catch((x) => ctx.log('error', x.message)), fail = (x: unknown) => ctx.log('error', x instanceof Error ? x.message : String(x));
  const patch = (label: string, fn: (p: KindPatch) => void, merge: string) => { ctx.project.edit('entities', `${f.name}: ${label}`, (raw) => { const d = raw as EntitiesData, own = d.kinds[f.id]; if (own) { fn(own); return; } const p = (d.tweaks[f.id] ??= {}); fn(p); if (!Object.keys(p).length) delete d.tweaks[f.id]; }, `${f.id}/${merge}`); again(); };
  const row = (label: string, el: HTMLElement, hint = '') => h('div.ed-field', h('span.ed-lab', { title: hint || label }, label), el), out: HTMLElement[] = [];
  if (e) {
    usual.has(f.id) || usual.set(f.id, patchOf(ctx, f.id).scale === undefined ? e.scale : e.scale); const size = numberInput({ get: () => Math.round(scaleOf(ctx, f.id) * 100), set: (v, p) => { if (p === 'end') patch('Größe', (q) => { const base = usual.get(f.id)!; if (v === 100) delete q.scale; else q.scale = Math.round(base * v) / 100; }, 'scale'); }, min: 20, max: 400, step: 5, unit: '%', label: 'Größe' }), p = patchOf(ctx, f.id), tone = colorInput(() => patchOf(ctx, f.id).coat?.[0] ?? '#808080', (v, ph) => { if (ph === 'end') patch('Einfärbung', (q) => { q.coat = [v, q.coat?.[1] || 0.45]; }, 'coat'); }, 'Einfärbung'), k = numberInput({ get: () => Math.round((patchOf(ctx, f.id).coat?.[1] ?? 0) * 100), set: (v, ph) => { if (ph === 'end') patch('Einfärbung', (q) => { if (v <= 0) delete q.coat; else q.coat = [q.coat?.[0] ?? '#808080', v / 100]; }, 'coat'); }, min: 0, max: 100, step: 5, unit: '%', label: 'Stärke' });
    out.push(card('Aussehen und Größe', 'material', h('p.ed-dim', `Gilt für jeden Gegner dieser Art: ${f.name}.`), row('Größe', size.el, 'Im Verhältnis zur Art im Spiel'), row('Einfärbung', tone.el), row('Stärke', k.el), p.scale !== undefined || p.coat ? button('Wie im Spiel', () => patch('wie im Spiel', (q) => { delete q.scale; delete q.coat; }, 'usual'), { icon: 'undo' }) : null, button('Farben und Stoffe einzeln …', () => { desk.close(); ctx.dock.open('materials'); }, { icon: 'material', title: 'Das Materialfenster ändert jedes Material dieser Figur' })));
  }
  { list?.dispose(); list = partsList(ctx); out.push(card('Teile', 'cube', h('p.ed-dim', 'Klick im Bild oder hier auf ein Teil: verschieben, drehen, austauschen, anderer Figur geben. Gilt immer und für jede Figur dieser Art.'), list.el)); }
  if (f.hero) {
    const items = desk.part.items(), kindOf = (slot: string) => items.filter((i) => i.slot === slot);
    out.push(card('Ausrüstung', 'person', h('p.ed-dim', 'Zum Anprobieren: Im Spiel trägt der Held, was er findet. Ändern lässt sich jedes Stück mit dem Stift, dann sieht es überall so aus.'), ...SLOTS.flatMap(([slot, label]) => { const l = kindOf(slot); if (!l.length) return []; const pick = pickInput({ label, empty: 'wie zu Beginn', items: (): PickItem[] => [{ value: '', label: 'wie zu Beginn' }, ...l.map((i) => ({ value: i.id, label: i.name, group: i.kind }))], get: () => f.gear[slot] ?? '', set: (v) => { if (v) f.gear[slot] = v; else delete f.gear[slot]; again(); desk.bus.emit('view', undefined); } }), id = f.gear[slot]; return [row(label, h('span.ed-row', pick.el, id ? button('', () => void desk.start({ key: `item:${id}`, name: items.find((i) => i.id === id)?.name ?? id }).catch(fail), { icon: 'edit', title: 'Dieses Stück in der Werkstatt öffnen' }) : null))]; }),
      row('Stufe', selectInput([0, 1, 2, 3, 4, 5].map((v) => ({ value: String(v), label: ['Gewöhnlich', 'Ungewöhnlich', 'Selten', 'Episch', 'Legendär', 'Finsternis'][v]! })), () => String(f.tier), (v) => { f.tier = Number(v); again(); }, 'Stufe').el, 'Edlere Stücke glänzen und leuchten mehr'), row('Tuch', colorInput(() => f.tint, (v, p) => { if (p === 'end') { f.tint = v; again(); } }, 'Farbe des Tuchs').el)));
  }
  if (!e && !f.hero) out.push(card('Aussehen', 'material', h('p.ed-dim', 'Farben und Stoffe dieser Figur stellst du im Materialfenster ein.'), button('Material öffnen', () => { desk.close(); ctx.dock.open('materials'); }, { icon: 'material' })));
  out.push(card('Bewegung', 'animation', h('p.ed-dim', 'Gehen, Kämpfen und Gesten bearbeitest du im Animation Editor.'), button('Bewegungen bearbeiten …', () => { const { id } = f; desk.close(); void ctx.commands.run('animation.open', id).catch(fail); }, { icon: 'animation', primary: true }))); return out;
}
