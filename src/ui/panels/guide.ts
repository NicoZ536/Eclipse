import { knownRegions } from '../../meta/aside';
import type { BuildingId, Element, ResourceId } from '../../contracts/ids';
import { BUILDING_IDS, ELEMENTS, RARITIES, RARITY_COLOR, RARITY_NAME, REGION_RESOURCE, RESOURCE_IDS, RESOURCE_NAME, type RegionId } from '../../contracts/ids';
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
import { folio, type Page, type PageDef } from './settings/folio';
import { btn } from '../core/widgets';
import { vignetteSvg } from './buildings/vignettes';
import { campBack } from './stations/art/camp';
import { chapelBack } from './stations/art/chapel';
import { plateImg } from './stations/art/etch';
import { libraryBack } from './stations/art/library';
import { stallBack } from './stations/art/stall';
import { yardBack } from './stations/art/yard';
import { portrait } from './stations/portrait';

type Device = 'touch' | 'mouse' | 'gamepad';
const deviceOf = (ui: Ui): Device => ui.input.device ?? (ui.input.touch ? 'touch' : 'mouse');

// ---- Bausteine einer Seite
type Art = readonly [back: string, make: () => string, who: string, /** ganze Figur statt Brustbild */ whole?: boolean];
/** Kopfbild je Kapitel: der Ort, um den es geht, und wer davon erzählt */
const SCENE: Record<string, Art> = { journey: ['camp-back', campBack, 'npc_veyra'], controls: ['yard-back', yardBack, 'npc_talla'], defence: ['yard-back', yardBack, 'c_guardian', true], elements: ['lib-back', libraryBack, 'c_arcanist', true], status: ['chapel-back', chapelBack, 'c_healer', true], supplies: ['stall-back', stallBack, 'npc_corvin'], haven: ['camp-back', campBack, 'npc_brannoc'], return: ['chapel-back', chapelBack, 'npc_maera'] };
const page = (id: string, title: string, lead: string, ...body: Child[]): Page => { const [back, make, who, whole] = SCENE[id]!; return { el: h('article.guide-page', h('header.guide-scene', plateImg(back, make), portrait(who, whole ? 'whole' : ''), h('div.guide-lead', h('h3', title), h('p', lead))), body) }; };
const part = (title: string, ...body: Child[]) => h('section', h('h4', title), body);
/** Zahl und Einheit bleiben in einer Zeile. */ const firm = (c: Child): Child => (typeof c === 'string' ? nbsp(c) : Array.isArray(c) ? c.map(firm) : c);
const entry = (glyph: string, title: string, text: Child, o: { element?: Element; coin?: boolean; aside?: Child; cls?: string } = {}) =>
  h('div.guide-entry', { class: o.cls, style: o.element ? `--c:${ELEMENT_COLOR[o.element]}` : undefined }, h(o.coin ? 'span.boon-coin' : 'span.guide-sign', engraved(glyph, o.element)), h('div', h('b', title, o.aside), h('p', firm(text))));
const grid = (...items: Child[]) => h('div.guide-grid', items);

function journeyPage(ui: Ui): Page {
  const open = ui.app.profile.story.unlockedRegions, steps: [string, string, string][] = [
    ['campfire', 'Sprich mit Reesa am Portal', 'Sie sagt dir, wohin es als Nächstes geht. Im Hof kannst du auch schmieden, üben und deinen Begleiter wählen.'], ['portal', 'Geh durch das Portal', 'Von Gebiet und Schwierigkeit hängen Gegner und Beute ab.'],
    ['map', 'Such den Boss des Gebiets', 'In geräumten Orten bekommst du Segen, Truhen und Geheimnisse. Ein Zeiger weist dir die Richtung.'], ['skull', 'Besiege den Boss', 'Er hat einen Splitter der Sonne. Danach öffnet sich das nächste Gebiet, bei manchen Bossen auch eine neue Schwierigkeit.']];
  return page('journey', 'Deine Reise', 'Fürst Karhaz hat die Sonne an seine Zitadelle gekettet. Hol dir von vier Bossen je einen Splitter der Sonne. Damit öffnest du die Zitadelle und befreist sie.', h('ol.guide-steps', steps.map(([g, t, d], i) => h('li', h('span.guide-sign', engraved(g)), h('div', h('b', `${i + 1}. ${t}`), h('p', d))))),
    part('Die Gebiete', h('div.guide-lands', knownRegions(ui.app.profile).map((id) => { const r = Regions.find(id); return r ? h('div.guide-land', open.includes(id) ? { html: vignetteSvg(id) } : { class: 'sealed' }, open.includes(id) ? null : icon('lock'), h('b', r.name), h('small', open.includes(id) ? `ab Level ${r.level}` : 'versiegelt')) : null; }))));
}

