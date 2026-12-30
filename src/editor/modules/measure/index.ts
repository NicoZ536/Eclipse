import './measure.css';
import type { EditorModule } from '../../core/module';
import { button, clear, h, iconButton } from '../../ui/dom';
import type { MeasurePart } from './game';

const m = (v: number, n = 2) => v.toFixed(n).replace('.', ',');
/** Messen im Bild: Strecken, Winkel, Flächen, Kreise und wie lange der Held dafür läuft */
export default { id: 'measure', title: 'Messen', setup(ctx) {
  const part = () => ctx.game.need().part<MeasurePart>('measure'), card = h('div.ms-card', { hidden: true, role: 'status' }), on = () => !!ctx.game.kit && part().on;
  const draw = () => {
    const p = ctx.game.kit ? part() : null, r = p?.result() ?? null; card.hidden = !p?.on; if (!p?.on) return; const row = (a: string, b: string) => [h('dt', a), h('dd', b)];
    clear(card, h('div.ed-row', h('b.ed-grow', 'Messen'), iconButton('close', 'Messen beenden (Esc)', () => stop())), h('div.ed-seg', ...([[false, 'Strecke'], [true, 'Kreis']] as const).map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(p.circle === v), onclick: () => { p.circle = v; } }, t))),
      r ? h('dl', ...(p.circle ? [...row('Halbmesser', `${m(r.legs[0]!)} m`), ...row('Durchmesser', `${m(r.legs[0]! * 2)} m`), ...row('Fläche', `${m(r.area!, 1)} m²`)] : [...row(r.legs.length > 1 ? 'Weg' : 'Länge', `${m(r.total)} m`), ...(r.legs.length > 1 ? [...row('Luftlinie', `${m(r.direct)} m`), ...(r.angle === null ? [] : row('Letzter Winkel', `${m(r.angle, 0)}°`)), ...(r.area === null ? [] : row('Eingeschlossen', `${m(r.area, 1)} m²`))] : []), ...(r.speed ? row('Held läuft', `${m(r.walk, 1)} s`) : [])])) : h('p', p.circle ? 'Erst die Mitte anklicken, dann den Rand.' : p.points.length ? 'Klicke die nächste Stelle an.' : 'Klicke im Bild die erste Stelle an. Mit Strg rastet sie auf ganze Meter ein.'),
      p.points.length ? h('div.ed-row', button('Letzten Punkt weg', () => p.undo(), { title: 'Auch mit der Rücktaste' }), button('Neu', () => p.clear())) : null);
  };
  const place = () => { const v = document.querySelector('.ed-stage')?.getBoundingClientRect(); if (v) { card.style.left = `${v.left + 10}px`; card.style.top = `${v.top + 10}px`; } };
  const start = async () => { ctx.dock.open('viewport'); ctx.game.mode = 'edit'; ctx.game.needWorld(); const p = part(); p.changed = draw; p.on = true; if (!card.isConnected) document.body.append(card); place(); draw(); ctx.refreshTools?.(); }, stop = () => { if (!ctx.game.kit) return; const p = part(); p.clear(); p.on = false; draw(); ctx.refreshTools?.(); };
  ctx.game.bus.on('gone', () => { card.hidden = true; }); ctx.game.on('world', (w) => { if (!w) stop(); }); ctx.dock.changed.add(place); addEventListener('resize', place);
  ctx.tool({ id: 'measure', title: 'Messen: Abstände im Bild', icon: 'wide', group: 'how', command: 'tool.measure', active: on });
  ctx.menu('Ansicht', () => [{ label: 'Messen', icon: 'wide', key: ctx.keys.of(ctx.commands.get('tool.measure')!), checked: on(), disabled: !ctx.game.kit?.world, run: () => void ctx.commands.run('tool.measure') }]);
  return { commands: [
    { id: 'tool.measure', title: 'Messen: Abstand, Fläche und Laufzeit im Bild', group: 'Werkzeug', key: 'Shift+L', when: () => !!ctx.game.kit?.world, run: () => (on() ? stop() : start()) },
    { id: 'measure.back', title: 'Letzten Messpunkt entfernen', group: 'Werkzeug', key: 'Backspace', local: true, when: () => on() && part().points.length > 0, run: () => part().undo() },
    { id: 'measure.stop', title: 'Messen beenden', group: 'Werkzeug', key: 'Escape', local: true, when: on, run: stop },
  ] };
} } satisfies EditorModule;
