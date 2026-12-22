import type { BuildingId, Element, ResourceId } from '../../contracts/ids';
import { BUILDING_IDS, ELEMENTS, EXPEDITION_REGIONS, RARITIES, RARITY_COLOR, RARITY_NAME, REGION_RESOURCE, RESOURCE_IDS, RESOURCE_NAME } from '../../contracts/ids';
import type { ActionId } from '../../contracts/meta';
import type { SynergyDef } from '../../contracts/defs';
import { GAMEPAD_HELP } from '../../input/Input';
import { buildingInfo, keepShare } from '../../meta/actions';
import { BLEEDOUT } from '../../sim/combat/downed';
import { Regions, Statuses, Synergies } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { nbsp } from '../core/format';
import { rarityMark } from './hero/raritymark';
import { longKey } from './settings/keys';
import { ELEMENT_COLOR, ELEMENT_NAME, engraved, icon } from '../icons/icon';
import { folio, type Page } from './settings/folio';

type Device = 'touch' | 'mouse' | 'gamepad';
const deviceOf = (ui: Ui): Device => ui.input.device ?? (ui.input.touch ? 'touch' : 'mouse');

// ---- Bausteine einer Seite
const page = (title: string, lead: string, ...body: Child[]): Page => ({ el: h('article.guide-page', h('header', h('h3', title), h('p', lead)), body) });
const part = (title: string, ...body: Child[]) => h('section', h('h4', title), body);
/** Zahl und Einheit bleiben in einer Zeile. */ const firm = (c: Child): Child => (typeof c === 'string' ? nbsp(c) : Array.isArray(c) ? c.map(firm) : c);
const entry = (glyph: string, title: string, text: Child, o: { element?: Element; coin?: boolean; aside?: Child; cls?: string } = {}) =>
  h('div.guide-entry', { class: o.cls, style: o.element ? `--c:${ELEMENT_COLOR[o.element]}` : undefined }, h(o.coin ? 'span.boon-coin' : 'span.guide-sign', engraved(glyph, o.element)), h('div', h('b', title, o.aside), h('p', firm(text))));
const grid = (...items: Child[]) => h('div.guide-grid', items);

function journeyPage(ui: Ui): Page {
  const open = ui.app.profile.story.unlockedRegions, steps: [string, string, string][] = [
    ['campfire', 'Rüste dich an der Letzten Glut', 'Schmiede, lerne, übe und wähle, wer dich begleitet.'], ['portal', 'Tritt durch das Portal', 'Region und Schwierigkeit bestimmen Gegner und Beute.'],
    ['map', 'Finde den Weg zum Herzen', 'Geräumte Orte geben Segen, Truhen und Geheimnisse frei. Ein Zeiger weist dir die Richtung.'], ['skull', 'Bezwinge, was dort wartet', 'Jeder Boss öffnet den Weg weiter, manche geben auch eine neue Schwierigkeit frei.']];
  return page('Deine Reise', 'Die Sonne ist verschlossen. Ihr seid übrig, um sie zu öffnen.', h('ol.guide-steps', steps.map(([g, t, d], i) => h('li', h('span.guide-sign', engraved(g)), h('div', h('b', `${i + 1}. ${t}`), h('p', d))))),
    part('Die fünf Lande', h('div.guide-lands', EXPEDITION_REGIONS.map((id) => { const r = Regions.find(id); return r ? h('div', { class: open.includes(id) ? '' : 'sealed' }, icon(open.includes(id) ? 'flag' : 'lock'), h('b', r.name), h('small', open.includes(id) ? `ab Level ${r.level}` : 'versiegelt')) : null; }))));
}

const KEY_LINES: [ActionId[], string][] = [[['up', 'left', 'down', 'right'], 'Bewegen'], [['attack'], 'Angriff, mehrmals für die Kette'], [['heavy'], 'Schwerer Angriff, bricht die Haltung'], [['dodge'], 'Ausweichen'], [['guard'], 'Blocken, im letzten Moment parieren'], [['ability1', 'ability2', 'ability3', 'ability4'], 'Fähigkeiten'], [['ultimate'], 'Ultimative Fähigkeit'],
  [['interact'], 'Interagieren, Gefallene aufrichten'], [['potion'], 'Heiltrank'], [['special'], 'Spezialgegenstand'], [['sprint'], 'Sprinten'], [['lockTarget'], 'Ziel festlegen'], [['ping'], 'Stelle für die anderen markieren'], [['inventory', 'character', 'map'], 'Inventar, Charakter, Karte'], [['menu'], 'Rast']];
