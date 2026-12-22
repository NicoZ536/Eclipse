import type { BuildingId, Element, ResourceId } from '../../contracts/ids';
import { BUILDING_IDS, ELEMENTS, EXPEDITION_REGIONS, REGION_RESOURCE, RESOURCE_IDS, RESOURCE_NAME } from '../../contracts/ids';
import type { ActionId } from '../../contracts/meta';
import type { SynergyDef } from '../../contracts/defs';
import { GAMEPAD_HELP } from '../../input/Input';
import { buildingInfo, keepShare } from '../../meta/actions';
import { Regions, Statuses, Synergies } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { longKey } from './settings/keys';
import { ELEMENT_COLOR, ELEMENT_NAME, engraved, icon } from '../icons/icon';
import { folio, type Page } from './settings/folio';

type Device = 'touch' | 'mouse' | 'gamepad';
const deviceOf = (ui: Ui): Device => ui.input.device ?? (ui.input.touch ? 'touch' : 'mouse');

// ---- Bausteine einer Seite
const page = (title: string, lead: string, ...body: Child[]): Page => ({ el: h('article.guide-page', h('header', h('h3', title), h('p', lead)), body) });
const part = (title: string, ...body: Child[]) => h('section', h('h4', title), body);
const entry = (glyph: string, title: string, text: Child, o: { element?: Element; coin?: boolean; aside?: Child } = {}) =>
  h('div.guide-entry', { style: o.element ? `--c:${ELEMENT_COLOR[o.element]}` : undefined }, h(o.coin ? 'span.boon-coin' : 'span.guide-sign', engraved(glyph, o.element)), h('div', h('b', title, o.aside), h('p', text)));
const grid = (...items: Child[]) => h('div.guide-grid', items);

function journeyPage(ui: Ui): Page {
  const open = ui.app.profile.story.unlockedRegions, steps: [string, string, string][] = [
    ['campfire', 'Rüste dich an der Letzten Glut', 'Schmiede, lerne, übe und wähle, wer dich begleitet.'], ['portal', 'Tritt durch das Portal', 'Region und Schwierigkeit bestimmen Gegner und Beute.'],
    ['map', 'Finde den Weg zum Herzen', 'Geräumte Orte geben Segen, Truhen und Geheimnisse frei. Ein Zeiger weist dir die Richtung.'], ['skull', 'Bezwinge, was dort wartet', 'Jeder Boss öffnet die nächste Region und neue Schwierigkeiten.']];
  return page('Deine Reise', 'Die Sonne ist verschlossen. Ihr zwei seid übrig, um sie zu öffnen.', h('ol.guide-steps', steps.map(([g, t, d], i) => h('li', h('span.guide-sign', engraved(g)), h('div', h('b', `${i + 1}. ${t}`), h('p', d))))),
    part('Die fünf Lande', h('div.guide-lands', EXPEDITION_REGIONS.map((id) => { const r = Regions.find(id); return r ? h('div', { class: open.includes(id) ? '' : 'sealed' }, icon(open.includes(id) ? 'flag' : 'lock'), h('b', r.name), h('small', open.includes(id) ? `ab Level ${r.level}` : 'versiegelt')) : null; }))));
}

const KEY_LINES: [ActionId[], string][] = [[['up', 'left', 'down', 'right'], 'Bewegen'], [['attack'], 'Angriff, mehrmals für die Kette'], [['heavy'], 'Schwerer Angriff, bricht die Haltung'], [['dodge'], 'Ausweichen'], [['guard'], 'Blocken, im letzten Moment parieren'], [['ability1', 'ability2', 'ability3', 'ability4'], 'Fähigkeiten'], [['ultimate'], 'Ultimative Fähigkeit'],
  [['interact'], 'Interagieren, Gefallene aufrichten'], [['potion'], 'Heiltrank'], [['special'], 'Spezialgegenstand'], [['sprint'], 'Sprinten'], [['lockTarget'], 'Ziel festlegen'], [['ping'], 'Stelle für den Partner markieren'], [['inventory', 'character', 'map'], 'Inventar, Charakter, Karte'], [['menu'], 'Rast']];
