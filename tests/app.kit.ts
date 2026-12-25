import { afterEach, beforeEach, expect, vi } from 'vitest';
import '../src/sim/content';
import type { App as AppType } from '../src/app/App';
import { newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { seal } from '../src/meta/saving/envelope';
import { emptyInput } from '../src/sim/World';
import { lineServer, type LineServer } from './line.rig';
import { settle, Wire } from './wire';

// Vollständige Apps ohne Bild und Ton: allein mit `make`, mit Konto und Leitung zu tests/line.rig.ts mit `guest`.

export const events: Record<string, (e?: unknown) => void> = {}, page = { hidden: false }, store = new Map<string, string>();
beforeEach(() => {
  page.hidden = false; store.clear(); const on = (t: string, f: (e?: unknown) => void) => { const old = events[t]; events[t] = (e) => { old?.(e); f(e); }; }; for (const k in events) delete events[k];
  vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: '', origin: 'https://spiel.example', pathname: '/Eclipse/' }); vi.stubGlobal('history', { replaceState: vi.fn() }); vi.stubGlobal('addEventListener', on); vi.stubGlobal('document', { addEventListener: on, querySelectorAll: () => [], get hidden() { return page.hidden; } });
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
});
const apps: any[] = []; afterEach(() => { for (const a of apps.splice(0)) a.line.stop(); vi.unstubAllGlobals(); });

const { App } = await import('../src/app/App'), { noAccount } = await import('../src/app/account');
/** Das Konto, wie die App es sieht, über einer nachgebildeten Leitung */
const accountOver = (c: any, app: () => any) => { const base = noAccount(); Object.defineProperties(base, { id: { get: () => c.id }, state: { get: () => ({ ...c.state }) } }); return Object.assign(base, { ready: async () => { const r = await c.push(app().profile); return 'error' in r ? { ok: false, code: 'offline', message: r.error } : { ok: true, rev: r.rev }; }, unseenRuns: () => c.unseen(), seenRuns: (l: string[]) => c.seen(l), check: () => c.check(), handOver: (h: any) => c.handOver(h), knows: (t: string, run: string) => c.knows(t, run),
  adoptBooked: async () => { if (c.changed(app().profile)) return { ok: false, code: 'save_conflict', message: '' }; try { const p = await c.pull(); p.settings = structuredClone(app().profile.settings); app().useProfile(p, true); return { ok: true }; } catch { return { ok: false, code: 'offline', message: '' }; } },
  catchUp: async function (this: any) { return this.adoptBooked(); } }); };
