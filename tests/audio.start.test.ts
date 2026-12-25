import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { Bank } from '../src/audio/bank';
import { PRIO } from '../src/audio/desk';
import { MANIFEST } from '../src/audio/manifest';
import { Player } from '../src/audio/player';
import { Preloader, START, firstFight, foeSounds, planFor } from '../src/audio/preload';
import { CAT_SOUNDS } from '../src/audio/cats';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { worstLoad } from './audio.memory';

/** Der erste Kampf: Was er braucht, kommt zuerst, im Kampf einzeln und das Fehlende zuerst (docs/SOUNDDESIGN.md, 9.2). */
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); }, file = (n: string) => MANIFEST.sfx[n]![0]!;
function lab(size: (f: string) => number = () => 100, status = 200) {
  const asked: string[] = [], made: string[] = [], open = { n: 0, most: 0 }; vi.stubGlobal('fetch', async (f: string) => { asked.push(f); return { ok: status < 400, status, arrayBuffer: async () => ({ f, byteLength: size(f) }) }; });
  const bank = new Bank('', { sampleRate: 48000, decodeAudioData: async (raw: any) => { open.most = Math.max(open.most, ++open.n); await Promise.resolve(); open.n--; made.push(raw.f); return { length: 10, numberOfChannels: 1, sampleRate: 1000, duration: 0.5, getChannelData: () => new Float32Array(10) }; } } as never); return { bank, asked, made, open, pre: new Preloader(bank, 4) };
}
const run = async (p: Preloader, frames: number, hold: boolean) => { for (let i = 0; i < frames; i++) { p.pump(1 / 60, hold); await flush(); } };
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const me: any = { id: 1, kind: 'player', team: 'heroes', defId: 'guardian', level: 9, setup: null, look: { weapon: 'sword_shield' }, x: 0, z: 0 };
const scene = (regionId: string): any => ({ g: { map: { rooms: [] }, state: { spec: { regionId }, actors: [me], run: { cleared: [] } } }, me, boss: null });

describe('Erster Kampf', () => {
  it('der Bedarf eines Gebiets umfasst Waffe, Gefahr, Gegnerstimmen, Material und Schritte, aber kein Beiwerk', () => {
    for (const r of EXPEDITION_REGIONS) { const l = firstFight(me, r); for (const n of [...foeSounds(r), 'dg_red', 'hurt_body', 'foot_stone']) expect(l, r).toContain(n); expect(l.filter((n) => /^(ak_|ui_|drop_|chest)/.test(n))).toEqual([]); }
  });
  it('steht das Ziel fest, geht er noch in der Basis allem anderen vor: von jedem Klang zuerst eine Fassung', async () => {
    const { pre, asked } = lab(), p = planFor(scene('hub'), [['ui_tab'], ['forge']], 'ashlands', false); expect(p.first).toEqual(firstFight(me, 'ashlands')); expect(planFor(scene('hub'), [], null, false).first).toEqual([]);
    pre.want('a', () => p.names, () => p.later, () => p.first); expect(pre.missing).toBe(p.first.filter((n) => MANIFEST.sfx[n]?.length).length); for (let i = 0; i < 40 && pre.missing; i++) await run(pre, 1, false); expect(pre.missing).toBe(0); expect(asked).not.toContain(file('forge')); await run(pre, 400, false); expect(pre.pending).toBe(0);
    const once = p.first.filter((n) => MANIFEST.sfx[n]?.length); expect(asked).toContain(file('forge')); for (const n of once) expect(Math.min(...MANIFEST.sfx[n]!.map((f) => asked.indexOf(f)).filter((i) => i >= 0)), n).toBeLessThan(once.length);
  });
  it('in der Zuflucht liegen zuerst die Rufe der Kater bereit: Kuschel grüßt schon nach anderthalb Sekunden', () => { expect(planFor(scene('hub'), [['ui_tab'], ['forge']], null, false).names.slice(0, START.length + CAT_SOUNDS.length)).toEqual([...START, ...CAT_SOUNDS]); });
  it('was nicht zu bekommen ist, hält niemanden auf', async () => { vi.spyOn(console, 'warn').mockImplementation(() => {}); const { pre } = lab(undefined, 404); pre.want('a', () => [], () => [], () => ['bd_light', 'dg_red']); expect(pre.missing).toBe(2); await run(pre, 5, false); expect(pre.missing).toBe(0); });
  it('im Kampf nie zwei zugleich; was eben fehlte, vor dem Übrigen, Kleines vor Großem, Beiwerk erst danach', async () => {
    const { bank, pre, made, open } = lab((f) => (f.includes('bd_heavy') ? 9000 : 100)); bank.held = true; pre.want('a', () => ['bd_heavy', 'bd_light', 'dg_red', 'legendary'], () => [], () => ['bd_heavy', 'bd_light', 'dg_red']); pre.pump(1 / 60, true); pre.ask('slam', true); pre.ask('fw_beast', false); await run(pre, 240, true);
    expect(open.most).toBe(1); const at = (n: string) => made.indexOf(file(n)); expect(at('slam')).toBeGreaterThanOrEqual(0); expect(at('slam')).toBeLessThan(at('bd_heavy')); expect(at('dg_red')).toBeLessThan(at('bd_heavy')); expect(at('bd_heavy')).toBeGreaterThan(0); expect(at('legendary')).toBe(-1); expect(at('fw_beast')).toBe(-1); bank.held = false; await run(pre, 20, false); expect(at('legendary')).toBeGreaterThan(0); expect(at('fw_beast')).toBeGreaterThan(0);
  });
});

