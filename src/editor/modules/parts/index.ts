import type { Actor } from '../../../contracts/sim';
import { type ObjectDoc, type ObjectsData, layAt } from '../../../pack/shape/objects';
import { NO_CATS, untouchable } from '../../../pack/shape/parts';
import type { Command } from '../../core/commands';
import type { AssetPart } from '../assets/game';
import type { EntityPart } from '../entities/game';
import type { EditorModule } from '../../core/module';
import { clear, h } from '../../ui/dom';
import { partsDesk } from './desk';
import type { Mode } from './model';
import { lastingSeat } from './seats';
import { mountStrip, partsList } from './view';

/** Teile einer Figur unabhängig bewegen: Schwert, Schild, Hut, Umhang, Tasche. Bewegung, Film und Werkstatt setzen sich hier an denselben Tisch. */
export default { id: 'parts', title: 'Teile', setup(ctx) {
  const desk = partsDesk(ctx), group = 'Teile', on = () => !!desk.chosen, cmd = (id: string, title: string, run: Command['run'], more: Partial<Command> = {}): Command => ({ id: `parts.${id}`, title, group, run, ...more }), mode = (m: Mode) => () => desk.mode(m); mountStrip(ctx);
  /** Legt das gewählte Teil als eigenen Gegenstand ab */
  async function keep(given?: string) {
    const from = desk.source, p = desk.part!.found.find((x) => x.id === desk.chosen), name = given ?? (await ctx.dialogs.prompt({ title: 'Als eigenen Gegenstand ablegen', label: 'Name', value: desk.name(), ok: 'Ablegen' })); if (!name?.trim()) return; if (untouchable(from)) throw new Error(NO_CATS);
    const l = ctx.project.raw<ObjectsData>('objects').objects ?? {}, base = (name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30) || 'teil').padEnd(3, '_'); let id = base; for (let n = 2; Object.hasOwn(l, id); n++) id = `${base}_${n}`;
    /* Eine Waffe steht aufrecht, alles Übrige wie an der Figur; beides auf dem Boden */ const blade = p?.kind === 'weapon', bone = p?.way === 'bone', lay = layAt([0, 0, 0]); if (p) { const pivot = bone ? desk.part!.pivot(p.id) : p.at; lay.at = [0, Math.round(-(blade ? p.lo[2] - pivot[2] : p.lo[1] - pivot[1]) * 1000) / 1000, 0]; if (blade) lay.rot = [-90, 0, 0]; }
    const doc: ObjectDoc = { name: name.trim().slice(0, 60), of: null, region: 'woods', order: ['teil'], parts: { teil: { kind: 'mesh', name: name.trim().slice(0, 60), ...lay, src: { from } } } }; ctx.project.edit('objects', `„${doc.name}“ ablegen`, (d) => { (d as ObjectsData).objects[id] = doc; }); ctx.dialogs.toast(`„${doc.name}“ steht jetzt in „Dateien“. In der Werkstatt lässt es sich verändern, in Szene und Film aufstellen.`, 'good');
  }
  const commands: Command[] = [
    cmd('choose', 'Teil einer Figur wählen', (name: string) => { const r = desk.rows().find((x) => x.id === name || x.name === name); if (!r) throw new Error('Dieses Teil gibt es hier nicht.'); desk.choose(r.id); }, { args: [{ name: 'Teil', type: 'string', options: () => desk.rows().map((r) => r.id) }], when: () => !!desk.seat }), cmd('none', 'Teil loslassen', () => desk.choose(null), { key: 'Escape', local: true, when: on }),
    cmd('with', 'Teil bewegt sich mit der Hand', mode('with'), { when: on }), cmd('stay', 'Teil bleibt, wo es ist', mode('stay'), { when: on }), cmd('lead', 'Hand folgt dem Teil', mode('lead'), { when: on }), cmd('give', 'Teil an die andere Hand geben', () => { const n = desk.now()!, left = n.key.to.k === 'bone' && n.key.to.id === 'wpnL', main = desk.chosen === 'wpnL' ? 'L' : 'R'; desk.give(main === 'R' ? (left ? { k: 'home' } : { k: 'bone', id: 'wpnL' }) : n.key.to.k === 'bone' && n.key.to.id === 'wpnR' ? { k: 'home' } : { k: 'bone', id: 'wpnR' }); }, { when: on }),
    cmd('stick', 'Teil in den Boden stecken', () => desk.ground('stick'), { when: on }), cmd('lay', 'Teil auf den Boden legen', () => desk.ground('lay'), { when: on }), cmd('show', 'Teil ein- oder ausblenden', () => desk.show(!!desk.now()?.key.hide), { when: on }), cmd('key', 'Schlüssel für das gewählte Teil setzen', () => desk.key(), { when: on }), cmd('keep', 'Teil als eigenen Gegenstand ablegen …', keep, { when: on, args: [{ name: 'name', type: 'string', optional: true }] }), cmd('reset', 'Teil wie im Spiel', () => desk.reset(), { when: on }),
    cmd('scene', 'Teile der gewählten Figur in der Szene bewegen', () => scene(ctx.selection.main), { when: () => !!ctx.selection.main?.startsWith('actor:') || !!folk(ctx.selection.main) }),
  ];
  // ---- Figuren in der Szene: Was hier geschieht, gilt für jede Figur dieser Art
  /** Figur hinter einem Bewohner der Karte; ihn stellt die Karte selbst auf, seine Teile öffnet deshalb die Werkstatt */ const folk = (ref: string | null): string | null => { const kit = ctx.game.kit; if (!ref || !kit?.world || !/^(thing:|use:npc)/.test(ref)) return null; const own = kit.part<EntityPart>('entities'), o = kit.world.state.interactables.find((x) => x.kind === 'npc' && (ref === `thing:${x.id}` || own.owner(x.id) === ref)), id = o?.kind === 'npc' ? `npc_${String(o.data.npc ?? '')}` : ''; return id && !untouchable(id) && kit.part<AssetPart>('assets').figures().some((f) => f.id === id) ? id : null; };
  function scene(ref: string | null) { const home = folk(ref); if (home) { void Promise.resolve(ctx.commands.run('workshop.open', `figure:${home}`)).catch((e) => ctx.log('error', e instanceof Error ? e.message : String(e))); return; } const id = Number(ref?.slice(6)), a = ctx.game.kit?.world?.actor(id) as Actor | undefined, fig = () => ctx.game.kit?.parts.stage?.figs.get(id) as { model?: { key: string } } | undefined, figure = fig()?.model?.key.split('|')[0]; if (!a || !figure) throw new Error('Wähle zuerst eine Figur in der Szene.'); if (untouchable(figure)) throw new Error(NO_CATS); ctx.game.mode = 'edit'; ctx.dock.open('parts'); ctx.selection.set(null); desk.sit(lastingSeat(ctx, desk, { key: `scene:${id}`, figure, fig: fig as never })); }
  ctx.selection.bus.on('change', () => { /* Der Anfasser der Szene und der des Teils stünden sonst übereinander */ if (ctx.selection.main) desk.rise('scene:'); }); ctx.game.bus.on('mode', (m) => { if (m === 'play') desk.rise('scene:'); });
  ctx.scene.extend('actor', (ref) => { const f = ctx.game.kit?.parts.stage?.figs.get(Number(ref.slice(6))) as { model?: { key: string } } | undefined, id = f?.model?.key.split('|')[0]; if (!id || untouchable(id)) return []; return [{ kind: 'action', key: 'parts', label: 'Teile bewegen …', group: 'Animation', hint: 'Schwert, Schild, Umhang … lösen, verschieben, austauschen. Gilt für jede Figur dieser Art.', run: () => scene(ref) }]; });
  for (const source of ['thing', 'use']) ctx.scene.extend(source, (ref) => (folk(ref) ? [{ kind: 'action', key: 'parts', label: 'Teile bewegen …', group: 'Animation', hint: 'Öffnet die Figur in der Werkstatt. Was du dort änderst, gilt überall im Spiel.', run: () => scene(ref) }] : []));
  return { commands, panels: [{ id: 'parts', title: 'Teile der Figur', icon: 'cube', group: 'create', home: 'right', min: { w: 240, h: 200 }, mount(host, view) {
    const list = partsList(ctx), head = h('p.pt-intro'), box = h('div.pt-panel', { style: 'overflow:auto;flex:1 1 0;min-height:0' }, head, list.el); host.append(box); const draw = () => { const s = desk.seat; clear(head, s ? (s.timeless ? 'Gilt immer und für jede Figur dieser Art.' : 'Gilt ab dem Abspielkopf. Klick auf ein Teil, dann wähle im Bild, woran es hängt.') : 'Klick auf ein Teil einer Figur: im Fenster „Animation“, im Film unter „Figur animieren“, in der Werkstatt oder mit „Teile bewegen“ an einer Figur der Szene.'); }; draw(); view.tidy.add(desk.bus.on('change', draw)); view.tidy.add(() => list.dispose());
  } }] };
} } satisfies EditorModule;
