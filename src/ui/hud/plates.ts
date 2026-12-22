/** Namensleisten über verletzten, anvisierten und Elite-Gegnern. */
import type { Actor } from '../../contracts/sim';
import { EliteMods } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, setClass, setStyle, setText } from '../core/dom';
import { StatusRow, fill } from './chips';
import { headHeight, lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import { DamageTrail } from './logic';

const MAX = 22;
interface Plate { el: HTMLElement; bar: HTMLElement; life: HTMLElement; trailEl: HTMLElement; shield: HTMLElement; name: HTMLElement; mods: HTMLElement; st: StatusRow; trail: DamageTrail; id: number; used: boolean }
export class Plates implements HudPart {
  readonly el = h('div.plates'); private free: Plate[] = []; private live = new Map<number, Plate>(); private count = 0; private tick = 0;
  constructor(private ui: Ui) {}
  private make(): Plate {
    const life = h('i.fill'), trailEl = h('i.trail'), shield = h('i.over'), name = h('b.pl-name'), mods = h('span.pl-mods'), st = new StatusRow(this.ui, { max: 4, cls: 'mini' }), bar = h('div.pl-bar', trailEl, life, shield);
    const el = h('div.plate', st.el, name, mods, bar); this.el.append(el); this.count++; return { el, bar, life, trailEl, shield, name, mods, st, trail: new DamageTrail(), id: 0, used: false };
  }
  private take(a: Actor): Plate | null {
    const p = this.live.get(a.id) ?? this.free.pop() ?? (this.count < MAX ? this.make() : null); if (!p) return null;
    if (p.id !== a.id) {
      p.id = a.id; p.trail = new DamageTrail(); p.trail.step(a.hp / a.stats.maxHp, 0); this.live.set(a.id, p); setText(p.name, a.name); setClass(p.el, 'elite', a.elite.length > 0);
      p.mods.replaceChildren(...a.elite.map((m) => EliteMods.find(m)).filter((m) => !!m).map((m) => h('span', { style: `color:${m.color}` }, m.name))); setStyle(p.mods, 'display', a.elite.length ? '' : 'none'); p.st.update(a.statuses);
    }
    return p;
  }
  frame(f: HudFrame) {
    const target = this.ui.input.targetId ?? 0, slow = ++this.tick % 6 === 0;
    for (const a of f.s.state.actors) {
      if (a.team !== 'foes' || a.dead || a.boss) continue; const elite = a.elite.length > 0, aimed = a.id === target; if (!elite && !aimed && a.hp >= a.stats.maxHp) continue;
      const x = lerpX(a, f.s), z = lerpZ(a, f.s); if (elite && !aimed && a.hp >= a.stats.maxHp && Math.hypot(x - f.me.x, z - f.me.z) > 17) continue;
      const q = this.ui.render.worldToScreen(x, headHeight(a) + 0.15, z); if (!q.visible) continue; const p = this.take(a); if (!p) continue; p.used = true;
      setStyle(p.el, 'transform', `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0) translate(-50%,-100%)`); setStyle(p.el, 'display', ''); const hp = a.hp / a.stats.maxHp;
      fill(p.life, hp); fill(p.trailEl, p.trail.step(hp, f.dt)); fill(p.shield, a.shield / a.stats.maxHp); setClass(p.el, 'aimed', aimed); if (slow) p.st.update(a.statuses);
    }
    for (const [id, p] of this.live) { if (p.used) { p.used = false; continue; } this.live.delete(id); p.id = 0; setStyle(p.el, 'display', 'none'); this.free.push(p); }
  }
}
