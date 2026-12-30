import type { Ctx } from '../../core/module';
import { ICONS } from '../../ui/icons';
import { MADE, stationsOf } from '../../../pack/shape/scene';
import type { Mark } from './game/marks';
import { iconFor, options } from './options';
import type { Store } from './store';

const TINT: Record<string, string> = { light: '#ffcf6a', camera: '#8fd0ff', trigger: '#7fe08a', collider: '#ff8f7a', spawn: '#ff7a6a', sound: '#c9a0ff', particles: '#ffb060', waypoint: '#e6dcc4', path: '#e6dcc4', empty: '#c8c2d0', thing: '#ffd58a',  gate: '#ffb060', room: '#9ab0c8', spot: '#7fe0d0' };
/** Symbole für alles ohne eigenes Bild: eigene Objekte immer, Dinge der Karte nach Wunsch (Menü Ansicht) */
export function markList(ctx: Ctx, s: Store): Mark[] {
  const b = s.base; if (!b || !options.symbols) return []; const out: Mark[] = [], sel = ctx.selection, add = (ref: string, icon: string, color: string, x: number, y: number, z: number, lines: Mark['lines'] = []) => { const map = !ref.startsWith('made:'); const q = s.state(ref); if (q.off) return; out.push({ ref, icon: ICONS[icon] ?? ICONS.cube!, x, y, z, color, lines, faint: q.hidden, dead: q.locked, small: map, shy: ref === 'spot:start' && !sel.has(ref) }); };
  if (options.marks.own) for (const [id, m] of Object.entries(s.edits.made)) {
    const ref = `made:${id}`; if (m.kind === 'prop' || m.kind === 'shape' || (m.kind === 'thing' && s.part.used(ref) !== null)) continue; const [x, y, z] = s.placed(m), on = sel.has(ref), lines: Mark['lines'] = [], yaw = m.rot[1];
    if (m.kind === 'room') lines.push(m.p.form === 'box' ? { kind: 'box', at: [x, 0, z], size: [m.size[0], 0.02, m.size[2]], yaw } : { kind: 'circle', at: [x, 0, z], r: m.size[0] / 2, rz: m.size[2] / 2, yaw }); if (m.kind === 'gate') lines.push({ kind: 'box', at: [x, 0, z], size: [Number(m.p.len), 2.4, 0.6], yaw }); if (m.kind === 'trigger') lines.push(m.p.form === 'box' ? { kind: 'box', at: [x, y, z], size: [...m.size], yaw } : { kind: 'circle', at: [x, y, z], r: m.size[0] / 2, rz: m.size[2] / 2, yaw }); if (m.kind === 'collider') lines.push(m.p.form === 'box' ? { kind: 'box', at: [x, 0, z], size: [...m.size], yaw } : { kind: 'circle', at: [x, 0, z], r: m.size[0] / 2 });
    if (m.kind === 'spawn') { lines.push({ kind: 'circle', at: [x, y, z], r: Math.max(0.4, Number(m.p.radius)) }); if (on && m.p.when === 'near') lines.push({ kind: 'circle', at: [x, y, z], r: Number(m.p.near) }); } if (on && (m.kind === 'sound' || (m.kind === 'light' && m.p.type !== 'sun'))) lines.push({ kind: 'circle', at: [x, 0, z], r: Number(m.p.range) }); if (on && m.kind === 'particles') lines.push({ kind: 'box', at: [x, y - m.size[1] / 2, z], size: [...m.size], yaw });
    if (m.kind === 'camera') lines.push({ kind: 'eye', at: [x, y, z], yaw, pitch: m.rot[0], fov: Number(m.p.fov) }); if (m.kind === 'path') { const points = stationsOf(s.edits, ref).map((w) => { const p = s.placed(s.made(w)!); return [p[0], 0.1, p[2]] as [number, number, number]; }); lines.push({ kind: 'way', points, closed: m.p.loop === 'circle' }); }
    add(ref, MADE[m.kind].icon, TINT[m.kind]!, x, Math.max(y, 0.6), z, lines);
  }
  const some = (src: 'light' | 'gate' | 'room', on: boolean) => { for (const q of b[`${src}s`]) { const ref = `${src}:${q.key}`; if (!on && !sel.has(ref)) continue; const r = s.row(ref)!; add(ref, iconFor(src), TINT[src]!, r.x, src === 'light' ? Number(r.y) : 0.8, r.z, src === 'room' ? [{ kind: 'circle', at: [r.x, 0, r.z], r: Number(r.r) }] : src === 'gate' ? [{ kind: 'box', at: [r.x, 0, r.z], size: [Number(r.len), 2.4, 0.6], yaw: (Number(r.rot) * 180) / Math.PI }] : sel.has(ref) ? [{ kind: 'circle', at: [r.x, 0, r.z], r: Number(r.range) }] : []); } };
  some('light', options.marks.lights); some('gate', options.marks.gates); some('room', options.marks.rooms); const a = s.row('spot:start'); if (a && (options.marks.gates || sel.has('spot:start'))) add('spot:start', 'pin', TINT.spot!, a.x, 0.1, a.z); const z = s.row('spot:arena'); if (z && (options.marks.rooms || sel.has('spot:arena'))) add('spot:arena', 'pin', TINT.spot!, z.x, 0.8, z.z, [{ kind: 'circle', at: [z.x, 0, z.z], r: Number(z.r) }]); return out;
}
