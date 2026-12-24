import type { MissionList } from '../server/rooms/Expeditions';
import { missions } from '../server/rooms/Expeditions';
import { newCharacter, newProfile } from '../src/meta/profile';
import { open, restoreRaw, seal } from '../src/meta/saving/envelope';
import { guest } from './app.kit';
import { settle, world } from './social.rig';

/** Echte Apps an der echten Leitung samt Datenbank (server/social, server/rooms); die Mission ist dort nachgebaut, bei `mission` ebenfalls echt. */
export const real = (...names: string[]) => start(false, names), mission = (...names: string[]) => start(true, names);
async function start(whole: boolean, names: string[]) {
  const w = whole ? world({}, { missions: (e) => missions.create(e) }) : world(), routes = new Map(missions.routes(w.rooms.society.parties, w.rooms.expeditions as MissionList)), texts = new TextEncoder(), all: any[] = []; let serial = 0, t = 0;
  const run = async (sec: number, each?: () => void) => { for (let i = 0; i < Math.round(sec * 60); i++) { w.clock.t = Math.round(((t += 1000 / 60))); for (const a of all) if (!a.asleep) { a.frame(1 / 60); if (serial % 15 === 0) for (const f of [...a.ticks]) f(); } each?.(); if (whole) w.rooms.step(); if (++serial % 6 === 0) { w.hubs.flush(); /* sonst nach echter Uhr */ if (serial % 15 < 6) w.rooms.care(); await settle(); } } await settle(); };
  async function join(name: string, cls: any = 'guardian', invite = '') {
    const num = await w.helper.create(name, 'hash', 'code'), id = (await w.helper.login(num, 'hash', `t${num}`, 'Test')).id, p = newProfile(), c = newCharacter('W' + name, cls); p.characters.push(c); p.activeCharacter = c.id; let rev = 0, last = '';
    const line = { now: w.now, person: () => ({}), accept: (far: any) => { const near = far.peer, out = near.sendReliable.bind(near); near.sendReliable = (x: string) => queueMicrotask(() => out(x)); /* wie im Netz: nie mitten in die Antwort hinein */ w.rooms.accept(far, { id: String(num), publicId: id, name, session: `s${num}` }); }, adopt: async (_a: any, h: any) => { a.gave = h; return { ok: false, code: 'busy', message: 'noch nicht' }; }, known: () => false, backend: {} };
    const ask = async (route: string, body: unknown, query = '') => (await routes.get(route)!({ login: async () => ({ accountId: num }), body: async () => Buffer.from(JSON.stringify(body)), req: { headers: {} }, query: new URLSearchParams(query), note: () => {} } as any)) as any;
    const a = guest(line as any, null, { account: { id, name, rev: 0 }, profile: p, known: false, login: false }); a.num = num; a.sent = [];
    a.cloud.push = async (q: any) => { const text = JSON.stringify([q.characters.map((x: any) => ({ ...x, playTime: 0, playedAt: 0 })), q.resources, q.hub, q.story]); if (text !== last) { rev = (await w.helper.savePut(num, rev, 'client', texts.encode(seal({ ...q, openRun: undefined }, 1, 't', w.date())), 'Test')).rev; last = text; } return { rev }; }; a.cloud.unseen = async () => []; a.cloud.changed = () => false;
    if (whole) {
      const mark = (q: any) => JSON.stringify([q.characters.map((x: any) => ({ ...x, playTime: 0, playedAt: 0 })), q.resources, q.hub, q.story]); a.stored = async () => { const { rev: at, bytes } = await w.helper.saveRead(num), h = open(new TextDecoder().decode(bytes)); if (h.state !== 'ok') throw new Error(h.state); return { rev: at, profile: restoreRaw(h.raw, h.env.version).profile! }; };
      a.cloud.pull = async () => { const s = await a.stored(); rev = s.rev; last = mark(s.profile); return s.profile; }; a.cloud.unseen = () => w.helper.runUnseen(num); a.cloud.seen = (ids: string[]) => w.helper.runSeen(num, ids); a.cloud.changed = (q: any) => !!last && mark(q) !== last;
      a.cloud.handOver = async (h: any) => { a.gave = h; try { return { ok: true, ...(await ask('POST expedition', h)) }; } catch (e: any) { a.fault = e; return { ok: false, code: e.code ?? 'internal', message: e.message }; } }; a.cloud.knows = async (_t: string, id: string) => (await ask('GET expedition', null, `run=${id}`)).known;
    }
    const send = a.line.send.bind(a.line); a.line.send = (m: any) => { const ok = send(m); if (ok) a.sent.push(m); return ok; }; if (invite) a.invite = invite; a.login(); all.push(a); await run(0.3); return a;
  }
  const l: any[] = []; for (const n of names) l.push(await join(n)); return { w, run, join, l, all };
}
