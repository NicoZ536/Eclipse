/** Karte „Stimmung“: Tageszeit und Licht, Wetter, heller oder dunkler; für eine Einstellung oder den ganzen Film. */
import { type DriftDoc, type MoodDoc, levelAt } from '../../../../pack/shape/cutscenes';
import * as MOODS from '../../../../render/film/moods';
import { clear, h } from '../../../ui/dom';
import type { Editor } from '../editor';
import type { Card } from './contract';
import { type Scope, dim, heldAt, lay, rangeOf } from './spans';
import './story.css';

type Sky = { sky: { zen: string; mid: string; hor: string; sun: string; dark: number }; keyC: string };
const skyOf = (id: string): Sky | null => { const m = (MOODS as unknown as Record<string, Sky>)[id]; return m?.sky ? m : null; };
/** Vorschläge in Alltagsworten; alle übrigen Stimmungen stehen dahinter */
const TIMES: [id: string, name: string][] = [['DAWN', 'Morgen'], ['WINTER_SUN', 'Heller Tag'], ['DUSK', 'Abend'], ['FIELD', 'Nacht'], ['DARK', 'Stockdunkel']], TINTS: [id: string, name: string][] = [['FORGE', 'Glutrot'], ['GLADE', 'Waldgrün'], ['DEEP', 'Meerblau'], ['WINTER', 'Winterweiß'], ['SANDS_DAWN', 'Wüstengold'], ['THRONE', 'Düstere Glut']];
const skyPaint = (id: string) => { const m = skyOf(id); return m ? `linear-gradient(${m.sky.zen},${m.sky.mid} 55%,${m.sky.hor} 78%,${m.keyC})` : ''; };

export const moodCard: Card = { id: 'mood', title: 'Stimmung', icon: 'light', mount(ed: Editor, host, tools) {
  let scope: Scope = 'cut', all = false, key = ''; const box = h('div.sf-card'); host.append(box);
  const bright = h<HTMLInputElement>('input', { type: 'range', min: '0.4', max: '1.8', step: '0.05', 'aria-label': 'Heller oder dunkler' }), much = h<HTMLInputElement>('input', { type: 'range', min: '0.2', max: '2', step: '0.1', 'aria-label': 'Wie stark' });
  const where = () => rangeOf(ed.now(), ed.cut!.id, scope), what = () => (scope === 'film' ? 'im ganzen Film' : 'in dieser Einstellung');
  const setMood = (id: string | null, name: string) => tools.go(() => { const w = where(); ed.edit(`Stimmung ${what()}: ${name}`, (r) => { r.moods = lay<MoodDoc>(r.moods, w, id ? { ...w, mood: id, fade: 0 } : null); }); });
  const setWeather = (kind: string | null, name: string) => tools.go(() => { const w = where(); ed.edit(`Wetter ${what()}: ${name}`, (r) => { r.drifts = lay<DriftDoc>(r.drifts, w, kind ? { ...w, kind, k: 1, speed: 1 } : null); }); });
  const slide = (el: HTMLInputElement, label: () => string, fn: (r: Parameters<Parameters<Editor['live']>[0]>[0], v: number) => void) => { el.oninput = () => tools.go(() => ed.live((r) => fn(r, Number(el.value)))); el.onchange = () => tools.go(() => { ed.edit(label(), (r) => fn(r, Number(el.value))); setTimeout(draw); }); };
  slide(bright, () => `Helligkeit ${what()}`, (r, v) => dim(r, 'exposure', where(), v)); slide(much, () => `Wetter ${what()}: Stärke`, (r, v) => { const w = where(), d = heldAt(r.drifts, w); if (d) d.k = v; });
  const tile = (id: string | null, name: string, on: boolean) => h('button.sf-tile', { type: 'button', 'aria-pressed': String(on), onclick: () => setMood(id, name) }, h('i', { style: id ? `background:${skyPaint(id)}` : '' }), h('span', name));
  function draw() {
    const r = ed.reel, cut = ed.cut, p = ed.part; if (!r || !cut || !p) { clear(box); key = ''; return; } const w = where(), mood = heldAt(r.moods, w), drift = heldAt(r.drifts, w), level = levelAt(r.light.exposure, (w.at + w.to) / 2, 1); if (document.activeElement !== bright || !bright.matches(':active')) bright.value = String(level); if (drift && !much.matches(':active')) much.value = String(drift.k);
    const now = JSON.stringify([cut.id, scope, all, mood?.mood, drift?.kind, Math.abs(level - 1) > 0.01, p.moods().length]); if (now === key || /* wer gerade zieht, behält seinen Regler */ box.querySelector('input:active')) return; key = now; const listed = new Set([...TIMES, ...TINTS].map(([id]) => id)), rest = p.moods().filter((m) => !listed.has(m.id)), open = all || rest.some((m) => m.id === mood?.mood);
    clear(box, h('div.sf-seg', { role: 'group', 'aria-label': 'Wofür gilt das?' }, ...(['cut', 'film'] as const).map((s) => h('button', { type: 'button', 'aria-pressed': String(scope === s), onclick: () => { scope = s; draw(); } }, s === 'cut' ? 'Diese Einstellung' : 'Ganzer Film'))),
      h('h4', 'Tageszeit'), h('div.sf-tiles', tile(null, 'Wie der Ort', !mood), ...TIMES.map(([id, name]) => tile(id, name, mood?.mood === id))), h('h4', 'Farbstimmung'), h('div.sf-tiles', ...TINTS.map(([id, name]) => tile(id, name, mood?.mood === id)), ...(open ? rest.map((m) => tile(m.id, m.name, mood?.mood === m.id)) : [])), open ? null : h('button.sf-more', { type: 'button', onclick: () => { all = true; draw(); } }, `${rest.length} weitere Stimmungen zeigen`),
      h('h4', 'Helligkeit'), h('label.sf-slide', h('span', 'dunkler'), bright, h('span', 'heller')), Math.abs(level - 1) > 0.01 ? h('button.sf-more', { type: 'button', onclick: () => tools.go(() => { const at = where(); ed.edit(`Helligkeit ${what()} zurücksetzen`, (x) => dim(x, 'exposure', at, 1)); }) }, 'Wieder normal hell') : null,
      h('h4', 'Wetter'), h('div.sf-chips', chip('Wie der Ort', null, !drift), ...p.drifts().map((d) => chip(d.name, d.id, drift?.kind === d.id, d.color))), drift ? h('label.sf-slide', h('span', 'wenig'), much, h('span', 'viel')) : null);
  }
  const chip = (name: string, id: string | null, on: boolean, color?: string) => h('button', { type: 'button', 'aria-pressed': String(on), onclick: () => setWeather(id, name) }, color ? h('i', { style: `background:${color}` }) : null, name);
  draw(); return { draw };
} };