const touchLines = (repeat: boolean, mirrored: boolean): [string, string, string][] => [['touch', mirrored ? 'Rechter Daumen' : 'Linker Daumen', `Setz ihn irgendwo auf der ${mirrored ? 'rechten' : 'linken'} Seite auf und zieh, um zu laufen. Zieh weit hinaus, um zu sprinten.`], ['physical', 'Angriff', repeat ? 'Halten greift fortwährend an. Streich vom Knopf weg, um schwer zuzuschlagen.' : 'Tippen für die Kette. Halten schlägt schwer zu.'], ['target', 'Fähigkeiten', 'Tippen zielt von selbst. Ziehen zielt genau, zurück zur Mitte bricht ab.'],
  ['dodge', 'Ausweichen und Blocken', 'Ausweichen folgt der Laufrichtung. Die Deckung hältst du, solange der Finger liegt.'], ['hand', 'Aktionsschild', 'Erscheint, sobald etwas in Reichweite ist. Halten richtet einen Gefallenen auf.'], ['eye', 'Zwei Finger', 'Auseinanderziehen holt die Kamera näher, Zusammenschieben rückt sie fort.'],
  ['mark', 'Ziel festlegen', 'Tippe einen Gegner an: Deine Angriffe bleiben bei ihm. Ein Tipp ins Leere gibt ihn frei.'], ['ping', 'Stelle markieren', 'Halte den Finger auf einer freien Stelle neben Stick und Tasten. Die anderen sehen dein Zeichen.']];
function controlsPage(ui: Ui): Page {
  const d = deviceOf(ui), keys = ui.app.settings.keys;
  const body = d === 'touch' ? grid(touchLines(ui.app.settings.touch.attackHold === 'repeat', ui.app.settings.touch.mirrored).map(([g, t, x]) => entry(g, t, x)))
    : h('dl.guide-keys', d === 'gamepad' ? GAMEPAD_HELP.map((g) => h('div', h('dt', h('kbd', g.button)), h('dd', g.text))) : KEY_LINES.map(([a, t]) => h('div', h('dt', a.map((k) => h('kbd', longKey(keys[k])))), h('dd', t))));
  return page('Steuerung', { touch: 'So liegt das Spiel in deinen Händen.', mouse: 'Deine Belegung für Tastatur und Maus.', gamepad: 'Deine Belegung für das Gamepad.' }[d], body, h('div.guide-more', h('button.btn.quiet', { type: 'button', onclick: () => { ui.click(); ui.open('settings', d === 'touch' ? 'touch' : 'keys'); } }, icon('gear'), h('span', d === 'touch' ? 'Tasten anordnen' : 'Belegung ändern'))));
}

/** Warnfläche am Boden, wie sie im Kampf erscheint: schraffiert, mit heller Kante, von innen gefüllt. */
const HATCH = Array.from({ length: 13 }, (_, i) => `M${i * 7 - 34} 44l44-44`).join(''), CROSS = Array.from({ length: 13 }, (_, i) => `M${i * 7 - 34} 0l44 44`).join('');
const warning = (cls: string) => h('span.guide-warn', { class: cls, html: `<svg viewBox="0 0 60 44" aria-hidden="true"><clipPath id="warn-${cls}"><ellipse cx="30" cy="22" rx="27" ry="17"/></clipPath><path class="ha" clip-path="url(#warn-${cls})" d="${HATCH}${cls === 'cross' ? CROSS : ''}"/><ellipse class="fill" cx="30" cy="22" rx="${cls === 'ember' ? 0 : 17}" ry="${cls === 'ember' ? 0 : 10.7}"/><ellipse cx="30" cy="22" rx="27" ry="17"/></svg>` });
const defencePage = (): Page => page('Verteidigung', 'Wer jeden Hieb nimmt, fällt. Wer jeden sieht, tanzt.', grid(
  entry('dodge', 'Ausweichen', 'Die Rolle trägt dich durch Treffer hindurch, erst beim Aufkommen bist du wieder verwundbar. Rollst du sofort noch einmal, schützt sie nur halb so lang. Sie kostet Ausdauer.'), entry('fortify', 'Blocken', 'Fängt von vorn je nach Waffe die Hälfte bis neun Zehntel des Schadens ab und zehrt an der Ausdauer. Ist sie leer, taumelst du.'),
  entry('invulnerable', 'Parieren', 'Hebe die Deckung im letzten Augenblick. Der Angreifer gerät ins Wanken, du nimmst keinen Schaden. Danach muss die Deckung kurz ruhen.'), entry('stun', 'Haltung brechen', 'Schwere Treffer zehren an der Haltung. Bricht sie, taumelt der Gegner und steht offen.')),
part('Lies den Boden', h('div.guide-warns', h('div', warning('red'), h('p', h('b', 'Rote Fläche'), 'Sie füllt sich, bis der Angriff trifft. Sei draußen, bevor sie voll ist, oder blocke den Hieb.')), h('div', warning('cross'), h('p', h('b', 'Kreuzweise schraffiert'), 'Durchbricht jede Deckung. Auch Flächen, die auf den Boden gelegt werden, wie Kreise, Dornen und Pfeilregen, lassen sich nicht blocken.')), h('div', warning('ember'), h('p', h('b', 'Glühender Boden'), 'Er schadet, solange du darin stehst. Geh um ihn herum.')))));

