import { createHash, randomInt, randomUUID } from 'node:crypto';
import type { DifficultyId, RegionId } from '../../src/contracts/ids';
import type { MapSpec } from '../../src/contracts/sim';
import type { Handover } from '../../src/contracts/social';
import { doorFor } from '../../src/meta/doors';
import { EARLY } from '../../src/meta/early';
import { BAG_FULL } from '../../src/meta/inventory';
import { repairItem } from '../../src/meta/saving/repair';
import { asksDay, dayOf, daySeed } from '../../src/data/chain';
import { adoptNav } from '../../src/sim/ai/nav';
import { takeHandover } from '../../src/sim/world/handover';
import { adoptTerrain } from '../../src/sim/world/rescue';
import { giveCarry, mayPass } from '../../src/sim/world/tunnel';
import { Fault } from '../fault';
import { expeditionRoutes } from '../api/expedition';
import type { Expedition, ExpeditionEnv, Expeditions, Missions, Traveler } from '../social/ports';
import { atDawn, taskOf, tasks, type PreparedMap } from './backend';
import { Mission, type Onward } from './Expedition';
import { RoomWorld } from './RoomWorld';

const SORRY = { draining: 'Der Server startet gleich neu. Neue Missionen sind erst danach möglich.', full: 'Der Server ist gerade voll. Versucht es in ein paar Minuten noch einmal.', world: 'Die Mission lässt sich gerade nicht starten. Versucht es noch einmal.', moved: 'Deine Mission konnte nicht umziehen. Du spielst einfach weiter.' };
/** Laufkennung einer übernommenen Mission: folgt aus ihrer Kennung im Stand des Besitzers. Damit lässt sie sich nur einmal übergeben und nach einem Absturz wiederfinden. */
export const adoptedId = (accountId: string, openRun: string) => `s-${createHash('sha256').update(`${accountId}\n${openRun}`).digest('hex').slice(0, 32)}`;

/** Alle laufenden Missionen des Dienstes. */
export class MissionList implements Expeditions {
  readonly list = new Set<Mission>(); /** entstehen gerade */ private building = 0; /** Konten, für die gerade eine entsteht */ private busy = new Set<string>(); /** zufälliger Anfang: Nach einem Neustart darf keine neue Welt einer alten gleichen */ private session = randomInt(1, 2 ** 30); private every = 0; private offset = 0;
  constructor(private env: ExpeditionEnv) {}
  get count() { return this.list.size + this.building; } get max() { return this.env.max; }
  of(accountId: string): Mission | null { for (const m of this.list) if (m.seatOf(accountId)) return m; return null; }

  private async build<T>(who: Traveler[], work: () => Promise<T>): Promise<T | string> {
    if (this.env.draining) return SORRY.draining; if (this.count >= this.max) return SORRY.full; const ids = who.map((t) => t.account.id), taken = who.find((t) => this.busy.has(t.account.id) || this.of(t.account.id)); if (taken) return `${taken.account.name} ist noch auf einer Mission.`;
    this.building++; for (const id of ids) this.busy.add(id); try { return await work(); } finally { this.building--; for (const id of ids) this.busy.delete(id); }
  }
  private async world(spec: MapSpec, made: PreparedMap | null = null): Promise<RoomWorld> { const { map, nav, land } = made ?? (await this.env.backend.map(spec)); if (nav) adoptNav(map, nav); if (land) adoptTerrain(map, land); return new RoomWorld((this.session = (this.session + 1) % 2 ** 31), spec, map, this.offset++); }
  /** Ab hier gehört der Lauf dem Server: Ein Fehler beim Aufstellen beendet die Mission mit Abrechnung, statt sie dem Browser ein zweites Mal zu überlassen. */
  private keep(m: Mission, more: Parameters<Mission['enter']>[0] = []) { if (this.every) m.world.every = this.every; this.list.add(m); try { m.begin(); if (more.length) m.enter(more); } catch (e) { m.crash('Aufstellen', e); } return m; }
  private mission(id: string, spec: MapSpec, world: RoomWorld) { return new Mission({ id, region: spec.regionId, difficulty: spec.difficulty, seed: spec.seed, world, elsewhere: (who) => this.busy.has(who) || [...this.list].some((o) => o.id !== id && !!o.seatOf(who)), onward: (o) => void this.travel(o) }, this.env, (m) => this.list.delete(m)); }