const KEY_LINES: [ActionId[], string][] = [[['up', 'left', 'down', 'right'], 'Bewegen'], [['attack'], 'Angriff, mehrmals drücken für die Kette'], [['heavy'], 'Schwerer Angriff, bricht die Haltung'], [['dodge'], 'Ausweichen'], [['guard'], 'Blocken, im letzten Moment parieren'], [['ability1', 'ability2', 'ability3', 'ability4'], 'Fähigkeiten'], [['ultimate'], 'Ultimative Fähigkeit'],
  [['interact'], 'Interagieren, Gefährten aufrichten'], [['potion'], 'Heiltrank'], [['special'], 'Spezialgegenstand'], [['sprint'], 'Sprinten'], [['lockTarget'], 'Ziel festlegen'], [['ping'], 'Stelle für die anderen markieren'], [['inventory', 'character', 'map'], 'Gepäck, Charakter, Karte'], [['menu'], 'Rast'], [['friends', 'chat', 'quickchat'], 'Freunde, Chat, Schnellchat']];
const touchLines = (repeat: boolean, mirrored: boolean, classic: boolean): [string, string, string][] => [['touch', mirrored ? 'Rechter Daumen' : 'Linker Daumen', `Setz ihn irgendwo auf der ${mirrored ? 'rechten' : 'linken'} Seite auf und zieh, um zu laufen. Zieh ihn weiter hinaus, um zu sprinten.`], ['physical', 'Angriff', !classic ? `Zieh den Knopf in eine Richtung und lass los. Der Boden zeigt, was du triffst. Tippst du nur, zielt das Spiel für dich. ${repeat ? 'Halte den Knopf oder zieh weiter, um dauernd anzugreifen.' : 'Zieh weit hinaus und halte, um dauernd anzugreifen.'}`
    : repeat ? 'Halte den Knopf, um dauernd anzugreifen. Wisch vom Knopf weg für einen schweren Angriff.' : 'Tippe für die Angriffskette. Halte für einen schweren Angriff.'], ...(classic ? [] : [['target', 'Schwerer Angriff', repeat ? 'Zieh den Knopf weit hinaus und halte ihn dort, bis der Ring voll ist. Dann lass los.' : 'Halte den Knopf still, bis der Ring voll ist. Dann zieh in eine Richtung oder lass gleich los.'] as [string, string, string]]), ['star', 'Fähigkeiten', 'Tippe, und das Spiel zielt für dich. Zieh, um selbst zu zielen. Zurück zur Mitte bricht ab.'],
  ['dodge', 'Ausweichen und Blocken', 'Du weichst in Laufrichtung aus. Du blockst, solange dein Finger auf dem Knopf bleibt.'], ['hand', 'Aktionsschild', 'Es erscheint, sobald etwas in Reichweite ist. Halte es, um einen Gefährten aufzurichten.'], ['eye', 'Zwei Finger', 'Auseinanderziehen holt die Kamera näher, Zusammenschieben rückt sie weiter weg.'],
  ['mark', 'Ziel festlegen', 'Tippe einen Gegner an, dann gelten deine Angriffe ihm. Ein Tipp ins Leere löst das Ziel.'], ['ping', 'Stelle markieren', 'Halte den Finger auf eine freie Stelle neben Stick und Tasten. Die anderen sehen dann deine Markierung.']];