/** Zustand am Ziel + Auslöser → Folge; aus der Registry gelesen. */
function synergyRecipe(s: SynergyDef): Child {
  const from = [...(s.setup.status ?? []).map((id) => Statuses.find(id)?.name ?? id)].join(' oder '), by = [...(s.trigger.element ?? []).map((e) => ELEMENT_NAME[e]), s.trigger.heavy ? 'schwerer Treffer' : null].filter(Boolean).join(', ');
  return from && by ? h('em', `${from} + ${by}`) : null;
}
const ELEMENT_TEXT: Record<Element, string> = { physical: 'Verlässlich gegen fast alles. Rüstung mildert ihn.', fire: 'Lässt Gegner brennen und schwelt weiter.', ice: 'Kühlt aus, bis der Gegner gefriert.', lightning: 'Springt über, vor allem auf Durchnässte.', shadow: 'Schwächt, markiert und verflucht.', arcane: 'Reine Kraft, die Schilde und Räume verzerrt.', poison: 'Sammelt sich und zehrt lange.', spirit: 'Heilt, bindet Seelen und ruft Verlorene.' };
function elementsPage(): Page {
  const all = Synergies.all();
  return page('Elemente und Synergien', 'Zwei Elemente am selben Gegner sind mehr als ihre Summe.', h('div.guide-grid.tight', ELEMENTS.map((e) => entry(e, ELEMENT_NAME[e], ELEMENT_TEXT[e], { element: e, coin: true }))),
    part('Synergien', all.length ? grid(all.map((s) => entry(s.icon || s.id, s.name, [synergyRecipe(s), s.desc], { element: s.element, coin: true, aside: s.coop ? h('small', ' zu zweit') : null }))) : h('p.dim', 'Bereite mit einem Zustand vor, löse mit einem anderen Element aus. Mitspieler und Begleiter können beide Hälften übernehmen.')));
}
function statusPage(): Page {
  const all = Statuses.all(), list = (good: boolean) => h('div.guide-grid.tight', all.filter((s) => s.good === good).map((s) => entry(s.icon || s.id, s.name, s.desc, { element: s.element, coin: true, aside: s.maxStacks > 1 ? h('small', ` bis ${s.maxStacks}-fach`) : null })));
  return page('Zustände', 'Sie stehen als kleine Zeichen über Gegnern und neben deiner Lebensleiste.', part('Lasten', list(false)), part('Gunst', list(true)));
}

