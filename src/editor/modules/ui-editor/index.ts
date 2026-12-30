import type { EditorModule } from '../../core/module';
import '../materials/materials.css';
import './ui-editor.css';
import { isPicture } from '../assets/picture';
import { acceptAssets } from '../assets/transfer';
import { UiModel } from './model';
import { createOverlay } from './overlay';
import { elementMenu, interfacePanel } from './panel';

/** UI-Editor: die echte Spieloberfläche ansehen, verändern und prüfen */
export default { id: 'ui-editor', title: 'Oberfläche', setup(ctx) {
  const m = new UiModel(ctx), overlay = createOverlay(m, () => elementMenu(m), () => ctx.dock.isOpen('interface') && !!document.querySelector('[data-panel="interface"]')?.isConnected), active = () => m.on, chosen = () => m.on && !!m.el;
  const nudge = (x: number, y: number) => { const e = m.el!, l = m.win.getComputedStyle(e).translate, [a = 0, b = 0] = l === 'none' ? [] : l.split(/\s+/).map(parseFloat); m.put({ translate: `${m.toRem(a + x)} ${m.toRem(b + y)}` }, 'verschieben', 'translate'); }, arrow = (key: string, name: string, x: number, y: number) => [{ id: `interface.nudge${name}`, title: `Element 1 Punkt ${key}`, group: 'Oberfläche', key: `Arrow${name}`, local: true, when: chosen, run: () => nudge(x, y) }, { id: `interface.nudge${name}Far`, title: `Element 10 Punkte ${key}`, group: 'Oberfläche', key: `Shift+Arrow${name}`, local: true, when: chosen, run: () => nudge(x * 10, y * 10) }];
  ctx.tool({ id: 'interface.edit', title: 'Oberfläche im Bild bearbeiten', icon: 'ui', group: 'look', command: 'interface.edit', active });
  if (ctx.viewport) acceptAssets(ctx.viewport.stage, { accept: (i) => isPicture(i) && m.on, drop: ([i], e) => { const r = ctx.game.frame.getBoundingClientRect(), k = r.width / (ctx.game.frame.clientWidth || 1); m.take(i!, { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }).catch((x) => ctx.log('error', x.message)); } });
  return { panels: [interfacePanel(m, overlay)], commands: [
    { id: 'interface.edit', title: 'Oberfläche im Bild bearbeiten', group: 'Oberfläche', key: 'Shift+U', run: () => { if (!ctx.dock.isOpen('interface') || !m.on) ctx.dock.open('interface'); m.on = !m.on; } },
    { id: 'interface.show', title: 'Bildschirm des Spiels zeigen', group: 'Oberfläche', args: [{ name: 'bildschirm', type: 'string', options: () => (m.ready ? m.part.screens.map((s) => s.id) : []), strict: true }], run: (id: string) => m.show(id) }, { id: 'interface.close', title: 'Gezeigten Bildschirm schließen', group: 'Oberfläche', run: () => m.part.close() },
    { id: 'interface.device', title: 'Gerät nachstellen', group: 'Oberfläche', args: [{ name: 'geraet', type: 'string', options: ['free', 'desk', 'laptop', 'tablet', 'phone', 'large', 'small'], strict: true }], run: (id: string) => m.setPreset(id) },
    { id: 'interface.select', title: 'Element der Oberfläche wählen', group: 'Oberfläche', args: [{ name: 'merkmal', type: 'string', hint: 'wie in CSS, etwa .minimap' }], run: (sel: string) => { ctx.dock.open('interface'); if (!m.selectBy(sel)) throw new Error(`„${sel}“ trifft gerade nichts.`); } },
    { id: 'interface.escape', title: 'Übergeordnetes Element oder Bearbeiten beenden', group: 'Oberfläche', key: 'Escape', local: true, when: active, run: () => { if (m.el?.parentElement && m.el.parentElement !== m.root) m.select(m.el.parentElement); else if (m.el) m.select(null); else m.on = false; } },
    { id: 'interface.duplicate', title: 'Element verdoppeln', group: 'Oberfläche', key: 'Ctrl+D', local: true, when: chosen, run: () => m.duplicate() }, { id: 'interface.remove', title: 'Element entfernen', group: 'Oberfläche', key: 'Delete', local: true, when: chosen, run: () => m.remove() },
    ...arrow('nach links', 'Left', -1, 0), ...arrow('nach rechts', 'Right', 1, 0), ...arrow('nach oben', 'Up', 0, -1), ...arrow('nach unten', 'Down', 0, 1),
    { id: 'interface.resetAll', title: 'Alle Änderungen an der Oberfläche verwerfen', group: 'Oberfläche', run: () => m.section.edit('Oberfläche zurücksetzen', (d) => { d.vars = {}; d.rules = {}; d.texts = {}; d.parts = {}; }) },
  ] };
} } satisfies EditorModule;
