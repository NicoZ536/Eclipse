/** Lebensleisten über Gegnern: Ziel, Elite und wer eben getroffen wurde. Namen tragen nur Ziel und Elite. Dazu immer, was die Helden beschützen sollen. */
import type { Actor, SimEvent } from '../../contracts/sim';
import { EliteMods } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, setFlag, setPlace, setStyle, setText } from '../core/dom';
import { StatusRow, fill } from './chips';
import { headHeight, lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import { DamageTrail, unseen } from './logic';
import type { Point } from './project';
import type { Spot } from './space';

/** Sekunden, die eine Leiste nach dem letzten Treffer stehen bleibt */
const FRESH = 4;
/** Schützling eines Auftrags (data/quests/ward.ts): Leiste und Name stehen immer, in der Farbe der Verbündeten; ab hier abwärts warnt sie */
const LOW = 0.35, isWard = (a: Actor) => a.defId.startsWith('ward_');
interface Plate { el: HTMLElement; bar: HTMLElement; life: HTMLElement; trailEl: HTMLElement; shield: HTMLElement; name: HTMLElement; mods: HTMLElement; /** Marken, nur an Ziel und Elite */ st: StatusRow | null; trail: DamageTrail; id: number; used: boolean; /** Bildschirmort dieses Bildes */ x: number; y: number; /** Zahl der Marken */ n: number; /** gemessene Größe; w = 0: vor dem nächsten Setzen messen */ w: number; h: number; aimed: boolean }
export class Plates implements HudPart {
  readonly el = h('div.plates'); private free: Plate[] = []; private live = new Map<number, Plate>(); private count = 0; private tick = 0; private max: number; private hit = new Map<number, number>(); private o: Spot = { x: 0, y: 0 }; private q: Point = { x: 0, y: 0, visible: false }; /** gemessene Größe je Anblick: Nur der erste seiner Art zwingt den Browser umzubrechen */ private sizes = new Map<string, readonly [number, number]>();
  /** Tafeln dieses Bildes in Zeichenreihenfolge */ private shown: Plate[] = []; private who: Actor[] = [];
  constructor(private ui: Ui) { this.max = ui.phone ? 10 : 20; }
  event(e: SimEvent, f: HudFrame) { if (e.type === 'hit') this.hit.set(e.dstId, f.now); else if (e.type === 'death') this.hit.delete(e.actorId); }
  /** Schriftgröße, Eingabegerät oder Fenster geändert */ refresh() { this.sizes.clear(); for (const p of this.live.values()) p.w = 0; }
  private make(): Plate {
    const life = h('i.fill'), trailEl = h('i.trail'), shield = h('i.over'), name = h('b.pl-name'), mods = h('span.pl-mods'), bar = h('div.pl-bar', trailEl, life, shield);
    const el = h('div.plate', name, mods, bar); this.el.append(el); this.count++; return { el, bar, life, trailEl, shield, name, mods, st: null, trail: new DamageTrail(), id: 0, used: false, x: 0, y: 0, n: 0, w: 0, h: 0, aimed: false };
  }
  /** Markenreihen wandern zwischen den Tafeln: Es gibt nur so viele, wie zugleich welche zeigen. */
  private rows: StatusRow[] = [];
  private tag(p: Plate, on: boolean) {
    if (on === !!p.st) return; p.w = 0; p.n = -1; if (p.st) { p.st.el.remove(); this.rows.push(p.st); p.st = null; return; }
    p.st = this.rows.pop() ?? new StatusRow(this.ui, { max: this.ui.phone ? 3 : 4, cls: 'mini' }); p.el.prepend(p.st.el);
  }
  private take(a: Actor): Plate | null {
    const p = this.live.get(a.id) ?? this.free.pop() ?? (this.count < this.max ? this.make() : null); if (!p) return null;
    if (p.id !== a.id) {
      p.id = a.id; p.w = 0; p.trail = new DamageTrail(); p.trail.step(a.hp / a.stats.maxHp, 0); this.live.set(a.id, p); setText(p.name, a.name); setFlag(p.el, 'elite', a.elite.length > 0); setFlag(p.el, 'ward', isWard(a));
      p.mods.replaceChildren(...a.elite.map((m) => EliteMods.find(m)).filter((m) => !!m).map((m) => h('span', { style: `--m:${m.color}` }, m.name))); p.n = -1;
    }
    return p;
  }
  /** Name, Zusätze und Marken zeigen nur Ziel und Elite; alle übrigen Leisten sind gleich groß. */
  private measure(p: Plate, a: Actor) {
    const elite = a.elite.length > 0, key = elite || p.aimed || isWard(a) ? `${p.aimed}|${p.n}|${a.name}|${a.elite.join()}` : ''; let s = this.sizes.get(key);
    if (!s) { s = [p.el.offsetWidth, p.el.offsetHeight]; if (document.fonts?.status !== 'loading') this.sizes.set(key, s); } p.w = s[0]; p.h = s[1];
  }
  frame(f: HudFrame) {
    const target = f.me.dead ? 0 : this.ui.input.targetId ?? 0, slow = ++this.tick % 6 === 0, { o, shown, who } = this; let count = 0;
    for (const a of f.s.state.actors) {
      const ward = isWard(a); if ((a.team !== 'foes' && !ward) || a.dead || a.boss || a === f.boss || a.defId === 'twin_image') continue; const elite = a.elite.length > 0, aimed = a.id === target, fresh = f.now - (this.hit.get(a.id) ?? -99) < FRESH; if ((!elite && !aimed && !fresh && !ward) || unseen(a)) continue;
      const x = lerpX(a, f.s), z = lerpZ(a, f.s); if (elite && !aimed && !fresh && Math.hypot(x - f.eye.x, z - f.eye.z) > 14) continue;
      const q = f.cam.at(x, headHeight(a) + (ward && a.defId !== 'ward_guest' ? 0.9 : 0.15), z, this.q); if (!q.visible) continue; const p = this.take(a); if (!p) continue; p.used = true; setStyle(p.el, 'display', ''); setFlag(p.el, 'aimed', aimed); if (aimed !== p.aimed) { p.aimed = aimed; p.w = 0; } this.tag(p, elite || aimed);
      if (p.st && (slow || p.n < 0)) { const n = p.st.update(a.statuses); if (n !== p.n) { p.n = n; p.w = 0; } } p.x = q.x; p.y = q.y; shown[count] = p; who[count++] = a;
    }
    // Erst alle schreiben, dann in einem Zug messen, und nur was seine Größe geändert hat: Abwechselnd lesen und schreiben ließe den Browser je Tafel neu umbrechen.
    for (let i = 0; i < count; i++) { const p = shown[i]!; if (!p.w) this.measure(p, who[i]!); }
    for (let i = 0; i < count; i++) {
      const p = shown[i]!, a = who[i]!, aimed = p.aimed;
      // Unter Tasten und Leisten weicht die Tafel ein Stück; was zu weit wandern müsste, tritt zurück.
      o.x = p.x; o.y = p.y; const free = f.space.fit(o, p.w, p.h, aimed || isWard(a) ? 90 : 34); setFlag(p.el, 'under', !free && !isWard(a)); /* was zu schützen ist, verschwindet nie */ if (!free) { o.x = p.x; o.y = p.y; } else f.space.claim(o.x, o.y, p.w, p.h);
      setPlace(p.el, o.x, o.y, ' translate(-50%,-100%)'); const hp = a.hp / a.stats.maxHp;
      fill(p.life, hp); fill(p.trailEl, p.trail.step(hp, f.dt)); fill(p.shield, a.shield / a.stats.maxHp); if (isWard(a)) setFlag(p.el, 'low', hp < LOW);
    }
    for (const [id, p] of this.live) { if (p.used) { p.used = false; continue; } this.live.delete(id); p.id = 0; this.tag(p, false); setStyle(p.el, 'display', 'none'); this.free.push(p); }
    if (this.hit.size > 60) for (const [id, t] of this.hit) if (f.now - t > FRESH) this.hit.delete(id);
  }
}
