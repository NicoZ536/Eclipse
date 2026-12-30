import { REGION_RESOURCE, RESOURCE_IDS, RESOURCE_NAME } from '../../contracts/ids';
import type { Param } from './scene';

/** Benutzbares, Tore und ihre Bedingungen: was sich einstellen lässt. Menü, Inspektor, Prüfung und Spiel lesen dieselbe Tabelle. */
type Options = readonly (readonly [value: string, label: string])[];
const num = (key: string, label: string, of: number, min: number, max: number, more: Partial<Param> = {}): Param => ({ key, label, type: 'number', of, min, max, step: 0.1, ...more });
/** Kuschel, Gizmo und das Holzschild neben ihnen (Arten aus contracts/sim): Kein Inhalt entfernt, verschiebt, verändert oder verdoppelt sie. */
export const isKept = (kind: string): boolean => kind === 'cat' || kind === 'keepsake';
export const THINGS: Options = [['chest', 'Truhe'], ['shrine', 'Schrein'], ['campfire', 'Feuerstelle'], ['event', 'Ereignis oder Händler'], ['lever', 'Schalter'], ['key', 'Schlüssel'], ['npc', 'Person'], ['resource', 'Rohstoff'], ['lore', 'Aufzeichnung'], ['breakable', 'Zerbrechliches'], ['portal', 'Heimkehr-Portal']];
export const THING_HINT: Record<string, string> = { chest: 'Beute für alle, auf Wunsch verschlossen', shrine: 'Ein Segen bis zum Ende des Laufs', campfire: 'Rasten: Leben, Energie und Tränke', event: 'Händler, Prüfungen und Begegnungen des Gebiets mit allem, was dazugehört', lever: 'Öffnet Tore und Truhen, startet Auslöser', key: 'Zum Aufheben; öffnet Tore und Truhen', npc: 'Sagt, was du schreibst', resource: 'Zum Abbauen', lore: 'Fundstück mit Geschichte', breakable: 'Krug, Kiste oder Fass', portal: 'Beendet den Lauf mit Erfolg' };
export const TIERS: Options = [['1', 'Gewöhnlich'], ['2', 'Kostbar'], ['3', 'Prächtig'], ['4', 'Bosstruhe']], BLESSINGS: Options = [['might', 'Wucht (Schaden)'], ['swift', 'Eile (Tempo)'], ['ward', 'Wehr (Rüstung)'], ['soul', 'Seelen (Heilkraft)']];
export const BREAKS: Options = [['urn', 'Krug'], ['crate', 'Kiste'], ['barrel', 'Fass']], PAGES: Options = [['page', 'Blatt'], ['tablet', 'Tafel'], ['book', 'Buch']], RESOURCES: Options = RESOURCE_IDS.map((id) => [id, RESOURCE_NAME[id]] as const);
/** Requisiten, die sich als Schlüssel eignen */ export const KEYS_LOOK: Options = [['sun_link', 'Sonnenkettenglied'], ['chain_link', 'Kettenglied'], ['rune_stone', 'Runenstein'], ['eclipse_shard', 'Eclipse-Splitter'], ['glass_orbs', 'Glaskugeln'], ['brass_lamp', 'Messinglampe'], ['book_pile', 'Bücher']];
/** Bewohner, deren Gestalt das Spiel mitbringt */ export const PEOPLE: Options = [['merchant', 'Wanderhändler'], ['lost_soul', 'Verlorene Seele'], ['brannoc', 'Brannoc'], ['corvin', 'Corvin'], ['ysolde', 'Ysolde'], ['tarik', 'Tarik'], ['maera', 'Maera'], ['talla', 'Talla'], ['veyra', 'Reesa'], ['guest_shepherd', 'Wendel'], ['swantje', 'Swantje'], ['onno', 'Onno'], ['woodcutter', 'Holzfäller']];
export const GATE_LOOKS: Options = [['portcullis', 'Fallgitter'], ['thorns', 'Dornenhecke'], ['veil', 'Schleier'], ['fire', 'Feuerwand'], ['wall', 'Lose Mauer'], ['trunk', 'Umgestürzter Baum'], ['bridge', 'Zugbrücke'], ['hidden', 'Geheimwand']];

