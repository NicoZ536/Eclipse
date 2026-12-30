import type { Field } from '../../core/fields';
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { keyOf, sourceOf } from '../../core/scene';
import type { PhysicsData } from '../../../pack/shape/physics';
import type { BodyRule } from '../../../sim/rules';
import type { PhysicsPart } from './game';

/** Felder für den Körper einer Figur: im Inspektor und im Physikfenster dieselben. `full` zeigt auch, was der Inspektor schon hat. */
export function bodyFields(ctx: Ctx, section: Section<PhysicsData>, ref: string, full = false): Field[] {
  const kit = ctx.game.kit, part = kit?.world ? kit.part<PhysicsPart>('physics') : null; if (sourceOf(ref) !== 'actor' || !part) return []; const id = Number(keyOf(ref)), a = part.body(id); if (!a) return [];
  const G = 'Physik', rule = <K extends keyof BodyRule>(k: K) => part.rule(id)[k], put = <K extends keyof BodyRule>(k: K, v: BodyRule[K] | undefined) => { const r = part.rule(id); if (v === undefined) delete r[k]; else r[k] = v; part.setRule(id, r); };
  const flag = (k: 'ghost' | 'through' | 'frozen', label: string, hint: string, turn = false): Field => ({ kind: 'bool', key: `physics.${k}`, label, group: G, hint, get: () => !!rule(k) !== turn, set: (v) => put(k, v !== turn ? true : undefined) }), factor = (k: 'friction' | 'grip', label: string, hint: string): Field => ({ kind: 'number', key: `physics.${k}`, label, group: G, hint, min: 0.05, max: 10, step: 0.05, unit: '×', get: () => rule(k) ?? 1, set: (v) => put(k, v === 1 ? undefined : v) });
  const heavy = part.massOf(id), kind = kit!.registry.Enemies.find(a.defId) ?? kit!.registry.Companions.find(a.defId) ?? kit!.registry.Summons.find(a.defId);
  return [
    ...(full ? [{ kind: 'number', key: 'physics.radius', label: 'Halbmesser', group: G, hint: 'Trefferkörper und Stoßkörper sind im Spiel derselbe Kreis. Auch im Bild am goldenen Punkt zu ziehen.', min: 0.05, max: 5, step: 0.05, unit: 'm', get: () => a.radius, set: (v: number) => { a.radius = v; } } satisfies Field] : []),
    Number.isFinite(heavy) ? { kind: 'number', key: 'physics.mass', label: 'Masse', group: G, hint: 'Wer schwerer ist, schiebt den anderen weg und rückt bei Stößen weniger. Held 1000, Boss 5000, Verlorener 6, Begleiter 2', min: 0.05, max: 100000, step: 0.5, get: () => part.massOf(id), set: (v) => put('mass', v) } : { kind: 'text', key: 'physics.mass', label: 'Masse', group: G, hint: 'Diese Figur lässt sich nicht schieben. Stelle „Festigkeit“ auf weich, dann bekommt sie eine Masse.', get: () => 'unverrückbar' },
    factor('friction', 'Reibung', 'Wie rasch ein Stoß abklingt. Kleiner = rutscht weiter'), factor('grip', 'Bodenhaftung', 'Wie rasch die Figur anläuft und bremst. Kleiner = wie auf Eis'),
    { kind: 'select', key: 'physics.solid', label: 'Festigkeit', group: G, options: [{ value: '', label: 'wie im Spiel' }, { value: 'soft', label: 'weich: lässt sich schieben' }, { value: 'firm', label: 'fest: unverrückbar' }], get: () => (rule('solid') === undefined ? '' : rule('solid') ? 'firm' : 'soft'), set: (v) => put('solid', v === '' ? undefined : v === 'firm') },
    flag('ghost', 'Stößt an Figuren', 'Aus: Andere Figuren gehen hindurch. Treffer zählen weiter.', true), flag('through', 'Stößt an Wände', 'Aus: Wände, Requisiten und Tore halten sie nicht auf.', true), flag('frozen', 'Eingefroren', 'Steht fest, wo sie ist. Entscheidungen und Angriffe laufen weiter.'),
    { kind: 'vec', key: 'physics.speed', label: 'Geschwindigkeit', group: G, unit: 'm/s', step: 0.5, locked: ['y'], hint: 'Eigene Bewegung. Laufende Figuren stellen sie sofort wieder selbst ein; halte die Physik an, um sie in Ruhe zu setzen.', get: () => ({ x: a.vx, y: 0, z: a.vz }), set: (v) => { a.vx = v.x; a.vz = v.z; } },
    { kind: 'vec', key: 'physics.force', label: 'Stoß', group: G, unit: 'm/s', step: 1, locked: ['y'], hint: 'Rückstoß oder Sog, klingt von selbst ab. Einfacher: Werkzeug „Stoßen“ und im Bild ziehen', get: () => ({ x: a.kx, y: 0, z: a.kz }), set: (v) => { a.kx = v.x; a.kz = v.z; } },
    ...(kind ? [{ kind: 'action', key: 'physics.share', label: `Für alle „${kind.name}“ übernehmen`, group: G, hint: 'Schreibt Halbmesser, Masse, Reibung und Festigkeit ins Projekt: Sie gelten dann für jede Figur dieser Art, auch nach einem Neustart.', run: () => share(ctx, section, id) } satisfies Field] : []),
  ];
}
/** Übernimmt den Körper einer Figur für ihre ganze Art ins Projekt. */
export function share(ctx: Ctx, section: Section<PhysicsData>, id: number): void {
  const kit = ctx.game.need(), part = kit.part<PhysicsPart>('physics'), a = part.body(id); if (!a) throw new Error('Diese Figur ist nicht mehr da.'); const { Enemies, Companions, Summons } = kit.registry, def = Enemies.find(a.defId) ?? Companions.find(a.defId) ?? Summons.find(a.defId); if (!def) throw new Error('Das geht nur bei Gegnern, Begleitern und Beschworenen.'); const { through: _t, frozen: _f, ...keep } = part.rule(id), usual = 'radius' in def ? def.radius : 0.45, stout = a.elite.length ? 1.15 : 1, radius = Math.round((a.radius / stout) * 100) / 100;
  a.radius = (section.data.bodies[a.defId]?.radius ?? usual) * stout; // Die Anwendung rechnet jede stehende Figur um, auch diese
  section.edit(`Körper für alle „${def.name}“`, (d) => { const e = { ...d.bodies[a.defId], ...keep }; if (Math.abs(radius - usual) > 0.005) e.radius = radius; else delete e.radius; if (Object.keys(e).length) d.bodies[a.defId] = e; else delete d.bodies[a.defId]; }); ctx.dialogs.toast(section.data.bodies[a.defId] ? `Gilt jetzt für alle „${def.name}“` : `„${def.name}“ hat wieder den Körper des Spiels`, 'good');
}
