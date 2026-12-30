import type { EditorModule } from '../../core/module';
import './materials.css';
import { PALETTES } from '../../../pack/shape/materials';
import { isPicture } from '../assets/picture';
import { acceptAssets } from '../assets/transfer';
import { Model } from './model';
import { materialsPanel } from './panel';
import { shaderPanel } from './shader';

/** Materialien, Bildstil, Texturen und Shader des laufenden Spiels */
export default { id: 'materials', title: 'Material und Shader', setup(ctx) {
  const m = new Model(ctx), chosen = () => !!m.key;
  ctx.tool({ id: 'materials.pick', title: 'Material im Bild wählen', icon: 'material', group: 'look', command: 'materials.pick', active: () => m.picking });
  // Ein Bild aus „Dateien“ auf eine Fläche der Szene ziehen; im Oberflächen-Betrieb gehört das Bild der Oberfläche.
  if (ctx.viewport) acceptAssets(ctx.viewport.stage, { accept: (i) => i.kind === 'image' && isPicture(i) && ctx.viewport!.stage.dataset.uiedit !== 'on' && !!ctx.game.kit?.world, drop: ([i], e) => { const r = ctx.game.frame.getBoundingClientRect(), k = r.width / (ctx.game.frame.clientWidth || 1), key = m.part.pick((e.clientX - r.left) / k, (e.clientY - r.top) / k)[0]; if (!key) { ctx.dialogs.toast('Hier ist kein Material.'); return; } m.take(i!, key).then((id) => { if (!id) return; m.scan(); m.select(key); ctx.dock.open('materials'); ctx.dialogs.toast(`„${i!.name}“ liegt jetzt auf „${m.nameOf(key)}“.`, 'good'); }, (x) => ctx.log('error', x.message)); } });
  return { panels: [materialsPanel(m), shaderPanel(m)], commands: [
    { id: 'materials.pick', title: 'Material im Bild wählen', group: 'Material', key: 'Shift+M', run: () => { if (!ctx.dock.isOpen('materials')) ctx.dock.open('materials'); m.picking = !m.picking; } },
    { id: 'materials.stopPicking', title: 'Materialwahl beenden', group: 'Material', key: 'Escape', local: true, when: () => m.picking, run: () => { m.picking = false; } },
    { id: 'materials.select', title: 'Material auswählen', group: 'Material', args: [{ name: 'name', type: 'string', options: () => m.rows.map((r) => r.key) }], run: (key: string) => { m.scan(); if (!m.rows.some((r) => r.key === key)) throw new Error(`Das Material „${key}“ ist nicht in der Szene.`); m.select(key); ctx.dock.open('materials'); } },
    { id: 'materials.create', title: 'Neues Material', group: 'Material', run: () => { m.create(); ctx.dock.open('materials'); } }, { id: 'materials.duplicate', title: 'Material verdoppeln', group: 'Material', when: chosen, run: () => { m.duplicate(m.key!); } }, { id: 'materials.reset', title: 'Material zurücksetzen', group: 'Material', when: () => chosen() && (m.touched(m.key!) || !!m.data.swaps[m.key!]), run: () => m.reset(m.key!) },
    { id: 'materials.resetAll', title: 'Alle Änderungen an Materialien verwerfen', group: 'Material', run: () => m.section.edit('Alle Materialien zurücksetzen', (d) => { d.edits = {}; d.swaps = {}; d.own = {}; }) }, { id: 'materials.compare', title: 'Bild ohne Änderungen zeigen oder wieder mit', group: 'Material', run: () => m.setCompare(!m.compare) },
    { id: 'materials.palette', title: 'Farbsatz übernehmen', group: 'Material', args: [{ name: 'farbsatz', type: 'string', options: PALETTES.map((p) => p.id), strict: true }], run: (id: string) => { const p = PALETTES.find((x) => x.id === id)!; m.section.edit(`Farbsatz „${p.label}“`, (d) => { d.style['*'] = { ...d.style['*'], ...structuredClone(p.values) }; }); } },
  ] };
} } satisfies EditorModule;