function controlsPage(ui: Ui): Page {
  const d = deviceOf(ui), keys = ui.app.settings.keys;
  const body = d === 'touch' ? grid(touchLines(ui.app.settings.touch.attackHold === 'repeat', ui.app.settings.touch.mirrored, ui.app.settings.touch.attackAim === 'classic').map(([g, t, x]) => entry(g, t, x)))
    : h('dl.guide-keys', d === 'gamepad' ? GAMEPAD_HELP.map((g) => h('div', h('dt', h('kbd', g.button)), h('dd', g.text))) : KEY_LINES.map(([a, t]) => h('div', h('dt', a.map((k) => h('kbd', longKey(keys[k])))), h('dd', t))));
  return page('controls', 'Steuerung', { touch: 'So spielst du mit den Daumen.', mouse: 'Deine Belegung für Tastatur und Maus.', gamepad: 'Deine Belegung für das Gamepad.' }[d], body, h('div.guide-more', h('button.btn.quiet', { type: 'button', onclick: () => { ui.click(); ui.open('settings', d === 'touch' ? 'touch' : 'keys'); } }, icon('gear'), h('span', d === 'touch' ? 'Tasten anordnen' : 'Belegung ändern'))));
}

/** Warnfläche am Boden, wie sie im Kampf erscheint: schraffiert, mit heller Kante, von innen gefüllt. */
const HATCH = Array.from({ length: 13 }, (_, i) => `M${i * 7 - 34} 44l44-44`).join(''), CROSS = Array.from({ length: 13 }, (_, i) => `M${i * 7 - 34} 0l44 44`).join('');
const warning = (cls: string) => h('span.guide-warn', { class: cls, html: `<svg viewBox="0 0 60 44" aria-hidden="true"><clipPath id="warn-${cls}"><ellipse cx="30" cy="22" rx="27" ry="17"/></clipPath><path class="ha" clip-path="url(#warn-${cls})" d="${HATCH}${cls === 'cross' ? CROSS : ''}"/><ellipse class="fill" cx="30" cy="22" rx="${cls === 'ember' ? 0 : 17}" ry="${cls === 'ember' ? 0 : 10.7}"/><ellipse cx="30" cy="22" rx="27" ry="17"/></svg>` });
const defencePage = (): Page => page('defence', 'Verteidigung', 'Wer jeden Treffer einsteckt, liegt schnell am Boden. So schützt du dich.', grid(
  entry('dodge', 'Ausweichen', 'Beim Ausweichen kann dich nichts treffen, erst am Ende bist du wieder verwundbar. Weichst du sofort noch einmal aus, hält der Schutz nur halb so lang. Ausweichen kostet Ausdauer.'), entry('fortify', 'Blocken', 'Von vorn blockst du je nach Waffe die Hälfte bis neun Zehntel des Schadens. Das kostet Ausdauer, und wenn sie aufgebraucht ist, taumelst du.'),
  entry('invulnerable', 'Parieren', 'Hebe die Deckung erst im letzten Moment. Dann erleidest du keinen Schaden und schwächst die Haltung des Angreifers. Bis zur nächsten Parade musst du kurz warten.'), entry('stun', 'Haltung brechen', 'Schwere Treffer schwächen die Haltung eines Gegners. Wenn sie bricht, taumelt er und kann sich nicht wehren.')),
part('Achte auf den Boden', h('div.guide-warns', h('div', warning('red'), h('p', h('b', 'Rote Fläche'), 'Sie füllt sich, bis der Angriff trifft. Sei draußen, bevor sie voll ist, oder blocke den Angriff.')), h('div', warning('cross'), h('p', h('b', 'Kreuzweise schraffiert'), 'Diesen Angriff kannst du nicht blocken. Dasselbe gilt für alles, was aus dem Boden oder von oben kommt, etwa Dornen und Pfeilregen.')), h('div', warning('ember'), h('p', h('b', 'Glühender Boden'), 'Du erleidest Schaden, solange du darin stehst. Geh außen herum.')))));

