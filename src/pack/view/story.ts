import type { SimEvent } from '../../contracts/sim';
import type { Applier } from '../section';
import type { TaskLine } from '../scripting/nodes';
import { type StoryData, shape } from '../shape/story';
import hearing, { storyHears } from './scripts';

/** So lange steht ein erfüllter oder gescheiterter Auftrag noch da (s) */ const LINGER = 6, /** mehr Zeilen verdecken das Spiel */ MOST = 4;
const text = (l: TaskLine) => (l.state === 'done' ? `${l.title}: erfüllt` : l.state === 'failed' ? `${l.title}: gescheitert` : `${l.title}: ${l.text}${l.need > 0 ? ` (${Math.min(l.have, l.need)} von ${l.need})` : ''}`);
/** Auftragszeilen oben im Bild, im Aussehen der Zeilen des Spiels. Sie kommen als Ereignis der Simulation, darum sieht sie in der Gruppe jeder. */
const applier: Applier<StoryData> = {
  shape, view: true,
  mount(host) {
    const doc = host.ui.ownerDocument, box = doc.createElement('div'), lines = new Map<string, TaskLine & { gone: number }>(); box.className = 'board-lines'; box.dataset.pack = 'story'; let clock = 0;
    const draw = () => { box.replaceChildren(...[...lines.values()].slice(0, MOST).map((l) => { const p = doc.createElement('span'); p.className = `bo ${l.state === 'failed' ? 'lost' : l.state}`; p.textContent = text(l); return p; })); };
    /** Die Spielanzeige entsteht mit jeder Szene neu; die Zeilen setzen sich unter die des Spiels */
    const seat = () => { if (!lines.size) { if (box.isConnected) box.remove(); return; } const at = host.ui.querySelector('.board-lines:not([data-pack])'); if (at && at.nextSibling !== box) at.after(box); };
    const hear = (e: SimEvent) => {
      if (e.type !== 'script' || e.what !== 'task') return; let l: TaskLine; try { l = JSON.parse(e.name) as TaskLine; } catch { return; }
      const was = lines.get(l.id); if (l.state === 'off') lines.delete(l.id); else { const { gone: _gone, ...old } = was ?? { gone: 0 }; if (was && JSON.stringify(old) === JSON.stringify(l)) return; lines.set(l.id, { ...l, gone: l.state === 'open' ? Infinity : clock + LINGER }); } draw(); seat();
    };
    host.on('sim', hear); host.on('world', () => { lines.clear(); draw(); seat(); });
    host.on('frame', ({ dt }) => { if (!lines.size) return; clock += dt; let old = false; for (const [k, l] of lines) if (l.gone < clock) { lines.delete(k); old = true; } if (old) draw(); seat(); });
    return { set(data) { const on = shape.count(data) > 0; /* Eingespielt ohne eigene Skripte: Dann fehlt das Gehör für Filme und Klänge noch */ if (on && !storyHears.has(host)) hearing.mount(host); storyHears.get(host)?.(on); for (const k of [...lines.keys()]) if (!(k in data.quests)) lines.delete(k); draw(); seat(); } };
  },
};
export default applier;
