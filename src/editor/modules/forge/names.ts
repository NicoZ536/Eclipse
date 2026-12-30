/** Was die Werkbank baut: Namen, Gruppen und ein Satz dazu. Reine Texte, damit Suche, Startseite und Liste dasselbe sagen. */
import type { KindId } from './game';

export interface KindInfo { id: KindId; one: string; many: string; group: string; icon: string; what: string; /** Fachwort */ term: string; /** lässt sich vorführen */ stage: boolean; /** lässt sich im Prüfstand messen */ bench?: true; /** neu anlegen */ make: boolean }
export const KINDS: readonly KindInfo[] = [
  { id: 'ability', one: 'Fähigkeit', many: 'Fähigkeiten', group: 'Kampf', icon: 'effect', what: 'Schläge, Zauber, Sprünge und Rufe: Kosten, Zeiten, Treffer und was dabei geschieht', term: 'Ability', stage: true, bench: true, make: true },
  { id: 'effect', one: 'Wirkung', many: 'Wirkungen', group: 'Kampf', icon: 'link', what: 'dauerhafte Vorteile, die Talente, Segen, Sets und Einzelstücke verleihen', term: 'Passive Effect', stage: true, make: true },
  { id: 'status', one: 'Zustand', many: 'Zustände', group: 'Kampf', icon: 'tag', what: 'was eine Weile an jemandem haftet: Gift, Eile, Betäubung', term: 'Buff, Debuff', stage: true, make: true },
  { id: 'kind', one: 'Schadensart', many: 'Schadensarten', group: 'Kampf', icon: 'material', what: 'eigene Arten von Schaden, gegen die Gegner Widerstand haben können', term: 'Damage Type', stage: false, make: true },
  { id: 'rule', one: 'Kampfregel', many: 'Kampfregeln', group: 'Kampf', icon: 'settings', what: 'Trank, Ausweichen, Aufhelfen und Obergrenzen für alle', term: 'Combat Rules', stage: false, make: false },
  { id: 'creature', one: 'Gegner', many: 'Gegner', group: 'Figuren', icon: 'enemy', what: 'Aussehen, Werte, Fähigkeiten, Verhalten und Beute', term: 'Enemy', stage: true, bench: true, make: true },
  { id: 'boss', one: 'Boss', many: 'Bosse', group: 'Figuren', icon: 'enemy', what: 'dazu Phasen, Angriffsfolgen, Ansagen und Kampfplatz', term: 'Boss', stage: true, bench: true, make: true },
  { id: 'companion', one: 'Begleiter', many: 'Begleiter', group: 'Figuren', icon: 'person', what: 'Mitstreiter mit eigenen Fähigkeiten und Verhalten', term: 'Companion', stage: true, make: true },
  { id: 'summon', one: 'Beschworener', many: 'Beschworene', group: 'Figuren', icon: 'spawn', what: 'Helfer, die eine Fähigkeit für kurze Zeit ruft', term: 'Summon', stage: true, make: true },
  { id: 'class', one: 'Klasse', many: 'Klassen', group: 'Helden', icon: 'person', what: 'Werte, Waffen, Fähigkeiten und Talentbaum eines Helden', term: 'Class', stage: true, bench: true, make: true },
  { id: 'spec', one: 'Talentzweig', many: 'Talentzweige', group: 'Helden', icon: 'network', what: 'Zweige des Talentbaums', term: 'Skill Tree', stage: false, make: true },
  { id: 'talent', one: 'Talent', many: 'Talente', group: 'Helden', icon: 'network', what: 'einzelne Punkte im Talentbaum', term: 'Talent, Perk', stage: true, make: true },
  { id: 'boon', one: 'Segen', many: 'Segen', group: 'Helden', icon: 'light', what: 'Belohnungen, die für eine Expedition gelten', term: 'Boon', stage: true, make: true },
  { id: 'synergy', one: 'Synergie', many: 'Synergien', group: 'Helden', icon: 'link', what: 'was geschieht, wenn zwei Dinge zusammentreffen', term: 'Combo', stage: true, make: true },
  { id: 'item', one: 'Gegenstand', many: 'Gegenstände', group: 'Gegenstände', icon: 'chest', what: 'Waffen, Rüstung und Schmuck mit Werten, Aussehen und Fundort', term: 'Item', stage: true, make: true },
  { id: 'weapon', one: 'Waffenart', many: 'Waffenarten', group: 'Gegenstände', icon: 'cut', what: 'eigene Waffenarten mit eigener Angriffsfolge', term: 'Weapon Type', stage: true, bench: true, make: true },
  { id: 'legend', one: 'Einzelstück', many: 'Einzelstücke', group: 'Gegenstände', icon: 'light', what: 'legendäre Stücke mit besonderer Wirkung', term: 'Legendary', stage: true, make: true },
  { id: 'set', one: 'Set', many: 'Sets', group: 'Gegenstände', icon: 'grid', what: 'Stücke, die zusammen mehr können', term: 'Item Set', stage: true, make: true },
  { id: 'trait', one: 'Prägung', many: 'Prägungen', group: 'Gegenstände', icon: 'tag', what: 'besondere Eigenschaft eines Stücks', term: 'Trait, Perk', stage: true, make: true },
  { id: 'affix', one: 'Eigenschaft', many: 'Eigenschaften', group: 'Gegenstände', icon: 'plus', what: 'die Zahlen auf Gegenständen', term: 'Affix', stage: true, make: true },
  { id: 'special', one: 'Verbrauchbares', many: 'Verbrauchbares', group: 'Gegenstände', icon: 'chest', what: 'Tränke, Bomben und Werkzeug für Taste 2', term: 'Consumable', stage: true, make: true },
  { id: 'token', one: 'Auftragsstück', many: 'Auftragsstücke', group: 'Gegenstände', icon: 'pin', what: 'Schlüssel und Sammelstücke, die Bausteine geben und prüfen', term: 'Quest Item', stage: false, make: true },
  { id: 'rarity', one: 'Seltenheit', many: 'Seltenheiten', group: 'Gegenstände', icon: 'material', what: 'Farbe, Häufigkeit und Güte der sechs Stufen', term: 'Rarity', stage: false, make: false },
];
export const infoOf = (k: KindId): KindInfo => KINDS.find((x) => x.id === k)!;
export const SLOTS: readonly (readonly [string, string])[] = [['light', 'Leichter Angriff'], ['heavy', 'Schwerer Angriff'], ['active', 'Fähigkeit auf 1 bis 4'], ['ultimate', 'Ultimative'], ['special', 'Gegenstand auf Taste 2'], ['enemy', 'Gegner und Bosse'], ['companion', 'Begleiter und Beschworene']];
export const PLACES: readonly (readonly [string, string])[] = [['weapon', 'Waffe'], ['offhand', 'Nebenhand'], ['helm', 'Kopf'], ['chest', 'Brust'], ['gloves', 'Hände'], ['legs', 'Beine'], ['boots', 'Füße'], ['amulet', 'Amulett'], ['ring', 'Ring']];
export const ATTRIBUTES: readonly (readonly [string, string])[] = [['strength', 'Stärke'], ['dexterity', 'Geschick'], ['intelligence', 'Verstand'], ['vitality', 'Ausdauer']];
export const FAMILIES: readonly (readonly [string, string])[] = [['lost', 'Verlorene'], ['beast', 'Bestien'], ['knight', 'Ritter'], ['caster', 'Zauberer'], ['demon', 'Dämonen'], ['giant', 'Riesen'], ['boss', 'Bosse']];
export const ROLES: readonly (readonly [string, string])[] = [['swarm', 'Schwarm: viele, schwach'], ['skirmisher', 'Plänkler: schnell, beweglich'], ['tank', 'Schildträger: zäh'], ['ranged', 'Schütze: hält Abstand'], ['support', 'Helfer: stärkt andere'], ['drainer', 'Zehrer: raubt Leben'], ['bruiser', 'Koloss: langsam, schwer'], ['boss', 'Boss']];
export const RULES: Record<string, { label: string; group: string; unit?: string; share?: true; hint: string }> = {
  potion: { label: 'Trank heilt', group: 'Trank', share: true, hint: 'Anteil des höchsten Lebens' }, potionRest: { label: 'Pause danach', group: 'Trank', unit: 's', hint: 'So lange wirkt kein weiterer Trank' },
  dodgeDist: { label: 'Weite', group: 'Ausweichen', unit: '×', hint: 'Faktor auf die Weite der Rolle' }, dodgeTime: { label: 'Dauer', group: 'Ausweichen', unit: '×', hint: 'Faktor auf die Dauer der Rolle' }, dodgeSafe: { label: 'Sicherer Teil', group: 'Ausweichen', unit: '×', hint: 'Faktor auf die Zeit, in der nichts trifft' }, dodgeStamina: { label: 'Ausdauer', group: 'Ausweichen', unit: '×', hint: 'Faktor auf die Kosten' }, perfectDodge: { label: 'Perfektes Ausweichen', group: 'Ausweichen', unit: 's', hint: 'So kurz vor dem Treffer gilt es als perfekt' },
  revive: { label: 'Aufhelfen dauert', group: 'Am Boden', unit: 's', hint: 'So lange muss jemand daneben stehen' }, bleedout: { label: 'Zeit bis zum Ende', group: 'Am Boden', unit: 's', hint: 'So lange liegt ein Held, bevor er ausscheidet' }, reviveHp: { label: 'Leben danach', group: 'Am Boden', share: true, hint: 'Anteil des höchsten Lebens nach dem Aufhelfen' },
  sprintCost: { label: 'Rennen kostet', group: 'Rennen', unit: '/s', hint: 'Ausdauer je Sekunde' }, sprintSpeed: { label: 'Tempo', group: 'Rennen', unit: '×', hint: 'Faktor auf das Lauftempo' },
  spread: { label: 'Schwankung des Schadens', group: 'Grenzen', share: true, hint: 'Um so viel weicht ein Treffer nach oben und unten ab' }, maxCrit: { label: 'Kritische Chance höchstens', group: 'Grenzen', share: true, hint: 'Mehr zählt nicht' }, maxHaste: { label: 'Angriffstempo höchstens', group: 'Grenzen', unit: '×', hint: 'Mehr zählt nicht' }, maxCdr: { label: 'Abklingzeit kürzer höchstens', group: 'Grenzen', share: true, hint: 'Mehr zählt nicht' },
};
