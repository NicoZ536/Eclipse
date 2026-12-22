/** Fenster und Geräte mit der Verdrahtung aus main.ts: echte App, echte localStorage-Ablage (gemeinsam für alle Fenster eines Geräts), ein Cookie, echter Dienst. */
import '../src/sim/content';
import { vi } from 'vitest';
import { Account } from '../src/app/account';
import { createSaveStore } from '../src/meta/save';
import { localStorageBackend } from '../src/meta/saving/backends';
import { createApi } from '../src/net/api';
import { emptyInput } from '../src/sim/World';
import { type Served, browser } from './server.kit';
const mem = () => { const m = new Map<string, string>(); return { m, get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() }; };
export function stub() { vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: '', origin: 'x', pathname: '/', reload() {} }); vi.stubGlobal('history', { replaceState() {} }); vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { addEventListener() {}, querySelectorAll: () => [], hidden: false }); vi.stubGlobal('sessionStorage', mem()); }
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** `lost`: angenommen, Antwort weg · `late`: angenommen, Antwort bleibt liegen, bis sie freigegeben wird oder die Frist abläuft · `hold`: Anfrage bleibt liegen */
export type Mode = 'ok' | 'offline' | 'lost' | 'late' | 'hold';
export function device(s: Served, o: { quota?: number; every?: number; retry?: number; /** Frist für eine Antwort */ timeout?: number } = {}) {
  const net = browser(s.url), ls = mem() as any; if (o.quota) { const set = ls.setItem; ls.setItem = (k: string, v: string) => { let n = k.length + v.length; for (const [a, b] of ls.m) if (a !== k) n += a.length + b.length; if (n > o.quota!) throw new Error('QuotaExceededError'); set(k, v); }; }
  const d = { net, ls, /** je Anfrage */ rule: (_m: string, _p: string): Mode => 'ok', held: [] as (() => void)[], open };
  const send = (async (u: any, i: any = {}) => { const m = d.rule(i.method ?? 'GET', String(u).slice(s.url.length)); if (m === 'offline') throw new TypeError('offline'); if (m === 'hold') await new Promise<void>((ok) => d.held.push(ok)); const r = await net.fetch(u, i); if (m === 'lost') { await r.arrayBuffer(); throw new TypeError('Antwort verloren'); }
    if (m === 'late') await new Promise<void>((ok, no) => { d.held.push(ok); i.signal?.addEventListener('abort', () => no(new TypeError('Frist abgelaufen'))); }); return r; }) as typeof fetch;
  async function open(moved: string | null = null, connect = true) {
    const { App } = await import('../src/app/App'); const n = () => {}; let app: any, dead = false; // tote Fenster senden nicht mehr
    const account = new Account({ api: createApi(() => s.url, ((u: any, i: any) => new Promise((ok, no) => { if (dead) return; send(u, i).then((r) => { if (!dead) ok(r); }, (e) => { if (!dead) no(e); }); })) as typeof fetch, o.timeout), stores: (w) => createSaveStore([localStorageBackend(ls, w)], { onConflict: () => app?.conflict() }), forget: async (w) => { for (const k of [...ls.m.keys()]) if (k.startsWith(`rogue-duo-eclipse:${w}:`)) ls.m.delete(k); }, local: ls, every: o.every ?? 60, retry: o.retry ?? 80, roomEvery: 5 });
    const profile = await account.start(moved);
    app = new App(profile, account.store, { setLevel: n, setBackdrop: n, frame: n, handle: n, resize: n, applySettings: n, onLost: n } as any, { sample: () => emptyInput(), applySettings: n } as any, { handle: n, update: n, applySettings: n } as any, account);
    const toasts: string[] = []; app.on('toast', (t: any) => toasts.push(t.text));
    account.attach({ get profile() { return app.profile; }, useProfile: (p, q) => app.useProfile(p, q), get idle() { return app.idle; }, flush: () => app.flush(), leave: () => { if (app.session) app.quitToTitle(); }, changed: () => app.emit('account', undefined), toast: (text, tone) => app.emit('toast', { text, tone }) });
    app.go('title');
    const w = {
      app, account, toasts, get p() { return app.profile; }, get gold() { return app.profile.resources.gold as number; }, get names() { return app.profile.characters.map((c: any) => c.name).join(); }, get st() { const { status, sync, choice, name } = account.state; return { status, sync, choice: choice?.kind ?? null, name }; },
      gold_(g: number) { app.profile.resources.gold = g; app.touch(); app.save(); }, hero(name: string) { app.createCharacter(name, 'guardian'); }, die() { dead = true; clearTimeout((account as any).timer); clearTimeout((account as any).packing); },
      settle: async (want = 'saved') => { for (let i = 0; i < 300 && account.state.sync !== want; i++) await sleep(10); return account.state.sync; },
    }; if (connect) await account.connect(); return w;
  }
  return d;
}
export type Win = Awaited<ReturnType<ReturnType<typeof device>['open']>>;
export const srv = async (s: Served, id = 1) => { try { const p = await s.helper.profile(id); return { rev: p.rev, gold: p.profile.resources.gold, names: p.profile.characters.map((c) => c.name).join() }; } catch { return null; } };
export const kept = async (s: Served, id = 1) => { const out = []; for (const v of await s.helper.saveList(id)) out.push({ rev: v.rev, source: v.source, gold: (await s.helper.profile(id, v.rev)).profile.resources.gold, names: v.characters.map((c) => c.name).join() }); return out; };