describe('Netzaussetzer', () => {
  /** Netz mit Schalter und eigener Uhr */
  const cut = () => { let now = 1000; const net = { down: false }, asked: string[] = []; vi.spyOn(performance, 'now').mockImplementation(() => now); vi.spyOn(console, 'warn').mockImplementation(() => {}); const l = lab(); vi.stubGlobal('fetch', async (f: string) => { asked.push(f); if (net.down) throw new TypeError('offline'); return { ok: !f.includes('slam'), status: f.includes('slam') ? 404 : 200, arrayBuffer: async () => ({ f, byteLength: 100 }) }; }); return { ...l, net, asked, async go(sec: number, hold: boolean) { for (let i = 0; i < sec * 60; i++) { now += 1000 / 60; l.pre.pump(1 / 60, hold); await flush(); } } }; };
  const names = ['bd_heavy', 'dg_red', 'fw_beast', 'slam'];
  it('im Kampf: Was währenddessen fehlte, kommt nach, ohne auf das Kampfende zu warten', async () => {
    const { bank, pre, net, asked, go } = cut(); bank.held = true; net.down = true; pre.want('a', () => names, () => [], () => names); await go(0.2, true); for (const n of names) pre.ask(n, true); await go(2, true); expect(asked.length).toBeGreaterThan(0); expect(asked.length).toBeLessThanOrEqual(names.flatMap((n) => MANIFEST.sfx[n]!).length); // kein Dauerabruf
    net.down = false; await go(6, true); for (const n of names.slice(0, 3)) expect(bank.has(n), n).toBe(true); const tries = asked.filter((f) => f === file('slam')).length; await go(20, true); expect(asked.filter((f) => f === file('slam')).length).toBe(tries); // was es nicht gibt, wird nicht wieder verlangt
  });
  it('fällt das Netz bei der Ankunft mit leerem Vorrat für 7 s aus, ist der erste Kampf 8 s nach seiner Rückkehr vollständig', async () => {
    const { bank, pre, net, go } = cut(), p = planFor(scene('woods'), [], null, false), need = p.first.filter((n) => MANIFEST.sfx[n]?.length && !n.includes('slam')); expect(need.length).toBeGreaterThan(100); net.down = true; pre.want('a', () => p.names, () => p.later, () => p.first); await go(0.2, false); bank.held = true; await go(7, true); expect(need.some((n) => bank.has(n))).toBe(false);
    net.down = false; await go(8, true); expect(need.filter((n) => !bank.has(n))).toEqual([]);
  });
  it('in Ruhe: Gescheitertes bleibt in der Reihe, auch der Vorrat; danach ist sie leer', async () => {
    const { bank, pre, net, go } = cut(); net.down = true; pre.want('a', () => names, () => ['en_lost_death'], () => []); await go(2, false); expect(pre.pending).toBeGreaterThan(0); net.down = false; await go(6, false); for (const n of names.slice(0, 3)) expect(bank.complete(n), n).toBe(true); expect(bank.stocked(file('en_lost_death'))).toBe(true); expect(pre.pending).toBe(0);
  });
  it('beginnt der Kampf mitten im Aussetzer, holt er das Gescheiterte selbst nach', async () => { const { bank, pre, net, go } = cut(); net.down = true; pre.want('a', () => names, () => [], () => names); await go(1, false); bank.held = true; await go(1, true); net.down = false; await go(6, true); for (const n of names.slice(0, 3)) expect(bank.has(n), n).toBe(true); });
});

describe('Ein Klang, der eben noch fehlt', () => {
  const node = (): any => { const p = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} }), n: any = { gain: p(), pan: p(), frequency: p(), Q: p(), playbackRate: p(), connect: (x: any) => x, disconnect() {}, start() {}, stop() {} }; return n; };
  const stand = () => { const x = lab(), ctx: any = { state: 'running', currentTime: 5, sampleRate: 48000, createGain: node, createStereoPanner: node, createBiquadFilter: node, createBufferSource: node, createBuffer: (_c: number, n: number) => ({ duration: 0.2, numberOfChannels: 1, length: n, getChannelData: () => new Float32Array(n) }) }, p = new Player(ctx, { input: node, hall: node(), wet: () => 0 } as any, x.bank, () => 0); return { ...x, ctx, p }; };
  it('liegt er im Vorrat, kommt er ein Bild später, statt durch Ersatz oder Stille vertreten zu werden', async () => {
    const { bank, p, ctx } = stand(); await bank.stock(file('fw_beast')); const c = { name: 'fw_beast', bus: 'foe', prio: PRIO.own } as const; expect(p.play(c)).toBe(false); await flush(); ctx.currentTime += 1 / 60; p.catchUp(); expect(p.active).toHaveLength(1); expect(p.tally).toEqual({ asked: 1, late: 1, stand: 0, mute: 0 });
  });
  it('kommt er nicht rechtzeitig, bleibt er stumm und zählt als stumm; beim Tod des Bosses entfällt Wartendes', async () => {
    const { p, ctx } = stand(); p.fetch = () => {}; const c = { name: 'fw_beast', bus: 'foe', prio: PRIO.own } as const; p.play(c); ctx.currentTime += 1; p.catchUp(); expect(p.active).toHaveLength(0); expect(p.tally.mute).toBe(1); p.play(c); p.silence(0.1); ctx.currentTime += 0.1; p.catchUp(); expect(p.tally).toEqual({ asked: 2, late: 0, stand: 0, mute: 1 });
  });
});

describe('Reserve', () => {
  it('auch im teuersten Fall bleiben mit Hall, Stimme und Musik 4 MB bis 60 MB frei', { timeout: 60_000 }, () => { for (const speaker of [false, true]) expect((worstLoad(speaker).all + 16) * 1.048576).toBeLessThan(56); });
});
