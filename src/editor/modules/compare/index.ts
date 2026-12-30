import './compare.css';
import type { EditorModule } from '../../core/module';
import { selectInput } from '../../ui/controls';
import { button, clear, download, drag, h } from '../../ui/dom';
import { count as changesIn } from './list';
import type { ComparePart } from './game';

interface Stand { key: string; title: string; load(): Promise<Record<string, unknown>> }
/** Zwei Stände des Projekts als Bild nebeneinander: vom selben Standpunkt, im selben Augenblick */
export default { id: 'compare', title: 'Vergleich', setup(ctx) {
  const { project, docs, dialogs, game } = ctx, bodyOf = (raw: unknown): Record<string, unknown> => ((raw as { sections?: Record<string, unknown> } | null)?.sections ?? {});
  const stands = async (): Promise<Stand[]> => {
    const when = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' }), out: Stand[] = [{ key: 'now', title: 'Jetziger Stand', load: async () => project.toJSON().sections }, { key: 'game', title: 'Spiel ohne Änderungen', load: async () => ({}) }];
    if (project.savedAt) out.push({ key: 'saved', title: `Zuletzt gespeichert (${when.format(project.savedAt)})`, load: async () => bodyOf((await docs.read(project.id))?.body) }); for (const d of (await docs.list('snapshot').catch(() => [])).slice(0, 60)) out.push({ key: d.id, title: d.name, load: async () => { const s = await docs.read<{ body: { body: unknown } }>(d.id); if (!s) throw new Error('Diesen Stand gibt es nicht mehr.'); return bodyOf(s.body.body); } }); return out;
  };
  /** Vollständiger, geprüfter Inhalt: Fehlendes steht auf „nichts geändert“ */
  const whole = (raw: Record<string, unknown>): Record<string, object> => { const { sections, faults } = project.sift(raw); if (faults.length) ctx.log('warn', `Vergleich: ${faults.join(' ')}`); return Object.fromEntries(project.ids.map((id) => [id, (sections[id] ?? project.emptyOf(id)) as object])); };
  /** Ein Bild aus dem Rahmen des Spiels gehört einem anderen Dokument; hier entsteht eine eigene Kopie. */ const mine = (c: HTMLCanvasElement) => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d')!.drawImage(c, 0, 0); return o; };
  const open = async () => {
    game.needWorld(); const list = await stands(); let a = 'game', b = 'now', way: 'side' | 'slide' = 'side', pics: HTMLCanvasElement[] = [], busy = false, split = 0.5, sum = '';
    await dialogs.show('Zwei Stände vergleichen', (close) => {
      const view = h('div.cp-view'), note = h('p.cp-note', { role: 'status' }), box = h('div.cp'), opts = list.map((s) => ({ value: s.key, label: s.title })), name = (k: string) => list.find((s) => s.key === k)!.title, shoot = button('Bilder machen', () => void go(), { primary: true, icon: 'camera' });
      const draw = () => {
        shoot.disabled = busy; note.textContent = busy ? 'Einen Moment: Beide Stände entstehen nacheinander im Spiel. Danach ist alles wie vorher.' : pics.length ? sum : a === b ? 'Links und rechts steht derselbe Stand. Wähle zwei verschiedene.' : 'Der Blick im Spielbild bleibt derselbe. Stelle ihn vorher so ein, dass du siehst, was du vergleichen willst.';
        if (pics.length < 2) { clear(view, h('p.ed-empty', busy ? 'Bilder entstehen …' : 'Noch keine Bilder.')); return; } const cap = (t: string) => h('figcaption', t);
        if (way === 'side') { clear(view, h('div.cp-side', h('figure', pics[0], cap(name(a))), h('figure', pics[1], cap(name(b))))); return; }
        const top = h('div.cp-top', pics[0]), bar = h('div.cp-bar', { role: 'slider', tabindex: '0', 'aria-label': 'Grenze zwischen beiden Ständen', 'aria-valuemin': '0', 'aria-valuemax': '100', title: 'Ziehen: links der eine, rechts der andere Stand' }), wrap = h('div.cp-slide', pics[1], top, bar, h('span.cp-l', name(a)), h('span.cp-r', name(b))), set = (v: number) => { split = Math.min(1, Math.max(0, v)); top.style.clipPath = `inset(0 ${(1 - split) * 100}% 0 0)`; bar.style.left = `${split * 100}%`; bar.setAttribute('aria-valuenow', String(Math.round(split * 100))); };
        wrap.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); bar.focus(); const r = wrap.getBoundingClientRect(); set((e.clientX - r.left) / r.width); drag(e, (_x, _y, m) => set((m.clientX - r.left) / r.width)); }); bar.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') set(split - 0.02); else if (e.key === 'ArrowRight') set(split + 0.02); else return; e.preventDefault(); }); clear(view, wrap); set(split);
      };
      const go = async () => { if (busy) return; if (a === b) return draw(); busy = true; pics = []; draw(); try { const [x, y] = await Promise.all([a, b].map((k) => list.find((s) => s.key === k)!.load())), l = [whole(x!), whole(y!)] as const, now = whole(project.toJSON().sections); pics = await game.need().part<ComparePart>('compare').shoot(now, l).then((x) => x.map(mine)); const n = changesIn(l[0], l[1], (id) => project.titleOf(id)); sum = n.length ? `Unterschiede: ${n.map((q) => `${q.title} (${q.n})`).join(', ')}` : 'Beide Stände sind gleich.'; } catch (e) { dialogs.toast(e instanceof Error ? e.message : String(e), 'bad'); } busy = false; draw(); };
      const seg = h('div.cp-seg'), modes = () => clear(seg, ...([['side', 'Nebeneinander'], ['slide', 'Schieber']] as const).map(([v, t]) => { const x = button(t, () => { way = v; modes(); draw(); }); x.setAttribute('aria-pressed', String(way === v)); return x; })); modes();
      box.append(h('div.cp-pick', h('label', 'Links', selectInput(opts, () => a, (v) => { a = v; pics = []; draw(); }, 'Linker Stand').el), h('label', 'Rechts', selectInput(opts, () => b, (v) => { b = v; pics = []; draw(); }, 'Rechter Stand').el), shoot, h('span.ed-grow'), seg), view, note, h('div.ed-row.end', button('Bild sichern', () => { if (pics.length < 2) return dialogs.toast('Mache zuerst die Bilder.'); const c = document.createElement('canvas'); c.width = pics[0]!.width * 2 + 8; c.height = pics[0]!.height; const g = c.getContext('2d')!; g.drawImage(pics[0]!, 0, 0); g.drawImage(pics[1]!, pics[0]!.width + 8, 0); c.toBlob((x) => { if (x) download('Vergleich.png', x, 'image/png'); }); }, { icon: 'export' }), button('Als Einträge vergleichen', () => { close(); void ctx.commands.run('project.settings'); }, { title: 'Projekteinstellungen › Stände und Vergleich: jeder Eintrag einzeln, auch zum Übernehmen' }), button('Schließen', close))); draw(); return box;
    }, true);
  };
  ctx.menu('Ansicht', () => [{ label: 'Zwei Stände vergleichen …', icon: 'layout', disabled: !game.kit?.world, run: () => void open().catch((e) => dialogs.toast(e.message, 'bad')) }]);
  return { commands: [{ id: 'editor.compare', title: 'Zwei Stände nebeneinander als Bild vergleichen', group: 'Ansicht', when: () => !!game.kit?.world, run: open }] };
} } satisfies EditorModule;
