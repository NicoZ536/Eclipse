import './assets.css';
import type { Command } from '../../core/commands';
import type { EditorModule } from '../../core/module';
import { Shelf, browserPanel, pickFiles } from './browser';
import { ACCEPT_ALL } from './check';
import { dropZones, placeAsset } from './place';
import type { AssetItem } from './transfer';

/** Asset Browser: der ganze Bestand an Bildern, Modellen, Klängen, Schriften und Effekten mit Vorschau, Verwendung und Austausch */
export default { id: 'assets', title: 'Dateien', setup(ctx) {
  const shelf = new Shelf(ctx), open = async () => { ctx.dock.open('assets'); await shelf.start(); }; dropZones(ctx);
  const commands: Command[] = [
    { id: 'assets.show', title: 'Datei im Asset Browser zeigen', group: 'Dateien', args: [{ name: 'pfad', type: 'string', options: () => shelf.entries.slice(0, 3000).map((e) => e.key) }], run: async (key: string) => { await open(); if (!shelf.get(key)) throw new Error(`Die Datei „${key}“ gibt es nicht.`); shelf.show(key); } },
    { id: 'assets.refresh', title: 'Bestand neu lesen', group: 'Dateien', run: () => shelf.renew() },
    { id: 'assets.import', title: 'Dateien einführen …', group: 'Dateien', run: async () => { const l = await pickFiles(ACCEPT_ALL, true); if (l.length) { await open(); await shelf.import(l); } } },
    { id: 'assets.library', title: 'Ablage eingeführter Dateien …', group: 'Dateien', run: () => shelf.library() },
    { id: 'assets.place', title: 'Aus den Dateien in die Szene stellen', group: 'Dateien', args: [{ name: 'art', type: 'string', options: ['prop', 'figure', 'soundname', 'sound', 'model', 'sprite'], strict: true }, { name: 'kennung', type: 'string' }, { name: 'x', type: 'number', optional: true }, { name: 'z', type: 'number', optional: true }], run: (kind: AssetItem['kind'], ref: string, x?: number, z?: number) => placeAsset(ctx, { kind, ref, name: (ref.startsWith('asset:') ? shelf.store.files[ref.slice(6)]?.name : null) ?? ref.slice(ref.lastIndexOf('/') + 1).replace(/_/g, ' ') }, x !== undefined && z !== undefined ? { x, z } : null) },
    { id: 'assets.effect', title: 'Effekt neben dem Helden zeigen', group: 'Dateien', args: [{ name: 'effekt', type: 'string', options: () => Object.keys(shelf.dir?.raw.effects ?? {}) }], run: (id: string) => placeAsset(ctx, { kind: 'clip', ref: `fx:${id}`, name: id }, null) },
  ];
  return { commands, panels: [{ id: 'assets', title: 'Dateien', icon: 'assets', group: 'create', home: 'bottom', min: { w: 300, h: 180 }, mount: (host, view) => browserPanel(shelf, host, view) }] };
} } satisfies EditorModule;