/** Zustand am Ziel + Auslöser → Folge; aus der Registry gelesen. */
function synergyRecipe(s: SynergyDef): Child {
  const from = [...(s.setup.status ?? []).map((id) => Statuses.find(id)?.name ?? id)].join(' oder '), by = [...(s.trigger.element ?? []).map((e) => ELEMENT_NAME[e]), s.trigger.heavy ? 'schwerer Treffer' : null].filter(Boolean).join(', ');
  return from && by ? h('em', `${from} + ${by}`) : null;
}
const ELEMENT_TEXT: Record<Element, string> = { physical: 'Wirkt gegen fast alles, wird aber durch Rüstung verringert.', fire: 'Setzt Gegner in Brand, sodass sie weiter Schaden erleiden.', ice: 'Kühlt Gegner aus, bis sie gefrieren.', lightning: 'Springt von elektrisierten oder durchnässten Gegnern auf andere über.', shadow: 'Schwächt, markiert und verflucht Gegner.', arcane: 'Reine Magie. Überlädt Gegner, die ein Gefährte elektrisiert hat.', poison: 'Sammelt sich im Gegner und wirkt lange nach.', spirit: 'Heilt, bindet Seelen und ruft Tote herbei.' };
function elementsPage(): Page {
  const all = Synergies.all();
  return page('elements', 'Elemente und Synergien', 'Triff einen Gegner mit zwei Elementen, und sie verstärken sich gegenseitig.', h('div.guide-grid.tight', ELEMENTS.map((e) => entry(e, ELEMENT_NAME[e], ELEMENT_TEXT[e], { element: e, coin: true }))),
    part('Synergien', all.length ? grid(all.map((s) => entry(s.icon || s.id, s.name, [synergyRecipe(s), s.desc], { element: s.element, coin: true, aside: s.coop ? h('small', ' braucht zwei Helden') : null }))) : h('p.dim', 'Belege einen Gegner mit einem Zustand und triff ihn dann mit einem anderen Element. Beides können auch Mitspieler und Begleiter übernehmen.')));
}
/** Zustände, die nur in einem Nebengebiet vorkommen */
export const STATUS_HOME: Readonly<Record<string, RegionId>> = { cold: 'frostcrown', warm: 'frostcrown', heat: 'lightsands', dazzled: 'lightsands', aboard: 'mistsea', loud: 'undercity', daylit: 'morningland', sunstruck: 'morningland', shaded: 'morningland' };
function statusPage(ui: Ui): Page {
  const known = knownRegions(ui.app.profile), all = Statuses.all().filter((s) => !STATUS_HOME[s.id] || known.includes(STATUS_HOME[s.id]!)), list = (good: boolean) => h('div.guide-grid.tight', all.filter((s) => s.good === good).map((s) => entry(s.icon || s.id, s.name, s.desc, { element: s.element, coin: true, aside: s.maxStacks > 1 ? h('small.once', `bis ${s.maxStacks}-fach`) : null })));
  return page('status', 'Zustände', 'Du siehst sie als kleine Zeichen über Gegnern und neben deiner Lebensleiste.', part('Nachteile', list(false)), part('Vorteile', list(true)), part('Gut zu wissen', h('p', firm('Betäuben, Festsetzen, Verstummen und Herausfordern wirken nicht auf Bosse und Zwischengegner. Statt einzufrieren werden sie nur unterkühlt. Vorteile, mit denen du mehr Schaden verursachst, gelten für deine Treffer, nicht für Schaden über Zeit.'))));
}