const touchLines = (repeat: boolean): [string, string, string][] => [['touch', 'Linker Daumen', 'Setz ihn irgendwo auf der linken Seite auf und zieh, um zu laufen. Zieh weit hinaus, um zu sprinten.'], ['physical', 'Angriff', repeat ? 'Halten greift fortwährend an. Streich vom Knopf weg, um schwer zuzuschlagen.' : 'Tippen für die Kette. Halten schlägt schwer zu.'], ['target', 'Fähigkeiten', 'Tippen zielt von selbst. Ziehen zielt genau, zurück zur Mitte bricht ab.'],
  ['dodge', 'Ausweichen und Blocken', 'Ausweichen folgt der Laufrichtung. Die Deckung hältst du, solange der Finger liegt.'], ['hand', 'Aktionsschild', 'Erscheint, sobald etwas in Reichweite ist. Halten richtet einen Gefallenen auf.'], ['eye', 'Zwei Finger', 'Auseinanderziehen holt die Kamera näher, Zusammenschieben rückt sie fort.']];
function controlsPage(ui: Ui): Page {
  const d = deviceOf(ui), keys = ui.app.settings.keys;
  const body = d === 'touch' ? grid(touchLines(ui.app.settings.touch.attackHold === 'repeat').map(([g, t, x]) => entry(g, t, x)))
    : h('dl.guide-keys', d === 'gamepad' ? GAMEPAD_HELP.map((g) => h('div', h('dt', h('kbd', g.button)), h('dd', g.text))) : KEY_LINES.map(([a, t]) => h('div', h('dt', a.map((k) => h('kbd', longKey(keys[k])))), h('dd', t))));
  return page('Steuerung', { touch: 'So liegt das Spiel in deinen Händen.', mouse: 'Deine Belegung für Tastatur und Maus.', gamepad: 'Deine Belegung für das Gamepad.' }[d], body, h('div.guide-more', h('button.btn.quiet', { type: 'button', onclick: () => { ui.click(); ui.open('settings', d === 'touch' ? 'touch' : 'keys'); } }, icon('gear'), h('span', d === 'touch' ? 'Tasten anordnen' : 'Belegung ändern'))));
}

/** Warnfläche am Boden, wie sie im Kampf erscheint: schraffiert, mit heller Kante, von innen gefüllt. */
const HATCH = Array.from({ length: 13 }, (_, i) => `M${i * 7 - 34} 44l44-44`).join('');
const warning = (cls: string) => h('span.guide-warn', { class: cls, html: `<svg viewBox="0 0 60 44" aria-hidden="true"><clipPath id="warn-${cls}"><ellipse cx="30" cy="22" rx="27" ry="17"/></clipPath><path class="ha" clip-path="url(#warn-${cls})" d="${HATCH}"/><ellipse class="fill" cx="30" cy="22" rx="${cls === 'red' ? 17 : 0}" ry="${cls === 'red' ? 10.7 : 0}"/><ellipse cx="30" cy="22" rx="27" ry="17"/></svg>` });
const defencePage = (): Page => page('Verteidigung', 'Wer jeden Hieb nimmt, fällt. Wer jeden sieht, tanzt.', grid(
  entry('dodge', 'Ausweichen', 'Während der Rolle trifft dich nichts. Sie kostet Ausdauer und folgt deiner Laufrichtung.'), entry('fortify', 'Blocken', 'Fängt den größten Teil des Schadens von vorn ab und zehrt an der Ausdauer. Ist sie leer, taumelst du. Manche schweren Hiebe durchbrechen jede Deckung.'),
  entry('invulnerable', 'Parieren', 'Hebe die Deckung im letzten Augenblick. Der Angreifer gerät ins Wanken, du nimmst keinen Schaden.'), entry('stun', 'Haltung brechen', 'Schwere Treffer zehren an der Haltung. Bricht sie, taumelt der Gegner und steht offen.')),
part('Lies den Boden', h('div.guide-warns', h('div', warning('red'), h('p', h('b', 'Rote Fläche'), 'Sie füllt sich, bis der Angriff trifft. Sei draußen, bevor sie voll ist.')), h('div', warning('ember'), h('p', h('b', 'Glühender Boden'), 'Er schadet, solange du darin stehst. Geh um ihn herum.')))));

