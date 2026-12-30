import type { Command } from '../../core/commands';
import type { EditorModule } from '../../core/module';
import { Editor } from './editor';
import { cutscenePanel } from './panel';
import { cardsPanel } from './simple/view';

/** Cutscene Editor: alle Filme des Spiels bearbeiten und eigene drehen. */
export default { id: 'cutscene', title: 'Film', setup(ctx) {
  const ed = new Editor(ctx), shows = () => !!ed.id, group = 'Film'; /* Nur beim Entwickeln: Prüfläufe erreichen damit den offenen Film */ if (import.meta.env?.DEV) (window as unknown as { __film: Editor }).__film = ed; const cmd = (id: string, title: string, run: Command['run'], more: Partial<Command> = {}): Command => ({ id: `cutscene.${id}`, title, group, run, ...more }), films = () => [...(ed.part?.films().map((f) => f.id) ?? []), ...Object.keys(ed.section.data.films).filter((x) => x.startsWith('x_'))], one = [{ name: 'Film', type: 'string' as const, options: films, strict: true }];
  const commands: Command[] = [
    cmd('open', 'Film im Editor öffnen', (id: string) => { ctx.dock.open('cutscene'); return ed.open(id); }, { args: one }), cmd('run', 'Film im Spiel abspielen', (id: string) => { ed.close(); return ed.need().run(id); }, { args: one }), cmd('new', 'Neuen Film anlegen …', () => { ctx.dock.open('cutscene'); ed.view?.newFilm(); }), cmd('create', 'Neuen Film mit leerer Bühne anlegen', (name: string, ground = 'meadow') => { ctx.dock.open('cutscene'); return ed.create(name, ground); }, { args: [{ name: 'Name', type: 'string' }, { name: 'Boden', type: 'string', optional: true, options: ['meadow', 'snow', 'sand', 'stone', 'ash', 'night', 'void'] }] }),
    cmd('toggle', 'Film abspielen oder anhalten', () => ed.play(), { key: 'Space', local: true, when: shows }), cmd('stop', 'Film anhalten und an den Anfang', () => ed.stop(), { when: shows }), cmd('seek', 'Zu einer Zeit des Films springen', (t: number) => ed.seek(t), { when: shows, args: [{ name: 'Sekunden', type: 'number', min: 0, max: 3600 }] }), cmd('key', 'Ansicht als Kamerapunkt oder Lage des Darstellers festhalten', () => ed.view?.key(), { key: 'K', local: true, when: shows }), cmd('split', 'Film am Abspielkopf schneiden', () => ed.split(), { key: 'S', local: true, when: shows }), cmd('addCut', 'Einstellung einfügen …', () => ed.view?.addCut(), { when: shows }),
    cmd('move', 'Darsteller verschieben', () => ed.view?.tool('pos'), { key: 'V', local: true, when: shows }), cmd('rotate', 'Darsteller drehen', () => ed.view?.tool('rot'), { key: 'R', local: true, when: shows }), cmd('look', 'Kamerafahrt oder Darsteller ins Bild rücken', () => ed.view?.look(), { when: shows }), cmd('format', 'Quer- oder Hochformat bearbeiten', (f: 'wide' | 'tall') => ed.view?.format(f), { when: shows, args: [{ name: 'Format', type: 'string', options: ['wide', 'tall'], strict: true }] }), cmd('duplicate', 'Film verdoppeln', () => ed.duplicate(), { when: shows }), cmd('remove', 'Eigenen Film löschen oder Film zurücksetzen', () => ed.remove(), { when: () => !!ed.doc }), cmd('close', 'Filmvorschau schließen', () => ed.close(), { when: shows }),
  ];
  return { panels: [cutscenePanel(ed), cardsPanel()], commands };
} } satisfies EditorModule;