const COMMON_TEXT: Partial<Record<ResourceId, string>> = { gold: 'Gibt es überall. Damit bezahlst du Schmied, Händler und Ausbau.', essence: 'Von Elitegegnern, Bossen und aus Truhen, manchmal auch anderswo. Für Archiv, Heiligtum und Schmiede.', shards: 'Selten, von Bossen, Elitegegnern und aus guten Truhen. Für die höchsten Stufen.' };
function suppliesPage(ui: Ui): Page {
  const homes = resourceHomes(ui.app.profile);
  return page('supplies', 'Vorräte', 'Vorräte gehören allen deinen Wanderern gemeinsam.', grid(RESOURCE_IDS.filter((k) => COMMON_TEXT[k] || homes.has(k)).map((k) => entry(k, RESOURCE_NAME[k], COMMON_TEXT[k] ?? `Aus: ${homes.get(k)!.join(', ')}. Auch beim Zerlegen seltener Gegenstände. Für Ausbau und hohe Schmiedestufen.`, { cls: 'res-' + k, aside: h('small', ` ${new Intl.NumberFormat('de-DE').format(ui.app.profile.resources[k])} im Lager`) }))),
    part('Zeichen der Seltenheit', h('ul.guide-rarity', RARITIES.map((r) => h('li', { style: `--r:${RARITY_COLOR[r]}` }, h('span.cell', rarityMark(r)), h('span', RARITY_NAME[r])))), h('p', 'Das Zeichen sitzt am oberen Rand eines Gegenstands. Ein grüner Pfeil bedeutet, dass er dich stärker oder zäher macht als das, was du trägst. Eine goldene Sonne bedeutet, dass besondere Wirkungen oder Prägungen den Ausschlag geben können. Das musst du selbst abwägen. Funde kannst du schon auf der Expedition anlegen.')),
    part('Prägungen', h('p', 'Ab „Ungewöhnlich“ trägt ein Gegenstand neben seinen Zahlenwerten auch Prägungen. Das sind besondere Eigenschaften, die im Kampf oder unterwegs etwas auslösen. Je seltener der Gegenstand, desto mehr sind es und desto höher ist ihre Stufe, von I bis V. Einige gibt es erst ab „Episch“ oder „Legendär“.'), h('p', 'Ein seltener Fund kann deshalb nützlicher sein als einer mit höheren Zahlen. Gleiche Prägungen auf mehreren Gegenständen zählen zusammen, bis zu einer Obergrenze. In der Schmiede kannst du sie verstärken und ersetzen.')));
}
const BUILDING_TEXT: Record<BuildingId, string> = { smithy: 'Ausrüstung verstärken, herstellen und zerlegen.', archive: 'Fähigkeiten erlernen, Funde und Geschichte nachlesen.', sanctuary: 'Dauerhafte Verbesserungen für diesen Spielstand.', market: 'Kaufen, verkaufen, Angebot erneuern.', training: 'Begleiter wählen, Punkte zurücksetzen, üben.', portal: 'Gebiet und Schwierigkeit wählen.' };
const havenPage = (ui: Ui): Page => page('haven', 'Die Letzte Glut', 'Deine Zuflucht kannst du Stufe für Stufe ausbauen. Jeder Ausbau bleibt für immer.', grid(BUILDING_IDS.map((id) => { const b = buildingInfo(ui.app.profile, id); return entry(id, b.name, [BUILDING_TEXT[id], h('em', b.next ? nbsp(`Nächste Stufe: ${b.next}`) : 'Vollständig ausgebaut.')], { aside: h('small', ` Stufe ${b.level} von ${b.max}`) }); })));

