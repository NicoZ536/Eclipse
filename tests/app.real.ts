import { newCharacter, newProfile } from '../src/meta/profile';
import { seal } from '../src/meta/saving/envelope';
import { guest } from './app.kit';
import { settle, world } from './social.rig';

/** Echte Apps an der echten Leitung samt Datenbank (server/social, server/rooms); nur die Mission ist dort nachgebaut. */
export async function real(...names: string[]) {
  const w = world(), texts = new TextEncoder(), all: any[] = []; let serial = 0, t = 0;
  const run = async (sec: number, each?: () => void) => { for (let i = 0; i < Math.round(sec * 60); i++) { w.clock.t = Math.round(((t += 1000 / 60))); for (const a of all) if (!a.asleep) { a.frame(1 / 60); if (serial % 15 === 0) for (const f of [...a.ticks]) f(); } each?.(); if (++serial % 6 === 0) { w.hubs.flush(); /* sonst nach echter Uhr */ if (serial % 15 < 6) w.rooms.care(); await settle(); } } await settle(); };
  async function join(name: string, cls: any = 'guardian') {
    const num = await w.helper.create(name, 'hash', 'code'), id = (await w.helper.login(num, 'hash', `t${num}`, 'Test')).id, p = newProfile(), c = newCharacter('W' + name, cls); p.characters.push(c); p.activeCharacter = c.id; let rev = 0, last = '';
    const line = { now: w.now, person: () => ({}), accept: (far: any) => { const near = far.peer, out = near.sendReliable.bind(near); near.sendReliable = (x: string) => queueMicrotask(() => out(x)); /* wie im Netz: nie mitten in die Antwort hinein */ w.rooms.accept(far, { id: String(num), publicId: id, name, session: `s${num}` }); }, adopt: async (_a: any, h: any) => { a.gave = h; return { ok: false, code: 'busy', message: 'noch nicht' }; }, known: () => false, backend: {} };
    const a = guest(line as any, null, { account: { id, name, rev: 0 }, profile: p, known: false, login: false }); a.num = num; a.sent = [];
    a.cloud.push = async (q: any) => { const text = JSON.stringify([q.characters.map((x: any) => ({ ...x, playTime: 0 })), q.resources, q.hub, q.story]); if (text !== last) { rev = (await w.helper.savePut(num, rev, 'client', texts.encode(seal({ ...q, openRun: undefined }, 1, 't', w.date())), 'Test')).rev; last = text; } return { rev }; }; a.cloud.unseen = async () => []; a.cloud.changed = () => false;
    const send = a.line.send.bind(a.line); a.line.send = (m: any) => { const ok = send(m); if (ok) a.sent.push(m); return ok; }; a.login(); all.push(a); await run(0.3); return a;
  }
  const l: any[] = []; for (const n of names) l.push(await join(n)); return { w, run, join, l, all };
}