  /** Aufträge, die für ihn anstehen; höhere Grade sind freie Expeditionen */ private quests = ({ hero }: Pick<Traveler, 'hero'>, region: RegionId, difficulty: DifficultyId) => tasks(hero, region, difficulty);
  open(leader: Traveler, others: Traveler[], region: RegionId, difficulty: DifficultyId, quest?: string): Promise<Expedition | string> {
    const who = [leader, ...others], { base } = leader.hero; if (!base.regions.includes(region) || !base.difficulties.includes(difficulty)) return Promise.resolve('Dieses Gebiet ist für dich noch versiegelt.');
    const full = who.find((t) => t.hero.gear.all.length - t.hero.gear.worn.length >= BAG_FULL); if (full) return Promise.resolve(`${full.account.name} muss erst Platz im Gepäck schaffen.`);
    return this.build(who, async () => {
      const day = asksDay(region, quest) ? dayOf(Date.now()) : null; if (day) difficulty = 'wanderer'; const open = this.quests(leader, region, difficulty), task = taskOf(open, quest); // es zählt das Kapitel dessen, der aufbricht
      const id = randomUUID(), seed = day ? daySeed(day) : randomInt(2 ** 31 - 1), spec: MapSpec = { regionId: region, seed, difficulty, buildings: { ...base.buildings }, ...(task ? { quest: task } : atDawn(leader.hero, region, quest) ? { early: true as const } : {}), ...(day ? { climb: { day } } : {}), ...doorFor([leader, ...others].map((t) => t.hero.setup.story ?? []), region, seed, !!task) }; let opened = false;
      try {
        const w = await this.world(spec); if (this.env.draining) return SORRY.draining; // kündigt sich inzwischen die Erneuerung an, unterbleibt der Aufbruch
        await this.env.backend.openRun({ runId: id, region, difficulty, seed: spec.seed, startedAt: Date.now(), players: who.map((t) => ({ accountId: t.account.id, characterId: t.hero.characterId })) }); opened = true;
        const m = this.mission(id, spec, w); for (const t of who) m.place(t, id, w.add(t.hero.setup, { tint: t.tint })); return this.keep(m);
      } catch (e) { this.env.log('Aufbruch gescheitert', e); if (opened) for (const t of who) this.env.backend.cancelRun(id, t.account.id).catch(() => {}); return SORRY.world; }
    });
  }
  /** Durch den Gang: Der erste Lauf ist verbucht, dieselben Leute stehen gleich im zweiten Gebiet. Geht das nicht, zeigt jeder Browser die Auswertung. */
  private async travel({ region, from, difficulty, ahead, who }: Onward) {
    const full = who.find(({ who: { hero } }) => hero.gear.all.length - hero.gear.worn.length >= BAG_FULL)?.who, list = who.map((x) => x.who);
    const r = full ? `${full.account.name} hat kein Gepäck mehr frei. Ihr kehrt erst einmal heim.` : await this.build(list, async () => {
      const id = randomUUID(), spec: MapSpec = { regionId: region, seed: ahead?.seed ?? randomInt(2 ** 31 - 1), difficulty, buildings: { ...list[0]!.hero.base.buildings }, tunnel: { from } }; let opened = false;
      try {
        const w = await this.world(spec, await ahead?.map); if (this.env.draining) return SORRY.draining;
        await this.env.backend.openRun({ runId: id, region, difficulty, seed: spec.seed, startedAt: Date.now(), players: list.map((t) => ({ accountId: t.account.id, characterId: t.hero.characterId })) }); opened = true;
        const m = this.mission(id, spec, w); for (const { who: t, bag } of who) { const link = w.add(t.hero.setup, { tint: t.tint }); m.place(t, id, link); giveCarry(w.world, link.player, bag); } return this.keep(m);
      } catch (e) { this.env.log('Weiterreise gescheitert', e); if (opened) for (const t of list) this.env.backend.cancelRun(id, t.account.id).catch(() => {}); return SORRY.world; }
    });
    if (typeof r === 'string') for (const t of list) { t.line?.send({ t: 'notice', text: r, tone: 'info' }); t.line?.send({ t: 'stay' }); }
  }
  /** Prüft und übernimmt in dieser Reihenfolge: Stand des Besitzers, Karte, Fortschritt, zuletzt die Buchung. Alles davor lässt sich spurlos abbrechen. */
  adopt(owner: Traveler, others: Traveler[], h: Handover): Promise<Expedition | string> {
    return this.build([owner, ...others], async () => {
      try {
        const id = adoptedId(owner.account.id, h.openRun), hero = await this.env.backend.hero(owner.account.id, h.characterId, h.rev); if (typeof hero === 'string') return SORRY.moved;
        const { regionId: region, seed, difficulty } = h.spec; if (!hero.base.regions.includes(region) || !hero.base.difficulties.includes(difficulty)) return SORRY.moved;
        const task = h.spec.quest ? this.quests({ hero }, region, difficulty).find((q) => q.id === h.spec.quest) : undefined; if ((h.spec.quest && !task) || (h.spec.early && !atDawn(hero, region, EARLY))) return SORRY.moved;
        const { day } = h.spec; if (day && (seed !== daySeed(day) || difficulty !== 'wanderer' || Math.abs(Date.now() - Date.parse(day)) > 2 * 86_400_000)) return SORRY.moved; // sonst stünde ein leichterer Weg in der Bestenliste
        const from = h.spec.tunnel; if (from && (task || !mayPass(hero.setup.story ?? [], from, region))) return SORRY.moved;
        const spec: MapSpec = { regionId: region, seed, difficulty, buildings: { ...hero.base.buildings }, ...(task ? { quest: task } : h.spec.early ? { early: true as const } : {}), ...(day ? { climb: { day } } : {}), ...(h.spec.door ? { door: h.spec.door } : {}), ...(from ? { tunnel: { from } } : {}) }, w = await this.world(spec), me: Traveler = { ...owner, hero }, link = w.add(hero.setup, { tint: owner.tint }); if (this.env.draining) return SORRY.draining;
        takeHandover(w.world, link.player, h, { repair: repairItem, known: new Set(hero.gear.all.map((g) => g.slice(0, g.lastIndexOf(':')))) });
        const m = this.mission(id, spec, w), seat = m.place(me, id, link), here = others.filter((t) => t.line?.t.open);
        const players = [me, ...here].map((t) => ({ accountId: t.account.id, characterId: t.hero.characterId }));
        try { await this.env.backend.adoptRun({ runId: id, region, difficulty, seed, startedAt: Date.now(), players }, { accountId: owner.account.id, openRun: h.openRun, result: m.first(seat) }); }
        // Ohne klare Absage könnte der Eintrag trotzdem entstanden sein. Er muss weg, sonst spielte der Browser weiter und wartete später auf eine Abrechnung, die nie kommt.
        catch (e) { if (!(e instanceof Fault)) await Promise.all(players.map((p) => this.env.backend.cancelRun(id, p.accountId))); throw e; }
        // Vor dem ersten Schritt: Wachen aus halb geräumten Räumen stehen gleich wieder da und hielten die Tür sonst erneut zu.
        return this.keep(m, here.map((who) => ({ who, beside: owner.account.id, entry: id }))); // wer eben fortging, meldet sich über seine Gruppe wieder
      } catch (e) { if (!(e instanceof Fault)) this.env.log('Umzug gescheitert', e); return SORRY.moved; }
    });
  }

  /** Gehört die Mission mit dieser Kennung dem Server? */ knows(accountId: string, openRun: string) { const id = adoptedId(accountId, openRun); return this.env.backend.knownRun(id, accountId).then((known) => (known ? id : null)); }

  /** nur für Prüfungen (e2e/dienst.ts) */ worlds() { return [...this.list].map((m) => m.world.world); }

  step(): boolean { let ran = false; for (const m of [...this.list]) if (m.step()) ran = true; return ran; }
  late(steps: number) { for (const m of this.list) m.world.late(steps); }
  care(every: number) { this.every = every; for (const m of [...this.list]) { m.world.every = every; try { m.care(); } catch (e) { m.crash('Fristen', e); } } }
  async halt() { await Promise.allSettled([...this.list].map((m) => m.halt())); }
}
export const missions: Missions = { create: (env) => new MissionList(env), routes: (tickets, list) => expeditionRoutes(tickets, list as MissionList) };
