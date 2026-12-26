import { describe, expect, it } from 'vitest';
import './app.kit';
import { mission } from './app.real';
import { Rng } from '../src/core/rng';

/**
 * Zufälliges Miteinander: Drei echte Apps am echten Dienst laden ein, brechen auf, sagen zu und ab, gehen, kommen dazu, reißen ab und schlafen im Hintergrund.
 * Sobald Ruhe einkehrt, müssen Dienst und Geräte dasselbe wissen: Gruppe, Platz in der Mission, laufender Aufbruch, Frage, Wunsch.
 */
type App = any; // die Apps des Baukastens sind absichtlich offen (tests/app.kit.ts)
const STEPS = 40, /** so viele Schritte bis zur nächsten Ruhe */ REST = 10;

async function play(seed: number): Promise<string[]> {
  const rng = new Rng(seed), { w, run, l } = await mission('Mira', 'Tarn', 'Runa'), found: string[] = [], done: string[] = [];
  const person = (a: App) => w.rooms.society.people.get(String(a.num))!, inHub = (a: App) => a.session?.state.run.phase === 'hub';
  const worlds = () => [...(w.rooms.expeditions as any).worlds(), ...l.map((a) => a.session?.world).filter((x) => x?.state.run.phase === 'active')];
  const calm = () => { for (const x of worlds()) { x.mem.spawned = Object.fromEntries(x.map.rooms.map((r: any) => [r.id, true])); for (const e of x.state.actors.filter((q: any) => q.kind === 'enemy')) x.removeActor(e.id); } };
  const deeds: Record<string, (a: App) => void> = {
    link: (a) => { const b = rng.pick(l); if (a !== b) void a.social.inviteLink().then((u: string | null) => { if (u) b.social.useLink(new URL(u).searchParams.get('mit')!); }); },
    invite: (a) => { const b = rng.pick(l); if (a !== b) a.social.invite(b.acc.id); },
    accept: (a) => { const i = a.social.invites[0]; if (i) a.social.answerInvite(i.id, rng.next() < 0.8); },
    embark: (a) => { if (inHub(a)) a.startExpedition('woods', 'wanderer'); },
    yes: (a) => a.social.answerEmbark(true),
    no: (a) => a.social.answerEmbark(false),
    now: (a) => a.departNow(),
    cancel: (a) => a.cancelDeparture(),
    join: (a) => { if (a.social.party?.run) a.social.joinRun(true); },
    unjoin: (a) => a.social.joinRun(false),
    quit: (a) => { if (!inHub(a)) a.abandonRun(); },
    title: (a) => a.quitToTitle(),
    hub: (a) => { if (a.screen !== 'game') a.returnToHub(); },
    party: (a) => { if (rng.next() < 0.3) a.social.leaveParty(); },
    cut: (a) => a.wire?.close(),
    sleep: (a) => { a.asleep = true; a.wakeAt = 3 + rng.int(0, 15); },
    calm,
    win: () => { for (const x of (w.rooms.expeditions as any).worlds()) if (rng.next() < 0.3) x.endRun(true); },
  };
  const often = ['embark', 'embark', 'yes', 'yes', 'yes', 'accept', 'link', 'hub', 'hub', 'calm', 'join'], names = [...Object.keys(deeds), ...often];
  const wake = (a: App) => { if (a.asleep) { a.asleep = false; a.line.wake(); } };
  const look = () => {
    for (const a of l) {
      const p = person(a), e = p.party?.embark ?? null, say = (what: string, there: unknown, here: unknown) => { if (there !== here) found.push(`Start ${seed}, ${a.acc.name}: ${what} Dienst ${there}, Gerät ${here} nach ${done.slice(-12).join(' ')}`); };
      say('Leitung', 'online', a.social.status); say('Gruppe', p.party?.id, a.social.party?.id); say('Aufbruch', e?.by === p, !!a.departing); say('Frage', e?.asked.get(p) === null, !!a.social.embark); say('Wunsch', !!p.member?.wish, !!a.social.me?.joining);
      if (!a.nextWorld) say('Platz', !!p.mission, a.session?.role === 'client' && a.screen === 'game'); // sonst wartet die neue Welt noch hinter dem Ergebnis der vorigen
      if (!e && !p.party?.going) say('Tafel', false, !!a.social.muster);
    }
  };
  for (const a of l) { a.on('dialog', (d: unknown) => { a.dialog = d; }); a.enterHub(); } await run(1);
  for (let step = 1; step <= STEPS; step++) {
    for (let n = 1 + rng.int(0, 2); n > 0; n--) { const a = rng.pick(l), what = rng.pick(names); if (a.asleep) continue; deeds[what]!(a); done.push(`${a.acc.name}:${what}`); }
    await run(rng.next() * 2 + 0.05);
    for (const a of l) { if (a.asleep && --a.wakeAt < 0) wake(a); const d = a.dialog; a.dialog = null; if (d) a.command({ cmd: 'dialog', dialogId: d.id, option: d.options[0]?.id ?? 'close' }); }
    if (step % REST) continue; l.forEach(wake); for (let i = 0; i < 6; i++) { await run(1); await new Promise((ok) => setTimeout(ok, 90)); /* Abrechnungen warten nach echter Uhr */ } look();
  }
  return [...found, ...w.errors];
}
describe('Zufälliges Miteinander', () => { it.each([4, 6, 7, 10, 13])('Start %i: Dienst und Geräte wissen danach dasselbe', async (seed) => { expect(await play(seed)).toEqual([]); }, 60_000); });
