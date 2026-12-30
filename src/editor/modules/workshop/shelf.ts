import type { Ctx } from '../../core/module';
import { openPicker, type PickItem } from '../../ui/picker';
import { chooseFile } from '../../ui/dom';
import type { AssetPart } from '../assets/game';
import { plain, propLabel } from '../assets/labels';
import { assetStore } from '../assets/store';
import { propCategory, propName } from '../scene/names';
import { locked } from '../../../pack/shape/objects';
import type { Desk } from './desk';
import { figureList, openFigure } from './figures';

const SLOT: Record<string, string> = { weapon: 'Waffen', offhand: 'Nebenhand', helm: 'Helme', chest: 'Brust', gloves: 'Handschuhe', legs: 'Beine', boots: 'Stiefel', amulet: 'Schmuck', ring: 'Schmuck' };
/** Alles, was sich in der Werkstatt öffnen lässt, mit Suche */
export class Shelf {
  constructor(private ctx: Ctx, private desk: Desk) {}
  private get assets() { return this.ctx.game.need().part<AssetPart>('assets'); }
  name(kind: string): string { const n = propName(kind); return n !== kind ? n : propLabel(kind) ?? plain(kind); }
  items(figures = true): PickItem[] {
    const { desk, ctx } = this, own = Object.entries(desk.objects.data.objects).filter(([, d]) => !d.of), taken = new Set(own.map(([id]) => `own_${id}`)); return [
      ...(figures ? own.map(([id, d]) => ({ value: `own:${id}`, label: d.name, group: 'Eigene Gegenstände', icon: 'cube' })) : []), ...(figures ? Object.entries(assetStore(ctx).files).filter(([, e]) => e.kind === 'model' && !e.from).map(([id, e]) => ({ value: `asset:${id}`, label: e.name, group: 'Eigene Modelle', icon: 'import' })) : []),
      ...this.assets.props().filter((p) => !taken.has(p.id) && !locked(`prop:${p.id}/0`)).map((p) => ({ value: `prop:${p.id}/0`, label: this.name(p.id), group: p.extra ? 'Stationen und Benutzbares' : propCategory(p.id), note: p.id, words: p.extra ? 'station benutzbar truhe altar' : undefined, icon: p.extra ? 'chest' : 'cube' })).sort((a, b) => a.group.localeCompare(b.group, 'de') || a.label.localeCompare(b.label, 'de')),
      ...desk.part.items().map((i) => ({ value: `item:${i.id}`, label: i.name, group: SLOT[i.slot] ?? 'Ausrüstung', note: i.kind, words: 'waffe ausrüstung schwert stab helm', icon: 'cube' })).sort((a, b) => a.group.localeCompare(b.group, 'de')), ...(figures ? figureList(ctx).map((f) => ({ value: `figure:${f.id}`, label: f.name, group: 'Figuren', icon: 'person', note: f.id })) : []),
    ];
  }
  pick(at: { x: number; y: number }, placeholder: string, figures: boolean): Promise<{ key: string; name: string } | null> { const l = this.items(figures); return new Promise((ok) => openPicker(at, l, (v) => ok({ key: v, name: l.find((i) => i.value === v)!.label }), { placeholder })); }
  async openAny(at: { x: number; y: number }): Promise<void> { await this.ctx.game.ready(); await this.desk.part.whole(); const t = await this.pick(at, 'Truhe, Baum, Schwert, Figur …', true); if (t) await this.open(t.key, t.name); }
  /** Öffnet, was gemeint ist: Requisite, Ausrüstung, eigenes Modell, eigener Gegenstand oder Figur */
  async open(key: string, name?: string): Promise<void> {
    const { desk } = this; if (key.startsWith('figure:')) { const id = key.slice(7); return openFigure(desk, id, name ?? figureList(this.ctx).find((f) => f.id === id)?.name ?? id); }
    if (key.startsWith('prop:own_')) key = `own:${key.slice(9).replace(/\/\d+$/, '')}`; if (key.startsWith('own:')) { const d = desk.savedOf(key)?.doc ?? desk.drafts.data.drafts[key]; if (!d) throw new Error('Diesen eigenen Gegenstand gibt es nicht mehr.'); return desk.start({ key, name: d.name }); }
    if (key.startsWith('asset:') || key.endsWith('.bin')) { const m = await this.usable(key, name); return desk.start({ key: `own:${this.free(m.name)}`, name: m.name, seed: m.from }); }
    if (key.startsWith('prop:') && !name) { const cut = key.lastIndexOf('/'), v = Number(key.slice(cut + 1)); name = this.name(key.slice(5, cut)) + (v ? ` (${v + 1})` : ''); } if (key.startsWith('item:') && !name) name = desk.part.items().find((i) => i.id === key.slice(5).replace(/#.*$/, ''))?.name ?? key.slice(5); return desk.start({ key, name: name ?? key });
  }
  /** Freie Kennung für einen neuen Gegenstand */ free(name: string): string { const base = (name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30) || 'gegenstand').padEnd(3, '_'); let id = base; for (let n = 2; Object.hasOwn(this.desk.objects.data.objects, id) || `own:${id}` in this.desk.drafts.data.drafts; n++) id = `${base}_${n}`; return id; }
  /** Bringt eine eingeführte GLB in das Format des Spiels. Einmal umgerechnet, bleibt die Fassung im Projekt. */
  async usable(ref: string, name?: string): Promise<{ from: string; name: string }> {
    const store = assetStore(this.ctx); if (!ref.startsWith('asset:')) return { from: ref, name: name ?? plain(ref.slice(ref.lastIndexOf('/') + 1).replace(/\.bin$/, '')) }; const id = ref.slice(6), e = store.files[id]; if (!e) throw new Error('Diese Datei gehört nicht mehr zum Projekt.'); if (e.ext === 'bin') return { from: ref, name: name ?? e.name }; const had = Object.entries(store.files).find(([, f]) => f.from === id && f.ext === 'bin'); if (had) return { from: `asset:${had[0]}`, name: name ?? e.name };
    const m = await this.assets.standalone(ref, await store.bytes(id)); if (!m.bytes) return { from: ref, name: name ?? e.name }; const kept = await store.stow(`${e.name} (aufgestellt)`, m.bytes, { from: id }); kept.keep(); return { from: `asset:${kept.id}`, name: name ?? e.name };
  }
  /** Eigenes Modell aus dem Projekt oder frisch vom Rechner */
  async ownModel(): Promise<{ from: string; name: string } | null> {
    const store = assetStore(this.ctx), have = Object.entries(store.files).filter(([, e]) => e.kind === 'model' && !e.from), way = have.length ? await this.ctx.dialogs.choose({ title: 'Eigenes Modell', text: 'Modelle im Format GLB, höchstens 24 MB.', options: [...have.slice(0, 12).map(([id, e]) => ({ value: id, label: e.name })), { value: '+', label: 'Neue Datei vom Rechner …' }] }) : '+'; if (!way) return null; if (way !== '+') return this.usable(`asset:${way}`); const f = await chooseFile('.glb,model/gltf-binary'); if (!f) return null; return this.usable(`asset:${await store.addFile(f, 'model')}`);
  }
}
