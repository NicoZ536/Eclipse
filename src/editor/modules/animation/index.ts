import type { Command } from '../../core/commands';
import type { EditorModule } from '../../core/module';
import { Editor } from './editor';
import { animationPanel } from './panel';

/** Animation Editor: alle Bewegungen aller Figuren ansehen, verändern und eigene anlegen. */
export default { id: 'animation', title: 'Animation', setup(ctx) {
  const ed = new Editor(ctx), shows = () => !!ed.pick, group = 'Animation', cmd = (id: string, title: string, run: Command['run'], more: Partial<Command> = {}): Command => ({ id: `animation.${id}`, title, group, run, ...more }), figures = () => ed.part?.figures().map((f) => f.id) ?? [], clips = () => Object.keys(ed.section.data.clips);
  const commands: Command[] = [
    cmd('open', 'Animation einer Figur ansehen', (figure: string, move = 'idle', take = 0) => { ctx.dock.open('animation'); return ed.open({ figure, move, take, clip: null }); }, { args: [{ name: 'Figur', type: 'string', options: figures, strict: true }, { name: 'Bewegung', type: 'string', optional: true, options: ['idle', 'walk', 'run', 'clip:attack1', 'clip:heavy', 'clip:death'] }, { name: 'Fassung', type: 'integer', optional: true, min: 0, max: 40 }] }),
    cmd('toggle', 'Animation abspielen oder anhalten', () => ed.play(), { key: 'Space', local: true, when: shows }), cmd('stop', 'Animation anhalten und an den Anfang', () => ed.stop(), { when: shows }), cmd('seek', 'Zu einer Zeit der Animation springen', (t: number) => ed.seek(t), { when: shows, args: [{ name: 'Sekunden', type: 'number', min: 0, max: 3600 }] }),
    cmd('key', 'Schlüsselbild setzen', () => ed.key(), { key: 'K', local: true, when: shows }), cmd('bake', 'Bewegung in Schlüsselbilder umwandeln', () => ed.bake(), { when: () => !!ed.pick?.move }), cmd('duplicate', 'Animation verdoppeln', () => ed.duplicate(), { when: shows }), cmd('remove', 'Eigene Animation löschen oder zurücksetzen', () => ed.remove(), { when: () => !!ed.id }), cmd('inWorld', 'Animation im laufenden Spiel zeigen', () => ed.inWorld(), { when: () => shows() && !ed.thing }), cmd('close', 'Vorschau der Animation schließen', () => ed.close(), { when: shows }),
    cmd('rotate', 'Knochen drehen', () => ed.view?.tool('rot'), { key: 'R', local: true, when: shows }), cmd('move', 'Knochen oder Objekt verschieben', () => ed.view?.tool('pos'), { key: 'V', local: true, when: shows }), cmd('curves', 'Kurven oder Zeitleiste zeigen', () => ed.view?.curves(), { key: 'C', local: true, when: shows }), cmd('bones', 'Knochen ein- und ausblenden', () => ed.view?.bones(), { key: 'B', local: true, when: shows }),
    cmd('bone', 'Knochen wählen', (b: string) => ed.need().pick(b), { when: shows, args: [{ name: 'Knochen', type: 'string', options: () => ed.part?.bones().map((b) => b.name) ?? [], strict: true }] }), cmd('play', 'Animation auf Zuruf auslösen', (id: string) => ed.need().call(id), { args: [{ name: 'Kennung', type: 'string', options: clips, strict: true }] }),
  ];
  // Eine Figur der Szene: ihre Bewegungen aus dem Inspektor heraus öffnen
  ctx.scene.extend('actor', (ref) => { const id = Number(ref.slice(6)), a = ctx.game.kit?.world?.actor(id); if (!a) return []; return [{ kind: 'action', key: 'animation', label: 'Bewegungen bearbeiten …', group: 'Animation', run: async () => { ctx.dock.open('animation'); const f = ctx.game.kit!.parts.stage?.figs.get(id) as { model?: { key: string } } | undefined, figure = f?.model?.key.split('|')[0]; if (!figure || !ed.figure(figure)) throw new Error('Diese Figur hat kein bearbeitbares Skelett.'); await ed.open({ figure, move: a.anim.clip === 'walk' || a.anim.clip === 'run' ? a.anim.clip : 'idle', take: 0, clip: null }); } }]; });
  return { panels: [animationPanel(ed)], commands };
} } satisfies EditorModule;