/** Zustand am Ziel + Auslöser → Folge; aus der Registry gelesen. */
function synergyRecipe(s: SynergyDef): Child {
  const from = [...(s.setup.status ?? []).map((id) => Statuses.find(id)?.name ?? id)].join(' oder '), by = [...(s.trigger.element ?? []).map((e) => ELEMENT_NAME[e]), s.trigger.heavy ? 'schwerer Treffer' : null].filter(Boolean).join(', ');
  return from && by ? h('em', `${from} + ${by}`) : null;
}
const ELEMENT_TEXT: Record<Element, string> = { physical: 'Verlässlich gegen fast alles. Rüstung mildert ihn.', fire: 'Lässt Gegner brennen und schwelt weiter.', ice: 'Kühlt aus, bis der Gegner gefriert.', lightning: 'Springt über, vor allem auf Durchnässte.', shadow: 'Schwächt, markiert und verflucht.', arcane: 'Reine Kraft, die Schilde und Räume verzerrt.', poison: 'Sammelt sich und zehrt lange.', spirit: 'Heilt, bindet Seelen und ruft Verlorene.' };
function elementsPage(): Page {
  const all = Synergies.all();
  return page('Elemente und Synergien', 'Zwei Elemente am selben Gegner sind mehr als ihre Summe.', h('div.guide-grid.tight', ELEMENTS.map((e) => entry(e, ELEMENT_NAME[e], ELEMENT_TEXT[e], { element: e, coin: true }))),
    part('Synergien', all.length ? grid(all.map((s) => entry(s.icon || s.id, s.name, [synergyRecipe(s), s.desc], { element: s.element, coin: true, aside: s.coop ? h('small', ' zu zweit') : null }))) : h('p.dim', 'Bereite mit einem Zustand vor, löse mit einem anderen Element aus. Dein Partner oder Begleiter kann beide Hälften übernehmen.')));
}
function statusPage(): Page {
  const all = Statuses.all(), list = (good: boolean) => h('div.guide-grid.tight', all.filter((s) => s.good === good).map((s) => entry(s.icon || s.id, s.name, s.desc, { element: s.element, coin: true, aside: s.maxStacks > 1 ? h('small', ` bis ${s.maxStacks}-fach`) : null })));
  return page('Zustände', 'Sie stehen als kleine Zeichen über Gegnern und neben deiner Lebensleiste.', part('Lasten', list(false)), part('Gunst', list(true)));
}