export function make(cls: string | null = 'guardian', profile = newProfile(), cloud?: any, env?: any): any {
  const n = () => {}, st = createSaveStore([]), saves: any[] = [], lost: ((v: boolean) => void)[] = []; st.save = async (p) => void saves.push(structuredClone(p));
  const levels: any[] = [], a: any = new App(profile, st, { setLevel: (m: any) => void levels.push(m), setBackdrop: n, frame: n, handle: n, resize: n, applySettings: (s: any) => s.quality, onLost: (f: any) => lost.push(f) } as any, { sample: () => emptyInput(), applySettings: n } as any, { handle: n, update: n, applySettings: n } as any, (cloud ? accountOver(cloud, () => a) : noAccount()) as any, env ?? { connect: () => new Wire(), now: () => 0, every: () => () => {}, store: null, page: '' });
  a.lose = (v: boolean) => lost.forEach((f) => f(v)); a.saves = saves; a.levels = levels; a.toasts = []; a.on('toast', (t: any) => a.toasts.push(t.text)); if (cls) a.createCharacter('N' + cls, cls); a.go('title'); apps.push(a); return a as AppType;
}
/** App mit Konto auf dem nachgebildeten Server; angemeldet, die Leitung steht nach dem nächsten Zug */
export function guest(s: LineServer, cls: string | null, o: { account?: any; profile?: any; name?: string; login?: boolean; /** Das Gerät weiß noch, wer angemeldet war */ known?: boolean } = {}): any {
  const acc = o.account ?? s.backend.register(o.name ?? cls ?? 'neu'), ticks = new Set<() => void>(); let base = acc.rev; const text = (p: any) => JSON.stringify([p.characters.map((c: any) => ({ ...c, playTime: 0, playedAt: 0 })), p.resources, p.hub, p.story]); let last = '';
  const cloud = { id: acc.id, state: { status: o.account && o.known !== false ? 'checking' : 'guest', name: o.account && o.known !== false ? acc.name : '', sync: 'saved', choice: null } as any, online: true, pushes: 0, push: async (p: any) => { if (!cloud.online) return { error: 'offline' }; if (last === text(p)) return { rev: acc.rev }; const rev = s.backend.put(acc.id, base, seal({ ...p, openRun: undefined }, 1, 't', 1)); if (!rev) return { error: 'Widerspruch' }; cloud.pushes++; last = text(p); return { rev: (base = rev) }; }, pull: async () => { if (!cloud.online) throw new Error('offline'); const p = s.backend.profile(acc.id)!; base = acc.rev; last = text(p); return p; }, unseen: async () => (cloud.online ? s.backend.unseen(acc.id) : []), seen: async (l: string[]) => s.backend.seen(acc.id, l), changed: (p: any) => !!last && text(p) !== last, check: async () => 'ok' as const,
    handOver: async (h: any) => (cloud.online ? s.adopt(acc, JSON.parse(JSON.stringify(h))) : { ok: false, code: 'offline', message: '' }), knows: async (t: string) => (cloud.online ? s.known(t) : null) };
  const env = { down: false, page: 'https://spiel.example/Eclipse/', store: { getItem: (k: string) => store.get(acc.id + k) ?? null, setItem: (k: string, v: string) => void store.set(acc.id + k, v), removeItem: (k: string) => void store.delete(acc.id + k) }, now: s.now, every: (_ms: number, f: () => void) => { ticks.add(f); return () => void ticks.delete(f); }, connect: () => { const [far, near] = Wire.pair(); if (env.down) { near.open = far.open = false; queueMicrotask(() => near.onClose?.('weg')); return near; } a.wire = near; s.accept(far, acc); return near; } };
  const a = make(o.profile ? null : cls, o.profile ?? newProfile(), cloud, env); Object.assign(a, { acc, cloud, env, ticks, asleep: false, p: s.person(acc), sorries: [], login: () => { cloud.state = { ...cloud.state, status: 'active', name: acc.name }; a.emit('account', a.account.state); }, logout: () => { cloud.state = { ...cloud.state, status: 'guest', name: '' }; a.emit('account', a.account.state); } }); a.social.on('sorry', (e: any) => a.sorries.push(e.code)); if (o.login !== false) a.login(); return a;
}
export const play = async (s: LineServer, l: any[], sec: number, each?: () => void) => { let n = 0; await s.run(sec, () => { for (const a of l) if (!a.asleep) { a.frame(1 / 60); if (n % 15 === 0) for (const f of [...a.ticks]) f(); } each?.(); n++; }); };
export interface Group { s: LineServer; l: any[]; sim(sec: number, each?: () => void): Promise<void> }
/** Spieler mit Konto in ihrer eigenen Zuflucht, noch ohne Gruppe */
export async function camp(...cls: string[]): Promise<Group> {
  const s = lineServer(), l = cls.map((c, i) => guest(s, c, { name: `${c}${i}` })), g: Group = { s, l, sim: (sec, each) => play(s, g.l, sec, each) }; await g.sim(0.3); for (const a of l) a.enterHub(); await g.sim(1); expect(l.map((a) => [a.screen, a.social.status, a.social.instance])).toEqual(l.map(() => ['game', 'online', 1])); return g;
}
/** `a` lädt `b` ein, und `b` nimmt an */
export async function invite(g: Group, a: any, b: any) { a.social.invite(b.acc.id); await g.sim(0.3); expect(b.social.invites).toHaveLength(1); b.social.answerInvite(b.social.invites[0].id, true); await g.sim(0.3); }
/** … dieselben schon in einer Gruppe */
export async function group(...cls: string[]): Promise<Group> { const g = await camp(...cls), [a, ...rest] = g.l; for (const b of rest) await invite(g, a, b); if (rest.length) expect(g.l.map((x) => x.social.party?.members.length)).toEqual(g.l.map(() => cls.length)); return g; }
/** Gemeinsamer Aufbruch: Alle sagen ja. Mission ohne Gegner; jeder hat 500 XP und 300 Gold im Lauf. */
export async function depart(g: Group, region = 'woods') {
  const [a, ...rest] = g.l; expect(a.startExpedition(region, 'wanderer')).toEqual({ ok: true }); await g.sim(0.5); for (const b of rest) b.social.answerEmbark(true); for (let i = 0; i < 20 && !g.s.missions.length; i++) await g.sim(0.1);
  const w = g.s.world(); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); await g.sim(0.7); expect(g.l.map((x) => [x.screen, x.session?.state.run.phase])).toEqual(g.l.map(() => ['game', 'active'])); for (const p of w.players) { w.lootOf(p.id).xp = 500; w.lootOf(p.id).resources.gold = 300; } return w;
}
export { settle };