function returnPage(ui: Ui): Page {
  const pct = (rooms: number) => `${Math.round(keepShare(ui.app.profile, { cleared: Array.from({ length: rooms }, (_, i) => i) }) * 100)} %`;
  return page('return', 'Fallen und Zurückkehren', 'Wenn du stirbst, wachst du am Feuer wieder auf. Der Splitter der Sonne darin holt dich zurück.', grid(
    entry('soulbind', 'Am Boden', nbsp(`Wenn du am Boden liegst, kann dich ein Mitspieler oder dein Begleiter aufrichten. Dafür bleiben ${BLEEDOUT} Sekunden. Solange jemand hilft, läuft die Zeit nicht weiter.`)), entry('skull', 'Niederlage', 'Wenn niemand mehr helfen kann, endet die Expedition. Erfahrung und Freischaltungen behältst du immer.'),
    entry('bag', 'Was du rettest', `Derzeit zwischen ${pct(0)} und ${pct(99)} der Vorräte, je nachdem, wie weit du kommst. Deine Funde behältst du alle.`), entry('trophy', 'Sieg', 'Du behältst alles und bekommst einen Aufschlag. Der erste Sieg über einen Boss bringt besondere Beute. Auf dem höchsten Level sammelst du mit Erfahrung Nachglut, und jede volle Leiste bringt dir Vorräte.')),
  part('Gemeinsam', grid(entry('duo', 'Freunde einladen', 'Öffne im Spiel „Freunde“ und wähle „Einladen“. Wer noch kein Freund ist, bekommt einen Link von dir. Bis zu vier Spieler gehören zu einer Gruppe, gleiche Klassen sind erlaubt.'), entry('portal', 'Aufbrechen', 'Wer am Portal aufbricht, wählt Ziel und Schwierigkeit. Die anderen werden gefragt, ob sie mitkommen.'),
    entry('flag', 'Später dazukommen', 'Auch mitten in einer Mission. Es geht hinein, sobald keine Gegner mehr in Sicht sind. Nach dem Sieg über den Boss kommt niemand mehr dazu.'), entry('skull', 'Stärkere Gegner', 'Je mehr ihr seid, desto zäher und zahlreicher werden sie. Beute, Level und Geschichte behält jeder für sich.'),
    entry('campfire', 'In der Zuflucht', 'Dort begegnest du anderen Spielern. Geh zu jemandem hin, dann kannst du ihn einladen, als Freund hinzufügen oder ihm schreiben. Jeder sieht dabei seine eigene Zuflucht.'), entry('clock', 'Pausen und Abbrüche', 'Solange ihr zusammen spielt, läuft die Welt auch während der Rast weiter. Bricht eine Verbindung ab, bleibt der Platz eine Weile frei.'))));
}

/** „Wegweiser“: kurzes, bebildertes Nachschlagewerk. Inhalte stammen aus den Registries, soweit es dort etwas gibt. */
/** Rohstoff → alle bekannten Gebiete, aus denen er kommt; Leerenkerne haben zwei */
export function resourceHomes(p: Parameters<typeof knownRegions>[0]): Map<ResourceId, string[]> {
  const homes = new Map<ResourceId, string[]>(); for (const r of knownRegions(p)) { const k = REGION_RESOURCE[r as keyof typeof REGION_RESOURCE], name = Regions.find(r)?.name; if (name) homes.set(k, [...(homes.get(k) ?? []), name]); } return homes;
}
export function guidePanel(ui: Ui, arg?: string): View {
  const turn = (d: PageDef, next?: PageDef): PageDef => (next ? { ...d, make: (u) => { const p = d.make(u); p.el.append(h('footer.guide-turn', btn(ui, `Weiter: ${next.label}`, () => v.el.querySelector<HTMLElement>(`[data-fk="page-${next.id}"]`)?.click(), { cls: 'quiet', fk: 'turn', sound: false }))); return p; } } : d);
  const pages: PageDef[] = [
    { id: 'journey', label: 'Reise', icon: 'flag', make: journeyPage }, { id: 'controls', label: 'Steuerung', icon: deviceOf(ui) === 'touch' ? 'touch' : 'keyboard', make: controlsPage }, { id: 'defence', label: 'Verteidigung', icon: 'fortify', make: defencePage },
    { id: 'elements', label: 'Synergien', icon: 'arcane', make: elementsPage }, { id: 'status', label: 'Zustände', icon: 'burn', make: statusPage }, { id: 'supplies', label: 'Vorräte', icon: 'gold', make: suppliesPage }, { id: 'haven', label: 'Zuflucht', icon: 'campfire', make: havenPage }, { id: 'return', label: 'Rückkehr', icon: 'skull', make: returnPage } ];
  const v: View = folio(ui, { title: 'Wegweiser', icon: 'book', cls: 'guide', reading: true, start: arg, pages: pages.map((d, i) => turn(d, pages[i + 1])) }); v.el.querySelector('.folio-host')?.classList.add('paper'); return v;
}
