import { MATERIAL } from '../../../audio/hits';
import { kitOf } from '../../../audio/kits';
import { MANIFEST } from '../../../audio/manifest';
import { bossSounds, placeSounds, voicesOf } from '../../../audio/preload';
import { treadsOf } from '../../../audio/steps';
import type { BossId } from '../../../contracts/ids';
import { questText } from '../../../data/chapters';
import { SOURCE_TEXT } from '../../../data/items/sources';
import { ITEM_BASES, SLOT_NAME } from '../../../data/items/bases';
import { SETS } from '../../../data/legendaries';
import { LEGENDARIES } from '../../../data/legendaryIds';
import { NPCS } from '../../../data/npcs';
import { SPECIALS } from '../../../data/specials';
import { NODES, type ListId } from '../../../pack/scripting/nodes';
import { ownerOf, type Script, type ScriptFn, usedNodes } from '../../../pack/shape/scripts';
import { IMPORTED, importedName } from '../../../render/imported/table';
import { NAMED } from '../../../sim/world/quests/named';
import type { Kit } from '../../game/kit';
import type { Edge, Thing } from './graph';

export interface DependenciesPart { /** Alles, was das Spiel selbst mitbringt */ graph(): { things: Thing[]; edges: Edge[] }; /** Verweise eines Skripts */ script(s: Script, library?: readonly ScriptFn[]): { to: string; what: string }[]; /** spielt einen Klang oder ein Stück vor */ listen(key: string): Promise<void> }
const CLASS: Record<string, string> = { guardian: 'Wächter', shade: 'Schattenläufer', arcanist: 'Arkanist', soulcaller: 'Seelenrufer' }, SLOT: Record<string, string> = { light: 'leichter Angriff', heavy: 'schwerer Angriff', active: 'Fähigkeit', ultimate: 'Ultimative', enemy: 'Gegner', companion: 'Begleiter', special: 'Gegenstand' };
const OF_LIST: Partial<Record<ListId, string>> = { enemies: 'Enemies', statuses: 'Statuses', regions: 'Regions', sounds: 'Sounds', music: 'Music', speakers: 'Npcs', elites: 'Elites', abilities: 'Abilities' };
/** Zuordnungen, über die sich keine Änderung fortpflanzt */ const LOOSE = new Set(['nur für', 'gehört zu', 'erst nach', 'setzt voraus', 'Fundort', 'lässt fallen']);