/** Was ein Tor öffnet oder eine Truhe aufschließt. `key` = Name des Felds, unter dem die Bedingung steht */
const LOCKED: Options = [['room', 'sobald ein Raum geräumt ist'], ['spawn', 'sobald ein Spawnpunkt besiegt ist'], ['lever', 'durch einen Schalter'], ['key', 'mit einem Schlüssel'], ['script', 'nur durch Auslöser oder Skript']];
const by = (group: string): Param[] => { const on = (v: string): Param['when'] => ['opens', v]; return [{ key: 'byRoom', label: 'Raum', type: 'room', of: null, group, when: on('room') }, { key: 'bySpawn', label: 'Spawnpunkt', type: 'spawn', of: null, group, when: on('spawn') }, { key: 'byLever', label: 'Schalter', type: 'lever', of: null, group, when: on('lever') }, { key: 'byKey', label: 'Schlüssel', type: 'key', of: null, group, when: on('key') }]; };
export const GATE_PARAMS: readonly Param[] = [
  { key: 'look', label: 'Aussehen', type: 'select', of: 'portcullis', options: GATE_LOOKS }, num('len', 'Breite', 5, 1.5, 24, { unit: 'm' }),
  { key: 'opens', label: 'Öffnet sich', type: 'select', of: 'open', group: 'Bedingung', options: [['open', 'steht immer offen'], ...LOCKED, ['search', 'wenn jemand die Wand untersucht']] }, ...by('Bedingung'),
  { key: 'fight', label: 'Zu beim Kampf in', type: 'room', of: null, group: 'Bedingung', hint: 'Fällt zu, sobald dort eine versperrte Begegnung beginnt, und öffnet sich danach', when: ['opens', 'open'] },
];
/** Bedingungen eines Tors der Karte; „wie im Spiel“ lässt dem Kartenbau das Wort */
export const MAP_GATE_PARAMS: readonly Param[] = GATE_PARAMS.filter((p) => p.key !== 'look' && p.key !== 'len').map((p) => (p.key === 'opens' ? { ...p, of: '', options: [['', 'wie im Spiel'], ...p.options!.filter(([v]) => v !== 'search')] } : p));
export const THING_PARAMS: readonly Param[] = [
  { key: 'what', label: 'Art', type: 'select', of: 'chest', options: THINGS },
  { key: 'tier', label: 'Inhalt', type: 'select', of: '1', options: TIERS, when: ['what', 'chest'] }, { key: 'blessing', label: 'Segen', type: 'select', of: 'might', options: BLESSINGS, when: ['what', 'shrine'] }, { key: 'event', label: 'Ereignis', type: 'event', of: '', when: ['what', 'event'] },
  { key: 'resource', label: 'Rohstoff', type: 'select', of: 'moonwood', options: RESOURCES, when: ['what', 'resource'] }, num('amount', 'Menge', 3, 1, 500, { step: 1, when: ['what', 'resource'] }), { key: 'break', label: 'Aussehen', type: 'select', of: 'urn', options: BREAKS, when: ['what', 'breakable'] }, { key: 'page', label: 'Aussehen', type: 'select', of: 'page', options: PAGES, when: ['what', 'lore'] },
  { key: 'look', label: 'Aussehen', type: 'select', of: 'sun_link', options: KEYS_LOOK, when: ['what', 'key'] }, { key: 'npc', label: 'Gestalt', type: 'select', of: 'merchant', options: PEOPLE, when: ['what', 'npc'] }, { key: 'text', label: 'Sagt', type: 'text', of: 'Sei gegrüßt, Wanderer.', when: ['what', 'npc'] },
  { key: 'flip', label: 'Schalter', type: 'select', of: 'once', options: [['once', 'einmal umlegen'], ['both', 'hin und her']], when: ['what', 'lever'] },
  { key: 'prompt', label: 'Aktionstext', type: 'text', of: '', hint: 'Steht neben der Taste; leer = wie üblich', when: ['what', 'chest', 'shrine', 'campfire', 'lever', 'key', 'npc', 'resource', 'lore', 'portal'] },
  { key: 'opens', label: 'Öffnet sich', type: 'select', of: 'open', group: 'Bedingung', options: [['open', 'nicht verschlossen'], ...LOCKED], when: ['what', 'chest', 'lever'] }, ...by('Bedingung'),
  { key: 'then', label: 'Löst dazu aus', type: 'trigger', of: null, group: 'Danach', hint: 'Startet diesen Auslöser, sobald es benutzt wurde: Meldung, Gegner, Tor, Klang, Kamera …' },
];
export const REGION_OWN = REGION_RESOURCE as Partial<Record<string, string>>;