const COMMON_TEXT: Partial<Record<ResourceId, string>> = { gold: 'Fällt überall. Zahlt Schmied, Händler und Ausbau.', essence: 'Von stärkeren Gegnern. Für Archiv, Heiligtum und Schmiede.', shards: 'Selten, von Bossen und aus Geheimnissen. Für die höchsten Stufen.' };
function suppliesPage(ui: Ui): Page {
  const homes = new Map<ResourceId, string>(EXPEDITION_REGIONS.map((r) => [REGION_RESOURCE[r as keyof typeof REGION_RESOURCE], Regions.find(r)?.name ?? '']));
  return page('Vorräte', 'Vorräte gehören allen deinen Wanderern gemeinsam.', grid(RESOURCE_IDS.map((k) => entry(k, RESOURCE_NAME[k], COMMON_TEXT[k] ?? `Nur hier: ${homes.get(k)}. Für Ausbau und hohe Schmiedestufen.`, { aside: h('small', ` ${new Intl.NumberFormat('de-DE').format(ui.app.profile.resources[k])} im Lager`) }))));
}
const BUILDING_TEXT: Record<BuildingId, string> = { smithy: 'Aufwerten, herstellen, neu würfeln, zerlegen.', archive: 'Fähigkeiten erlernen, Funde und Geschichte nachlesen.', sanctuary: 'Dauerhafte Gaben für alle Wanderer.', market: 'Kaufen, verkaufen, Angebot erneuern.', training: 'Begleiter wählen, Punkte zurücksetzen, üben.', portal: 'Region und Schwierigkeit wählen.' };
const havenPage = (ui: Ui): Page => page('Die Letzte Glut', 'Eure Zuflucht wächst mit euch. Jeder Ausbau bleibt für immer.', grid(BUILDING_IDS.map((id) => { const b = buildingInfo(ui.app.profile, id); return entry(id, b.name, [BUILDING_TEXT[id], h('em', b.next ? `Nächste Stufe: ${b.next}` : 'Vollständig ausgebaut.')], { aside: h('small', ` Stufe ${b.level} von ${b.max}`) }); })));

function returnPage(ui: Ui): Page {
  const pct = (rooms: number) => `${Math.round(keepShare(ui.app.profile, { cleared: Array.from({ length: rooms }, (_, i) => i) }) * 100)} %`;
  return page('Fallen und Zurückkehren', 'Der Tod ist hier kein Ende, nur ein Umweg.', grid(
    entry('soulbind', 'Am Boden', 'Fällst du, kann ein Gefährte oder Begleiter dich aufrichten. Bleib in seiner Nähe, die Zeit läuft.'), entry('skull', 'Niederlage', 'Liegt ihr alle am Boden, endet die Expedition. Erfahrung und Freischaltungen bleiben immer.'),
    entry('bag', 'Was du rettest', `Derzeit zwischen ${pct(0)} und ${pct(99)} der Vorräte und Funde, je nachdem, wie weit ihr kommt. Das Seltenste zuerst, mindestens ein Fund.`), entry('trophy', 'Sieg', 'Alles bleibt, dazu ein Aufschlag. Der erste Sieg über einen Boss schenkt besondere Beute.')),
  part('Gemeinsam', h('p', 'Bis zu vier Wanderer, jede Klasse nur einmal. Beute, Level und Geschichte gehören jedem selbst; Ziel und Schwierigkeit wählt die Raumleitung. Bricht die Verbindung ab, bleibt dein Platz auf einer Expedition drei Minuten frei.')));
}

/** „Wegweiser“: kurzes, bebildertes Nachschlagewerk. Inhalte stammen aus den Registries, soweit es dort etwas gibt. */
export function guidePanel(ui: Ui, arg?: string): View {
  const v = folio(ui, { title: 'Wegweiser', icon: 'book', cls: 'guide', reading: true, start: arg, pages: [
    { id: 'journey', label: 'Reise', icon: 'flag', make: journeyPage }, { id: 'controls', label: 'Steuerung', icon: deviceOf(ui) === 'touch' ? 'touch' : 'keyboard', make: controlsPage }, { id: 'defence', label: 'Verteidigung', icon: 'fortify', make: defencePage },
    { id: 'elements', label: 'Synergien', icon: 'arcane', make: elementsPage }, { id: 'status', label: 'Zustände', icon: 'burn', make: statusPage }, { id: 'supplies', label: 'Vorräte', icon: 'gold', make: suppliesPage }, { id: 'haven', label: 'Zuflucht', icon: 'campfire', make: havenPage }, { id: 'return', label: 'Rückkehr', icon: 'skull', make: returnPage } ] });
  return v;
}