const COMMON_TEXT: Partial<Record<ResourceId, string>> = { gold: 'Fällt überall. Zahlt Schmied, Händler und Ausbau.', essence: 'Von Elitegegnern, Bossen und aus Truhen, hin und wieder auch sonst. Für Archiv, Heiligtum und Schmiede.', shards: 'Selten: Bosse, Elitegegner und gute Truhen. Für die höchsten Stufen.' };
function suppliesPage(ui: Ui): Page {
  const homes = new Map<ResourceId, string>(EXPEDITION_REGIONS.map((r) => [REGION_RESOURCE[r as keyof typeof REGION_RESOURCE], Regions.find(r)?.name ?? '']));
  return page('Vorräte', 'Vorräte gehören allen deinen Wanderern gemeinsam.', grid(RESOURCE_IDS.map((k) => entry(k, RESOURCE_NAME[k], COMMON_TEXT[k] ?? `Aus: ${homes.get(k)}. Auch beim Zerlegen seltener Stücke. Für Ausbau und hohe Schmiedestufen.`, { cls: 'res-' + k, aside: h('small', ` ${new Intl.NumberFormat('de-DE').format(ui.app.profile.resources[k])} im Lager`) }))),
    part('Zeichen der Seltenheit', h('ul.guide-rarity', RARITIES.map((r) => h('li', { style: `--r:${RARITY_COLOR[r]}` }, h('span.cell', rarityMark(r)), h('span', RARITY_NAME[r])))), h('p', 'Das Zeichen sitzt am oberen Rand eines Gegenstands. Ein grüner Pfeil heißt: Er macht dich stärker oder zäher als das, was du trägst. Eine goldene Sonne heißt: Seine Wirkung ist besonders, wäge selbst ab. Funde kannst du noch auf der Reise anlegen.')));
}
const BUILDING_TEXT: Record<BuildingId, string> = { smithy: 'Herstellen, verstärken, umschmieden, zerlegen.', archive: 'Fähigkeiten erlernen, Funde und Geschichte nachlesen.', sanctuary: 'Dauerhafte Gaben für alle Wanderer.', market: 'Kaufen, verkaufen, Angebot erneuern.', training: 'Begleiter wählen, Punkte zurücksetzen, üben.', portal: 'Region und Schwierigkeit wählen.' };
const havenPage = (ui: Ui): Page => page('Die Letzte Glut', 'Eure Zuflucht wächst mit euch. Jeder Ausbau bleibt für immer.', grid(BUILDING_IDS.map((id) => { const b = buildingInfo(ui.app.profile, id); return entry(id, b.name, [BUILDING_TEXT[id], h('em', b.next ? nbsp(`Nächste Stufe: ${b.next}`) : 'Vollständig ausgebaut.')], { aside: h('small', ` Stufe ${b.level} von ${b.max}`) }); })));

function returnPage(ui: Ui): Page {
  const pct = (rooms: number) => `${Math.round(keepShare(ui.app.profile, { cleared: Array.from({ length: rooms }, (_, i) => i) }) * 100)} %`;
  return page('Fallen und Zurückkehren', 'Der Tod ist hier kein Ende, nur ein Umweg.', grid(
    entry('soulbind', 'Am Boden', nbsp(`Fällst du, kann ein Mitspieler oder dein Begleiter dich aufrichten. Dafür bleiben ${BLEEDOUT} Sekunden. Solange jemand hilft, steht die Zeit still.`)), entry('skull', 'Niederlage', 'Kann niemand mehr helfen, endet die Expedition. Erfahrung und Freischaltungen bleiben immer.'),
    entry('bag', 'Was du rettest', `Derzeit zwischen ${pct(0)} und ${pct(99)} der Vorräte und Funde, je nachdem, wie weit ihr kommt. Das Seltenste zuerst, mindestens ein Fund. Was du unterwegs anlegst, bleibt dir immer.`), entry('trophy', 'Sieg', 'Alles bleibt, dazu ein Aufschlag. Der erste Sieg über einen Boss schenkt besondere Beute.')),
  part('Gemeinsam', h('p', 'Bis zu vier Wanderer teilen ein Feuer, jede Klasse nur einmal. Je mehr ihr seid, desto zäher und zahlreicher werden die Gegner. Beute, Level und Geschichte gehören jedem selbst. Karte und Schwierigkeit bestimmt die Raumleitung. Solange ihr zusammen seid, hält keine Rast die Welt an. Bricht eine Verbindung ab, bleibt der Platz eine Weile frei.')));
}

/** „Wegweiser“: kurzes, bebildertes Nachschlagewerk. Inhalte stammen aus den Registries, soweit es dort etwas gibt. */
export function guidePanel(ui: Ui, arg?: string): View {
  const v = folio(ui, { title: 'Wegweiser', icon: 'book', cls: 'guide', reading: true, start: arg, pages: [
    { id: 'journey', label: 'Reise', icon: 'flag', make: journeyPage }, { id: 'controls', label: 'Steuerung', icon: deviceOf(ui) === 'touch' ? 'touch' : 'keyboard', make: controlsPage }, { id: 'defence', label: 'Verteidigung', icon: 'fortify', make: defencePage },
    { id: 'elements', label: 'Synergien', icon: 'arcane', make: elementsPage }, { id: 'status', label: 'Zustände', icon: 'burn', make: statusPage }, { id: 'supplies', label: 'Vorräte', icon: 'gold', make: suppliesPage }, { id: 'haven', label: 'Zuflucht', icon: 'campfire', make: havenPage }, { id: 'return', label: 'Rückkehr', icon: 'skull', make: returnPage } ] });
  return v;
}
