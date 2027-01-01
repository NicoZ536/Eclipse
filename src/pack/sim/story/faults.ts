import type * as registry from '../../../sim/registry';
import { DEPTH_START, reachOf } from './reach';
import { CHAPTERS, questText } from '../../../data/chapters';
import { handLevel } from '../../../sim/world/gen/lands';
import type { Land } from '../../../data/lands';
import { plainNpc } from '../../../data/npcs/book';
import type { Finding } from '../../section';
import type { CampaignData } from '../../shape/campaign';
import type { ClassesData } from '../../shape/classes';
import type { CreaturesData } from '../../shape/creatures';
import type { GearData } from '../../shape/gear';
import { type DialogueData, talkFaults } from '../../shape/dialogue';
import type { Cond, Effect } from '../../shape/kit/story';
import { type QuestsData, questFaults } from '../../shape/quests';
import type { OwnRegion, RegionsData } from '../../shape/regions';

/** Mängel der Geschichte über alle Abschnitte hinweg. Ein Abschnitt allein kennt die Gegner, Filme und Gebiete der anderen nicht. */
export function landFaults(r: OwnRegion): Finding[] {
  if (!r.hand) return []; const out: Finding[] = [], m = handLevel({ id: 'x_probe', base: r.base, boss: !!r.boss, safe: !!r.safe } as unknown as Land, r.hand, 1), q = reachOf(m); if (q.stuck) out.push({ level: 'error', text: 'Der Startplatz steht im Fels. Setze ihn auf begehbaren Boden.' });
  for (const p of q.lost) out.push({ level: 'warn', text: `„${p.name}“ ist vom Start aus nicht zu erreichen (Stelle ${Math.round(p.x)}, ${Math.round(p.z)}).` }); const boss = r.hand.rooms.some((x) => x.type === 'boss'); if (r.boss && !boss) out.push({ level: 'error', text: 'Für den Boss fehlt der Platz: Gib einem Raum der Karte die Art „Bossarena“.' }); if (!r.boss && boss) out.push({ level: 'warn', text: 'Die Bossarena ist leer. Wähle im Gebiet einen Boss oder lege mit „Neuer Boss …“ einen an.' }); if (r.safe && r.boss) out.push({ level: 'error', text: 'Ein Ort zum Ausruhen hat keinen Boss.' });
  return out;
}
export { DEPTH_START };
type Sections = Readonly<Record<string, unknown>>;
interface Named { what: string; ids: Set<string> }
export function checkStory(sections: Sections, r: typeof registry): Finding[] {
  const regions = sections.regions as RegionsData | undefined, quests = sections.quests as QuestsData | undefined, talk = sections.dialogue as DialogueData | undefined, campaign = sections.campaign as CampaignData | undefined, out: Finding[] = [], say = (level: Finding['level'], text: string) => out.push({ level, text }); if (!regions && !quests && !talk && !campaign && !sections.creatures) return out;
  const keys = (o: object | undefined) => Object.keys(o ?? {}), kinds = keys((sections.entities as { kinds?: object } | undefined)?.kinds), beasts = (sections.creatures as CreaturesData | undefined)?.made ?? {}, classes = (sections.classes as ClassesData | undefined)?.classes ?? {}, things = (sections.gear as GearData | undefined)?.items ?? {}, films = keys((sections.cutscenes as { films?: object } | undefined)?.films);
  const foes: Named = { what: 'Den Gegner', ids: new Set([...r.Enemies.ids(), ...kinds, ...keys(beasts)]) }, places: Named = { what: 'Das Gebiet', ids: new Set(['hub', ...r.Regions.ids(), ...keys(regions?.own)]) }, tasks = (id: string) => !!questText(id) || !!quests?.own[id], people = (id: string) => !!plainNpc(id) || !!talk?.people[id], shops = (id: string) => !!talk?.shops[id], talks = new Set([...keys(talk?.talks)]);
  const need = (n: Named, id: string, at: string) => { if (id && !n.ids.has(id)) say('error', `${at}: ${n.what} „${id}“ gibt es nicht.`); }, own = (id: string) => id.startsWith('x_');
  const thing = (id: string | undefined, at: string) => { if (id && own(id) && !things[id]) say('error', `${at}: Den eigenen Gegenstand „${id}“ gibt es nicht mehr.`); };
  const cond = (l: readonly Cond[] | undefined, at: string) => { for (const c of l ?? []) { if (c.k === 'quest' && !tasks(c.quest)) say('error', `${at}: Die Bedingung nennt den Auftrag „${c.quest}“, den es nicht gibt.`); if (c.k === 'class' && own(c.cls) && !classes[c.cls]) say('error', `${at}: Die eigene Klasse „${c.cls}“ gibt es nicht mehr.`); if (c.k === 'boss') need(foes, c.boss, at); if (c.k === 'region') need(places, c.region, at); } };
  const act = (l: readonly Effect[] | undefined, at: string, hub = false) => { for (const e of l ?? []) { if (e.k === 'item') thing(e.base, at); if (e.k === 'foes') need(foes, e.enemy, at); if (e.k === 'film' && own(e.film) && !films.includes(e.film)) say('error', `${at}: Den eigenen Film „${e.film}“ gibt es nicht mehr.`); if (e.k === 'shop' && !shops(e.shop)) say('error', `${at}: Den Laden „${e.shop}“ gibt es nicht.`); if (e.k === 'talk' && own(e.talk) && !talks.has(e.talk)) say('error', `${at}: Das Gespräch „${e.talk}“ gibt es nicht.`); if (hub && (e.k === 'item' || e.k === 'boon' || e.k === 'give')) say('warn', `${at}: Gaben gelten nur auf Reisen. In der Zuflucht verschenkt man etwas über einen Laden mit Preis 0.`); } };
  for (const [id, g] of Object.entries(regions?.own ?? {})) { const at = `Gebiet „${g.name}“`; for (const f of g.foes) need(foes, f.id, at); if (g.boss && !r.Enemies.find(g.boss)?.boss && !kinds.includes(g.boss) && !beasts[g.boss]?.boss) say('error', `${at}: „${g.boss}“ ist kein Boss.`); if (!g.foes.length && !g.safe) say('warn', `${at}: Es sind keine Gegner gewählt. Es kommen die des Vorbilds.`); need(places, g.map.from, at); if (g.map.from === id) say('error', `${at}: Der Weg auf der Reisekarte kann nicht bei ihm selbst beginnen.`); cond(g.gate.needs, at); if (g.gate.needs.length && !g.gate.text) say('warn', `${at}: Schreibe dazu, wie man es öffnet. Der Satz steht auf der Reisekarte.`); if (!g.hand && !g.rolled) say('warn', `${at}: Es hat noch keine eigene Karte und sieht aus wie sein Vorbild.`); }
  for (const [id, p] of Object.entries(regions?.changed ?? {})) { need(places, id, 'Geändertes Gebiet'); for (const f of p.foes ?? []) need(foes, f.id, `Gebiet „${id}“`); cond(p.gate?.needs, `Gebiet „${id}“`); }
  for (const [, q] of Object.entries(quests?.own ?? {})) {
    const at = `Auftrag „${q.name}“`; need(places, q.region, at); if (q.region === 'hub') say('error', `${at}: In der Zuflucht laufen keine Aufträge. Wähle ein Gebiet.`); if (q.by && !people(q.by)) say('error', `${at}: Den Bewohner „${q.by}“ gibt es nicht.`); cond(q.needs, at); act(q.reward, at); if (q.copy && !questText(q.copy.from)) say('error', `${at}: Das Vorbild „${q.copy.from}“ gibt es nicht.`);
    for (const f of questFaults(q)) say(f.level, `${at}: ${f.text}`); for (const s of q.steps) { need(foes, s.foe, at); if (s.npc && !people(s.npc)) say('error', `${at}: Den Bewohner „${s.npc}“ gibt es nicht.`); if (own(s.talk) && !talks.has(s.talk)) say('error', `${at}: Das Gespräch „${s.talk}“ gibt es nicht.`); cond(s.if, at); act(s.do, at); for (const o of s.options) act(o.do, at); }
  }
  for (const id of keys(quests?.changed)) if (!questText(id)) say('error', `Den geänderten Auftrag „${id}“ gibt es nicht.`);
  const inHub = new Set(Object.values(talk?.people ?? {}).flatMap((p) => (p.spots.some((s) => s.region === 'hub') ? p.talks : [])));
  for (const [id, t] of [...Object.entries(talk?.talks ?? {}), ...Object.entries(talk?.changed ?? {})]) { const at = `Gespräch „${t.title || id}“`; cond(t.if, at); for (const f of talkFaults(t)) say(f.level, `${at}: ${f.text}`); for (const s of Object.values(t.steps)) { act(s.do, at, inHub.has(id)); if (s.sound && !people(s.sound)) say('warn', `${at}: Die Stimme „${s.sound}“ gibt es nicht.`); for (const o of s.options) { cond(o.if, at); act(o.do, at, inHub.has(id)); } } }
  /* Auch ein Auftrag stellt Leute hin */ const met = new Set(Object.values(quests?.own ?? {}).flatMap((q) => q.steps.map((s) => s.npc)));
  for (const [who, p] of Object.entries(talk?.people ?? {})) { const at = `Bewohner „${p.name}“`; for (const t of p.talks) if (!talks.has(t)) say('error', `${at}: Das Gespräch „${t}“ gibt es nicht.`); for (const s of p.spots) need(places, s.region, at); if (!p.spots.length && !met.has(who)) say('warn', `${at} steht noch nirgends.`); if (p.shop && !shops(p.shop)) say('error', `${at}: Den Laden „${p.shop}“ gibt es nicht.`); cond(p.needs, at); }
  for (const [id, p] of Object.entries(talk?.folk ?? {})) { const at = `Bewohner „${plainNpc(id)?.name ?? id}“`; for (const t of p.talks ?? []) if (!talks.has(t)) say('error', `${at}: Das Gespräch „${t}“ gibt es nicht.`); if (p.shop && !shops(p.shop)) say('error', `${at}: Den Laden „${p.shop}“ gibt es nicht.`); }
  for (const s of Object.values(talk?.shops ?? {})) { if (!s.wares.length) say('warn', `Laden „${s.name}“ hat noch keine Ware.`); for (const w of s.wares) { thing(w.base, `Laden „${s.name}“`); cond(w.if, `Laden „${s.name}“`); } }
  for (const b of Object.values(beasts)) for (const g of keys(b.regions)) if (own(g)) need(places, g, `Gegner „${b.name}“`);
  for (const [id, c] of Object.entries(campaign?.chapters ?? {})) { const at = `Kapitel „${regions?.own[id]?.name ?? id}“`; if (!regions?.own[id]) say('error', `${at}: Das eigene Gebiet dazu gibt es nicht.`); if (!c.boss && !regions?.own[id]?.boss) say('error', `${at}: Es fehlt der Abschluss. Wähle einen Auftrag oder gib dem Gebiet einen Boss.`); for (const [n, s] of c.stages.entries()) if (!s.story) say('error', `${at}: Etappe ${n + 1} hat noch keinen Auftrag.`); else if (!tasks(s.story)) say('error', `${at}: Den Auftrag „${s.story}“ gibt es nicht.`); for (const q of [...c.pool, c.boss]) if (q && !tasks(q)) say('error', `${at}: Den Auftrag „${q}“ gibt es nicht.`); const free = c.stages.reduce((n, s) => n + s.free, 0); if (free > c.pool.length) say('warn', `${at}: Es verlangt ${free} freie Aufträge, im Vorrat ${c.pool.length === 1 ? 'liegt nur einer' : `liegen nur ${c.pool.length}`}. Der Weg wird kürzer.`); }
  for (const id of keys(campaign?.changed)) if (!CHAPTERS[id as 'woods']) say('error', `Das geänderte Kapitel „${id}“ gibt es nicht.`); for (const [id, f] of Object.entries(campaign?.films ?? {})) for (const v of Object.values(f)) if (own(v) && !films.includes(v)) say('error', `Kapitel „${id}“: Den eigenen Film „${v}“ gibt es nicht mehr.`);
  return out;
}
