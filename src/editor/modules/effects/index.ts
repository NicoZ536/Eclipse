import './effects.css';
import type { EditorModule } from '../../core/module';
import { linkSources, searchSources } from '../../core/search';
import { type EffectsData, TEMPLATES } from '../../../pack/shape/effects';
import { LINE, type MenuItem } from '../../ui/menu';
import { Desk } from './desk';
import { mountLayers } from './layers';
import { mountList } from './list';
import { mountValues } from './values';

/** Effekt-Editor: die Effekte des Spiels und eigene, auf leerer Bühne, aus Schichten */
export default { id: 'effects', title: 'Effekte', setup(ctx) {
  const desk = new Desk(ctx), group = 'Effekte', open = () => !!desk.open, run = (id: string, ...a: unknown[]) => () => void ctx.commands.run(id, ...a).catch((e) => ctx.dialogs.toast(e.message, 'bad'));
  /** Alle drei Fenster. Wer sie zugemacht hat, bekommt sie an ihrem Platz zurück. */
  const windows = () => { for (const id of ['effects', 'effects.values', 'effects.layers', 'viewport']) ctx.dock.open(id); };
  searchSources.set('effects', () => [...TEMPLATES.map((t) => ({ label: t.id === 'empty' ? 'Neuer Effekt' : `Neuer Effekt: ${t.title}`, note: t.hint, icon: 'effect', words: 'partikel vfx anlegen erstellen vorlage', lead: 2, run: run('effects.create', t.id) })), ...Object.entries(desk.sec.data.own).map(([id, e]) => ({ label: e.name, note: 'Eigener Effekt', icon: 'effect', words: 'partikel vfx effekt', lead: 2, run: run('effects.edit', id) })), ...desk.list().map((e) => ({ label: e.name, note: `Effekt · ${e.group}`, icon: 'effect', words: `${e.words} partikel vfx`, run: run('effects.edit', e.id) }))]);
  linkSources.set('effects', ((d: EffectsData) => [...Object.entries(d.own).map(([id, e]) => ({ id, name: e.name, links: e.layers.flatMap((l) => (l.kind === 'sound' && l.p.name ? [{ to: `Sounds/${String(l.p.name)}`, what: 'spielt' }] : [])), open: () => desk.show(id) })), ...Object.entries(d.abilities).map(([id, u]) => ({ id: `ability-${id}`, name: `Effekt an „${(desk.ready && desk.part.abilities().find((a) => a.id === id)?.name) || id}“`, links: [{ to: `Abilities/${id}`, what: 'erscheint bei' }, ...[u.windup, u.active, u.hit].flatMap((x) => (x ? [{ to: `effects/${x}`, what: 'zeigt' }] : []))] }))]) as never);
  ctx.menu('Objekt/Effekt', (): MenuItem[] => [{ label: 'Effekte ansehen und ändern', icon: 'effect', run: run('effects.open') }, LINE, ...TEMPLATES.map((t) => ({ label: t.id === 'empty' ? 'Neu: leer' : `Neu: ${t.title}`, icon: t.icon, hint: t.hint, run: run('effects.create', t.id) }))]);
  return {
    panels: [
      { id: 'effects', title: 'Effekte', icon: 'effect', group: 'create', home: 'left', min: { w: 210, h: 160 }, mount: (host, view) => mountList(host, view, desk) },
      { id: 'effects.layers', title: 'Ablauf des Effekts', icon: 'history', group: 'create', home: 'bottom', tall: true, min: { w: 420, h: 130 }, mount: (host, view) => mountLayers(host, view, desk) },
      { id: 'effects.values', title: 'Effektwerte', icon: 'inspect', group: 'create', home: 'right', min: { w: 230, h: 160 }, mount: (host, view) => mountValues(host, view, desk) },
    ],
    commands: [
      { id: 'effects.open', title: 'Effekte ansehen und ändern', group, run: windows },
      { id: 'effects.create', title: 'Neuer Effekt aus einer Vorlage', group, args: [{ name: 'vorlage', type: 'string', options: TEMPLATES.map((t) => t.id), strict: true }], run: async (id: string) => { await ctx.game.ready(); windows(); return desk.create(id); } },
      { id: 'effects.edit', title: 'Effekt öffnen', group, args: [{ name: 'effekt', type: 'string', options: () => [...Object.keys(desk.sec.data.own), ...desk.list().map((e) => e.id)] }], run: async (id: string) => { await ctx.game.ready(); windows(); desk.show(id); } },
      { id: 'effects.show', title: 'Effekt in der Szene neben dem Helden zeigen', group, args: [{ name: 'effekt', type: 'string', options: () => [...Object.keys(desk.sec.data.own), ...desk.list().map((e) => e.id)] }], run: (id: string) => { desk.close(); desk.part.inScene(id); } },
      { id: 'effects.play', title: 'Effekt abspielen oder anhalten', group, key: 'Space', local: true, when: open, run: () => { desk.part.playing = !desk.part.playing; } },
      { id: 'effects.close', title: 'Effektbühne schließen', group, key: 'Escape', local: true, when: open, run: () => { if (desk.picked.length) desk.pick([]); else desk.close(); } },
    ],
  };
} } satisfies EditorModule;
