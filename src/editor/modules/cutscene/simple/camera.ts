/** Karte „Kamera“: vier Fragen, jede Antwort gleich im Bild; dazu die eigene Ansicht auf Knopfdruck. */
import './camera.css';
import { button, clear, h } from '../../../ui/dom';
import { whenFree } from '../../../ui/press';
import type { Editor } from '../editor';
import type { Card, CardTools, Drive, Framing, ShotPlan, Side } from './contract';
import { DRIVES_TEXT, FRAMINGS_TEXT, SIDES_TEXT, freshPlan } from './plan';
import { stagehand } from './stagehand';

/** Wie die Figur bei dieser Nähe im Bild steht: Kopfmitte, Kopfgröße */ const PIC: Record<Framing, [y: number, r: number]> = { wide: [13, 1.5], full: [7, 2.4], half: [9.5, 4], near: [12, 6.2], face: [14, 10.5] };
function picture(f: Framing): SVGSVGElement { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), [y, r] = PIC[f]; s.setAttribute('viewBox', '0 0 38 27'); s.setAttribute('class', 'sc-pic'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<defs><clipPath id="sc-${f}"><rect x="1" y="1" width="36" height="25" rx="2"/></clipPath></defs><g clip-path="url(#sc-${f})"><circle cx="19" cy="${y}" r="${r}" fill="currentColor"/><path d="M${19 - r * 1.7} ${y + r * 4.2}V${y + r * 2.6}Q${19 - r * 1.7} ${y + r * 1.25} 19 ${y + r * 1.25}T${19 + r * 1.7} ${y + r * 2.6}V${y + r * 4.2}ZM${19 - r} ${y + r * 4}h${r * 0.85}v${r * 3}h${-r * 0.85}ZM${19 + r * 0.15} ${y + r * 4}h${r * 0.85}v${r * 3}h${-r * 0.85}Z" fill="currentColor"/></g><rect x="1" y="1" width="36" height="25" rx="2" fill="none" stroke="currentColor" opacity=".55"/>`; return s; }
const NEAR: readonly Framing[] = ['wide', 'full', 'half', 'near', 'face'], FROM: readonly Side[] = ['frontLeft', 'front', 'frontRight', 'left', 'back', 'right'], WAYS: readonly Drive[] = ['still', 'follow', 'in', 'out', 'left', 'right', 'rise', 'sink', 'orbit'];
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function mount(ed: Editor, host: HTMLElement, tools: CardTools) {
  const hand = stagehand(ed), leave = hand.open(), root = h('div.sc'); host.append(root); let drawn = '';
  const pick = (label: string, on: boolean, run: () => void, o: { title?: string; pic?: Framing } = {}) => h<HTMLButtonElement>('button.sc-pick', { type: 'button', 'aria-pressed': String(on), title: o.title, onclick: () => tools.go(run) }, o.pic ? picture(o.pic) : null, label);
  const set = (plan: ShotPlan, more: Partial<ShotPlan>, label: string) => async () => { const next = { ...plan, ...more }; hand.stopPreview(); await hand.shoot(next, label); /* Eine Bewegung erkennt man nur in Bewegung */ if (more.drive && more.drive !== 'still') hand.preview(); };
  /** wer gezeigt werden kann: alle zusammen und jede Figur einzeln */
  const people = () => hand.seen().filter((x) => x.seen && x.kind !== 'lamp');
  const own = () => { const free = !!ed.part?.free; return h('div.sc-own', h('h4', free ? 'Du siehst dich gerade um' : 'Oder selbst einstellen'), h('p', free ? 'Ziehen dreht die Sicht, das Mausrad geht näher und weiter weg. Gefällt dir das Bild, übernimm es.' : 'Zieh im Bild an einer freien Stelle, bis es dir gefällt. Dann übernimm die Ansicht.'),
    (() => { const b = button('Kamera von hier', () => tools.go(() => hand.viewHere('all')), { icon: 'camera', primary: free, title: 'Die Kamera steht im ganzen Bild genau so, wie du gerade schaust' }); b.classList.add('sc-big'); return b; })(),
    h('div.sc-grid.two', button('Nur der Anfang', () => tools.go(() => hand.viewHere('start')), { title: 'Hier beginnt die Kamerafahrt. Ihr Ende bleibt, wie es ist.' }), button('Nur das Ende', () => tools.go(() => hand.viewHere('end')), { title: 'Hier endet die Kamerafahrt. Ihr Anfang bleibt, wie er ist.' })),
    free ? button('Zurück zur Kamera des Films', () => tools.go(() => { ed.part!.free = false; })) : null); };
  const paint = () => {
    const c = ed.cut, r = ed.reel, p = ed.part; if (!c || !r || !p) { drawn = ''; clear(root, h('p', 'Öffne zuerst einen Film.')); return; }
    const plan = hand.plan(), list = people(), got = hand.got.get(c.id), moves = !!p.take(c.id)?.people.some((x) => x.poses.some((q) => Math.hypot(q.p[0] - x.poses[0]!.p[0], q.p[2] - x.poses[0]!.p[2]) > 0.3)) || r.roles.some((x) => x.tracks.some((k) => k.prop === 'pos' && k.keys.length > 1)), key = JSON.stringify([c.id, plan, list.map((x) => [x.who, x.name]), got?.clear, got?.moved, p.free, p.busy, moves]); if (key === drawn) return; drawn = key;
    if (p.busy && !list.length) { clear(root, h('p.sc-busy', p.busy)); return; }
    if (!plan) { clear(root, h('p.sc-note', 'Dieses Bild hat eine eigene Kamerafahrt, Punkt für Punkt gesetzt. Sie bleibt, bis du sie ersetzt.'), button('Durch einfache Kamera ersetzen', () => tools.go(() => hand.shoot(freshPlan(list.length === 1 ? list[0]!.who : ''), 'ersetzen')), { icon: 'camera', disabled: !list.length, title: list.length ? 'Danach wählst du, wen sie zeigt, wie nah und von wo' : 'Dafür muss eine Figur im Bild sein' }), list.length ? null : h('p', 'Für die einfache Kamera muss eine Figur im Bild sein.'), own()); return; }
    const who = list.some((x) => x.who === plan.who) ? plan.who : '', power = h<HTMLInputElement>('input', { type: 'range', min: '0', max: '1', step: '0.05', 'aria-label': 'Wie stark' }); power.value = String(plan.amount);
    power.addEventListener('input', () => tools.go(() => hand.shoot({ ...plan, amount: Number(power.value) }, 'Stärke', 'live'))); power.addEventListener('change', () => tools.go(async () => { await hand.shoot({ ...plan, amount: Number(power.value) }, 'Stärke'); hand.preview(); }));
    clear(root,
      h('section', h('h4', 'Wen zeigt die Kamera?'), h('div.sc-wrap', pick('Alle', !who, set(plan, { who: '' }, 'zeigt alle')), ...list.map((x) => pick(x.name, who === x.who, set(plan, { who: x.who }, `zeigt ${x.name}`))))),
      h('section', h('h4', 'Wie nah?'), h('div.sc-grid.five', ...NEAR.map((f) => pick(FRAMINGS_TEXT[f], plan.framing === f, set(plan, { framing: f }, `Nähe: ${FRAMINGS_TEXT[f]}`), { pic: f })))),
      h('section', h('h4', 'Von wo?'), h('div.sc-grid', ...FROM.map((s) => pick(upper(SIDES_TEXT[s]), plan.side === s, set(plan, { side: s }, SIDES_TEXT[s]), { title: 'Aus Sicht der Figur' })))),
      h('section', h('h4', 'Was macht sie?'), h('div.sc-grid.two', ...WAYS.map((d) => pick(upper(DRIVES_TEXT[d]), plan.drive === d, set(plan, { drive: d }, DRIVES_TEXT[d])))),
        plan.drive === 'follow' && !moves ? h('p', { style: 'margin-top:7px' }, 'Noch steht die Figur. Gib ihr unter „Figuren“ mit „Geht hierhin“ einen Weg.') : null,
        ['still', 'follow'].includes(plan.drive) ? null : h('label.sc-power', 'Wenig', power, 'Viel'), plan.drive === 'still' ? null : h('div', { style: 'margin-top:7px' }, button('Fahrt ansehen', () => tools.go(() => hand.preview()), { icon: 'play' }))),
      got && !got.clear ? h('p.sc-note', 'Hier ist es eng: Ganz frei ist die Sicht von keiner Stelle. Wähle eine andere Seite oder geh näher heran.') : got?.moved ? h('p', 'An der gewünschten Stelle ist etwas im Weg. Die Kamera steht deshalb daneben.') : null, own());
  };
  const draw = () => whenFree(root, paint), off = [ed.bus.on('pick', draw), ed.bus.on('time', draw)], tick = window.setInterval(draw, 300); draw(); return { draw, dispose() { for (const f of off) f(); clearInterval(tick); hand.stopPreview(); leave(); root.remove(); } };
}
export const cameraCard: Card = { id: 'camera', title: 'Kamera', icon: 'camera', mount };