// ---- Räume
export const ROOM_TYPES: Options = [['combat', 'Kampf'], ['elite', 'Elite (Siegelraum)'], ['treasure', 'Schatz'], ['shrine', 'Schrein'], ['camp', 'Lager'], ['merchant', 'Händler'], ['event', 'Ereignis'], ['puzzle', 'Rätsel'], ['secret', 'Geheim'], ['boss', 'Boss'], ['path', 'Weg']];
const FIGHT = 'Begegnung', own = (...l: string[]): Param['when'] => ['foes', ...l], real = own('guard', 'ambush', 'arena');
/** Begegnung eines Raums, eigener wie vorhandener */
export const FIGHT_PARAMS: readonly Param[] = [
  { key: 'foes', label: 'Gegner', type: 'select', of: '', group: FIGHT, hint: 'Wer hier wartet und wie der Kampf beginnt', options: [['', 'wie im Spiel, je nach Art'], ['none', 'keine'], ['guard', 'Wache, von Weitem zu sehen'], ['ambush', 'Hinterhalt beim Betreten'], ['arena', 'Arena: Tore fallen zu']] },
  num('waves', 'Wellen', 2, 1, 12, { step: 1, group: FIGHT, when: real }), { key: 'enemy', label: 'Wer', type: 'enemy', of: '', group: FIGHT, hint: 'Leer: gemischte Trupps des Gebiets', when: real }, num('count', 'Anzahl je Welle', 5, 1, 24, { step: 1, group: FIGHT, hint: 'Gilt, wenn eine Gegnerart gewählt ist', when: real }), num('power', 'Stärke', 1, 0.25, 4, { step: 0.05, unit: '×', group: FIGHT, hint: 'Größe der gemischten Trupps', when: real }), num('elites', 'Eliten in der letzten Welle', 0, 0, 6, { step: 1, group: FIGHT, when: real }),
  { key: 'reward', label: 'Lohn', type: 'select', of: '0', group: FIGHT, options: [['0', 'keine Truhe'], ...TIERS], when: real }, { key: 'boon', label: 'Segen danach', type: 'bool', of: false, group: FIGHT, when: real },
];
const DRAFT = num('draft', 'Entwurf', 0, 0, 999, { step: 1, hint: 'Jede Zahl ergibt eine andere Einrichtung' });
export const ROOM_PARAMS: readonly Param[] = [
  { key: 'type', label: 'Art', type: 'select', of: 'combat', options: ROOM_TYPES }, { key: 'module', label: 'Einrichtung', type: 'module', of: '', hint: 'Bausteine, aus denen das Spiel selbst seine Räume baut' }, DRAFT, { key: 'event', label: 'Ereignis', type: 'event', of: '', when: ['type', 'merchant', 'event'] },
  { key: 'form', label: 'Form', type: 'select', of: 'round', options: [['round', 'rund'], ['box', 'eckig']], group: 'Fläche' }, { key: 'edge', label: 'Rand', type: 'select', of: '', options: [['', 'wie im Gebiet'], ['smooth', 'glatt'], ['wild', 'zerklüftet']], group: 'Fläche' },
  { key: 'link', label: 'Durchgang zu', type: 'link', of: '', group: 'Fläche' }, num('width', 'Breite', 5, 2, 14, { step: 0.5, unit: 'm', group: 'Fläche', hint: 'Breite des Durchgangs' }), { key: 'way', label: 'Verlauf', type: 'path', of: null, group: 'Fläche', hint: 'Ein eigener Pfad gibt dem Durchgang seinen Weg vor; sonst sucht er ihn selbst' },
  ...FIGHT_PARAMS,
];
/** Was sich an einem Raum der Karte zusätzlich zu Art, Lage und Halbmesser einstellen lässt */
export const MAP_ROOM_PARAMS: readonly Param[] = [{ key: 'land', label: 'Boden folgt mit', type: 'bool', of: true, hint: 'Größer öffnet das Gelände, kleiner lässt es zuwachsen. Aus: Nur der Bereich ändert sich, ab dem der Raum als betreten gilt' }, { key: 'module', label: 'Einrichtung', type: 'module', of: null, hint: 'Räumt den Raum aus und richtet ihn neu ein' }, { ...DRAFT }, ...FIGHT_PARAMS];