export default (kit: Kit): DependenciesPart => {
  const r = kit.registry; let made: { things: Thing[]; edges: Edge[] } | null = null;
  const build = () => {
    const things: Thing[] = [], edges: Edge[] = [], add = (kind: string, id: string, name: string, note?: string) => { things.push({ key: `${kind}/${id}`, kind, id, name, note }); }, link = (from: string, to: string, what: string) => { edges.push(LOOSE.has(what) ? { from, to, what, loose: true } : { from, to, what }); }, tidy = (s: string) => s.replaceAll('_', ' ');
    const sounds = (from: string, l: readonly string[], what = 'Klang') => { for (const n of new Set(l)) if (n) link(from, `Sounds/${n}`, what); };
    for (const n of Object.keys(MANIFEST.sfx)) add('Sounds', n, tidy(n), `${MANIFEST.sfx[n]!.length} ${MANIFEST.sfx[n]!.length === 1 ? 'Fassung' : 'Fassungen'}`); for (const n of Object.keys(MANIFEST.music)) add('Music', n, tidy(n)); for (const [kind, title] of [['figures', 'Figur'], ['items', 'Gegenstand'], ['props', 'Requisite']] as const) for (const n of new Set(Object.values(IMPORTED[kind]))) if (n) if (!things.some((t) => t.key === `Models/${n}`)) add('Models', n, tidy(n), title);
    const model = (from: string, kind: 'figures' | 'items', ...ids: string[]) => { for (const id of ids) { const n = importedName(kind, id); if (n) link(from, `Models/${n}`, 'Modell'); } };

    for (const s of r.Statuses.all()) add('Statuses', s.id, s.name, s.good ? 'gut' : 'schlecht'); for (const e of r.EliteMods.all()) add('Elites', e.id, e.name); for (const e of r.Effects.ids()) add('Effects', e, tidy(e));
    for (const a of r.Abilities.all()) { const k = `Abilities/${a.id}`; add('Abilities', a.id, a.name, [a.classId && CLASS[a.classId], SLOT[a.slot]].filter(Boolean).join(' · ')); if (a.next) link(k, `Abilities/${a.next}`, 'folgender Angriff'); for (const h of a.hits ?? []) for (const s of h.status ?? []) link(k, `Statuses/${s.id}`, 'löst aus'); sounds(k, kitOf(a.id)); }
    for (const c of r.Classes.all()) { const k = `Classes/${c.id}`; add('Classes', c.id, c.name.replace(/^(Der|Die|Das) /, ''), c.role); c.startAbilities.forEach((a) => link(k, `Abilities/${a}`, 'von Anfang an')); for (const a of [...c.abilities, ...c.ultimates]) link(k, `Abilities/${a.id}`, `ab Level ${a.level}`); link(k, `Abilities/${c.ultimate}`, 'Ultimative'); for (const w of c.weapons) { link(k, `Abilities/${w.light}`, w.name); link(k, `Abilities/${w.heavy}`, w.name); } sounds(k, [`cs_${c.id}`, `cs_${c.id}_ult`]); model(k, 'figures', c.id); }
    for (const e of r.Enemies.all()) { const k = `Enemies/${e.id}`; add('Enemies', e.id, e.name, e.boss ? `Boss · ${e.boss.title}` : e.midboss ? `Zwischengegner · ${e.midboss.title}` : undefined); for (const a of e.abilities) link(k, `Abilities/${a}`, 'greift an mit'); model(k, 'figures', e.id); if (e.midboss) link(`Regions/${e.midboss.region}`, k, 'Zwischengegner'); if (e.boss) { sounds(k, bossSounds(e.boss.id as BossId)); if (MANIFEST.music[`boss_${e.boss.id}`]) link(k, `Music/boss_${e.boss.id}`, 'Kampfmusik'); } else sounds(k, [...voicesOf(e.id), ...treadsOf(e.id), ...(MATERIAL[e.id] ? [MATERIAL[e.id]!] : [])]); }
    for (const c of r.Companions.all()) { add('Companions', c.id, c.name, c.role); for (const a of c.abilities) link(`Companions/${c.id}`, `Abilities/${a}`, 'kämpft mit'); model(`Companions/${c.id}`, 'figures', c.id); } for (const c of r.Summons.all()) { add('Summons', c.id, c.name); for (const a of c.abilities) link(`Summons/${c.id}`, `Abilities/${a}`, 'kämpft mit'); model(`Summons/${c.id}`, 'figures', c.id); }
    add('Regions', 'hub', 'Zuflucht'); for (const d of r.Regions.all()) { const k = `Regions/${d.id}`; if ((d.id as string) !== 'hub') add('Regions', d.id, d.name, `Level ${d.level}`); const all = d.enemies.reduce((s, e) => s + e.w, 0) || 1; for (const e of d.enemies) link(k, `Enemies/${e.id}`, `${Math.round((e.w / all) * 100)} % der Gegner`); if (d.boss) link(k, `Enemies/${d.boss}`, 'Boss'); if (d.mini) link(k, `Enemies/${d.mini}`, 'Siegelraum'); if (MANIFEST.music[d.id]) link(k, `Music/${d.id}`, 'Musik'); sounds(k, placeSounds(d.id), 'Ort'); } if (MANIFEST.music.hub) link('Regions/hub', 'Music/hub', 'Musik');
    for (const n of NPCS) { add('Npcs', n.id, n.name, n.role); model(`Npcs/${n.id}`, 'figures', `npc_${n.id}`, n.id); } const people = new Set(NPCS.map((n) => n.id));
    for (const [id, n] of Object.entries(NAMED)) if (!r.Enemies.find(id)) { add('Named', id, n.name, 'benannt'); link(`Named/${id}`, `Enemies/${n.stand}`, 'kämpft wie'); } const foe = (from: string, id: string, what: string) => link(from, r.Enemies.find(id) || !NAMED[id] ? `Enemies/${id}` : `Named/${id}`, what);
    for (const q of kit.catalog.quests) { const k = `Quests/${q.id}`, t = questText(q.id); if (things.some((x) => x.key === k)) continue; add('Quests', q.id, q.name, r.Regions.find(q.region)?.name); link(k, `Regions/${q.region}`, 'spielt in'); if (!t) continue; for (const x of [t.mark?.npc, ...(t.band ?? []), ...(t.acts ?? []).map((a) => a?.npc)]) if (x) model(k, 'figures', x, x.startsWith('npc_') ? '' : `npc_${x}`); if (t.foe) foe(k, t.foe, 'Ziel'); if (t.kind === 'boss') { const b = r.Regions.find(q.region)?.boss; if (b) link(k, `Enemies/${b}`, 'Boss'); } if (typeof t.chief === 'string') foe(k, t.chief, 'im tiefsten Raum'); if (t.by && people.has(t.by)) link(k, `Npcs/${t.by}`, 'bittet darum'); if (t.needs) link(k, `Quests/${t.needs}`, 'erst nach'); for (const a of t.acts ?? []) { if (a?.foe) foe(k, a.foe, 'Ablauf'); if (a?.npc && people.has(a.npc.replace(/^npc_/, ''))) link(k, `Npcs/${a.npc.replace(/^npc_/, '')}`, 'hilft mit'); } }
    const from = (k: string, s: string | undefined) => { if (!s) return; if (r.Regions.find(s)) link(`Regions/${s}`, k, 'Fundort'); else if (r.Enemies.find(s)) link(`Enemies/${s}`, k, 'lässt fallen'); };
    for (const b of ITEM_BASES) { const k = `Items/${b.id}`; add('Items', b.id, b.name, `${SLOT_NAME[b.slot]} · ${b.from ? SOURCE_TEXT[b.from] ?? b.from : 'überall'}`); from(k, b.from); if (b.classId) link(k, `Classes/${b.classId}`, 'nur für'); model(k, 'items', b.id); }
    for (const l of LEGENDARIES) { const k = `Legendaries/${l.id}`; add('Legendaries', l.id, l.item, l.mythic ? 'mythisch' : 'legendär'); from(k, l.from); if (l.base) link(k, `Items/${l.base}`, 'Grundform'); for (const c of l.classes ?? []) link(k, `Classes/${c}`, 'nur für'); link(k, `Effects/${l.id}`, 'Wirkung'); }
    for (const s of SETS) { const k = `Sets/${s.id}`; add('Sets', s.id, s.name, `${s.pieces.length} Teile`); from(k, s.from); for (const p of s.pieces) if (p.base) link(k, `Items/${p.base}`, p.name); for (const b of s.bonuses) link(k, `Effects/${b.effect.id}`, `ab ${b.count} Teilen`); }
    for (const s of SPECIALS) { add('Specials', s.id, s.name, `ab Level ${s.level}`); if (r.Abilities.find(s.id)) link(`Specials/${s.id}`, `Abilities/${s.id}`, 'Wirkung'); if (s.needs) link(`Specials/${s.id}`, `Enemies/${s.needs}`, 'erst nach'); }
    for (const t of r.Talents.all()) { const k = `Talents/${t.id}`; add('Talents', t.id, t.name, CLASS[t.classId]); link(k, `Classes/${t.classId}`, 'gehört zu'); for (const q of t.requires) link(k, `Talents/${q}`, 'setzt voraus'); for (const e of t.effects(1)) link(k, `Effects/${e.id}`, 'Wirkung'); } for (const b of r.Boons.all()) { const k = `Boons/${b.id}`; add('Boons', b.id, b.name); if (b.classId) link(k, `Classes/${b.classId}`, 'nur für'); for (const e of b.effects(1)) link(k, `Effects/${e.id}`, 'Wirkung'); }
    for (const s of r.Synergies.all()) { add('Synergies', s.id, s.name); for (const x of s.setup.status ?? []) link(`Synergies/${s.id}`, `Statuses/${x}`, 'Vorbedingung'); } return { things, edges };
  };
  return {
    // Der eingespielte oder bearbeitete Inhalt kann Listen ändern: Bei jeder Frage neu, es dauert wenige Millisekunden.
    graph: () => (made = build()),
    script(s, library = []) { const out: { to: string; what: string }[] = [], known = new Set((made ??= build()).things.map((t) => t.key)); if (s.scope.region) out.push({ to: `Regions/${s.scope.region}`, what: 'gilt in' }); if (s.scope.quest) out.push({ to: `Quests/${s.scope.quest}`, what: 'gilt in' }); const owner = ownerOf(s), of = { creature: 'Enemies', ability: 'Abilities', quest: 'Quests' }[owner.kind as string]; if (of && 'id' in owner) out.push({ to: `${of}/${owner.id}`, what: 'gehört zu' }); for (const p of s.parts ?? []) if (p.kind === 'creature' && p.look) out.push({ to: `Enemies/${p.look}`, what: `Bestandteil „${p.name}“` }); for (const n of usedNodes(s, library)) { const d = NODES.get(n.type); if (!d) continue; for (const p of d.in) { if (n.wired.has(p.id)) continue; const v = n.values?.[p.id] ?? p.value, kind = p.list && OF_LIST[p.list]; if (typeof v !== 'string' || !v) continue; if (kind) out.push({ to: `${kind}/${v}`, what: d.title }); else if (v.startsWith('enemy:')) out.push({ to: `Enemies/${v.slice(6)}`, what: d.title }); } } return out.filter((l) => known.has(l.to) || !l.to.startsWith('Elites/')); },
    async listen(key) {
      const [kind, id] = key.split('/') as [string, string], a = kit.audio as unknown as { ctx: AudioContext | null }, file = kind === 'Music' ? MANIFEST.music[id] : MANIFEST.sfx[id]?.[0]; if (!file) throw new Error('Diesen Klang gibt es nicht.');
      // Ohne den Mischer des Spiels: Vorhören soll auch bei angehaltenem oder stummem Spiel klingen.
      stop?.pause(); stop = new kit.window.Audio(new URL(`audio/${file}`, kit.window.document.baseURI).href); stop.volume = 0.7; void a.ctx; await stop.play();
    },
  };
};
let stop: HTMLAudioElement | null = null;
