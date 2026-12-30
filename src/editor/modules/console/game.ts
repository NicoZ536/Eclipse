import type { Actor } from '../../../contracts/sim';
import type { AnimClip } from '../../../contracts/ids';
import type { Kit } from '../../game/kit';

export interface BrowserLine { level: 'info' | 'warn' | 'error'; text: string; stack?: string }
interface Held { clip: AnimClip | null; paused: boolean; t: number; seq: number; loop: boolean }
export interface ConsolePart {
  /** Meldungen des Browsers seit dem Start, danach jede neue sofort */ listen(fn: (l: BrowserLine) => void): void;
  clips: readonly AnimClip[];
  /** Zeigt an einer Figur eine Bewegung, ohne die Simulation zu berühren */ play(id: number, clip: AnimClip, loop: boolean): void;
  /** Hält Bewegungen an; ohne Kennung bei allen */ pause(id: number | null, on: boolean): void;
  /** Alles wieder wie im Spiel */ release(id: number | null): void;
}
const CLIPS: readonly AnimClip[] = ['idle', 'walk', 'run', 'sprint', 'dodge', 'attack1', 'attack2', 'attack3', 'heavy', 'thrust', 'sweep', 'slam', 'spin', 'leap', 'dash', 'cast', 'castUp', 'castGround', 'channel', 'summon', 'throw', 'bow', 'shout', 'roar', 'guard', 'parry', 'hit', 'stagger', 'stun', 'downed', 'death', 'revive', 'interact', 'spawn', 'victory'];
/** laufen von selbst endlos weiter */ const CYCLES = new Set<AnimClip>(['idle', 'walk', 'run', 'sprint', 'channel', 'guard', 'stun', 'downed', 'death', 'interact']);
/** So lange ist eine einmalige Bewegung zu sehen, s */ const ONCE = 1.4;

export default (kit: Kit): ConsolePart => {
  // ---- Meldungen des Browsers
  const early: BrowserLine[] = []; let ear: ((l: BrowserLine) => void) | null = null;
  const text = (v: unknown): string => { if (typeof v === 'string') return v; const e = v as Error | null; if (e && typeof e === 'object' && typeof e.message === 'string') return e.message || String(e); try { return typeof v === 'object' ? JSON.stringify(v)?.slice(0, 400) ?? String(v) : String(v); } catch { return String(v); } };
  const con = kit.window.console;
  for (const [name, level] of [['log', 'info'], ['info', 'info'], ['warn', 'warn'], ['error', 'error']] as const) {
    const real = con[name].bind(con);
    con[name] = (...a: unknown[]) => {
      real(...a);
      const stack = a.map((x) => (x as Error | null)?.stack).find((s) => typeof s === 'string'), line: BrowserLine = { level, text: a.map(text).join(' ').slice(0, 2000), stack };
      if (ear) ear(line); else if (early.length < 200) early.push(line);
    };
  }
  // Fehlende Dateien meldet der Browser sonst nur in seiner eigenen Konsole.
  addEventListener('error', (e) => { const t = e.target as (Element & { src?: string; href?: string }) | null; const url = t && t !== (window as unknown as Element) ? t.src ?? t.href : undefined; if (url) con.error(`Datei fehlt: ${url}`); }, true);

  // ---- Bewegungen nur im Bild
  const held = new Map<number, Held>(); let still = false; const wrapped = new WeakSet<object>();
  const wrap = () => {
    if (!held.size && !still) return;
    for (const [id, f] of kit.parts.stage.figs) {
      if (wrapped.has(f)) continue; wrapped.add(f);
      const update = f.update.bind(f);
      f.update = ((a: Actor, dt: number, ...rest: unknown[]) => {
        const h = held.get(id), stop = still || h?.paused;
        if (!h?.clip) return (update as (...x: unknown[]) => void)(a, stop ? 0 : dt, ...rest);
        if (!stop) h.t += dt;
        if (!CYCLES.has(h.clip) && h.t > ONCE) { if (h.loop) { h.t = 0; h.seq = (h.seq + 1) & 0xffff; } else { held.delete(id); return (update as (...x: unknown[]) => void)(a, dt, ...rest); } }
        const shown = Object.create(a, { action: { value: null }, anim: { value: { clip: h.clip, t: h.t, dur: 0, seq: h.seq } }, vx: { value: 0 }, vz: { value: 0 } });
        (update as (...x: unknown[]) => void)(shown, stop ? 0 : dt, ...rest);
      }) as typeof f.update;
    }
  };
  kit.on('before', wrap); kit.on('frame', wrap); kit.on('world', () => { held.clear(); still = false; });
  const need = (id: number) => { if (!kit.world?.actor(id)) throw new Error('Diese Figur gibt es nicht (mehr).'); };
  return {
    listen(fn) { ear = fn; for (const l of early.splice(0)) fn(l); },
    clips: CLIPS,
    play(id, clip, loop) { need(id); held.set(id, { clip, paused: false, t: 0, seq: ((held.get(id)?.seq ?? 40_000) + 1) & 0xffff, loop }); still = false; wrap(); },
    pause(id, on) { if (id === null) { still = on; for (const h of held.values()) h.paused = on; } else { need(id); const h = held.get(id); if (h) h.paused = on; else if (on) held.set(id, { clip: null, paused: true, t: 0, seq: 40_000, loop: false }); } wrap(); },
    release(id) { if (id === null) { held.clear(); still = false; } else held.delete(id); },
  };
};
