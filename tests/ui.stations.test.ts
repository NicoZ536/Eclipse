/** Menüs mit allen acht Etappen: je gefundenem Fehler ein Test. Bericht: docs/befunde/menues-etappen.md */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { linkFlag } from '../src/data/hunts/captains';
import { CAPTAIN_IDS } from '../src/contracts/ids';
import { boardList } from '../src/meta/actions';
import { mapFit, mapLeast } from '../src/ui/hud/logic';
import { boardWord } from '../src/ui/panels/buildings/jorid';
import { PLACES, TALL, WIDE } from '../src/ui/panels/buildings/realm';
import { portraitUrl } from '../src/ui/panels/stations/portrait';
import { hero } from './meta.helpers';

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'dev' ? [] : walk(join(dir, e.name))) : [join(dir, e.name)]));
const files = walk('src/ui'), read = (name: string) => readFileSync(files.find((f) => f.endsWith(name))!, 'utf8');
/** alle Regeln, deren Selektor genau so in der Datei steht */
const rule = (file: string, selector: string) => read(file).split('}').filter((r) => r.split('{').at(-2)?.trim().split('*/').pop()!.trim() === selector).map((r) => r.split('{').at(-1)).join(';');

describe('Gestaltung', () => {
  /** Merkmale ohne eigenes Aussehen, etwa für Tests oder Vorleser */
  const PLAIN = ['acc-page', 'acc-fail', 'ob-d', 'keys', 'rq-why', 't-next', 'dn-text', 'hud-fate', 'bl-costtip', 'pl-own', 'pl-gear', 's-available', 'by-trait', 'trait-brief', 'rm-diff', 'result-place', 'soc-tail', 'soc-wait'];
  it('kennt jede Klasse, die ein Fenster vergibt: Die Auftragsliste hatte beim Umbau der Stationen ihre Regeln verloren', () => {
    const known = new Set(files.filter((f) => f.endsWith('.css')).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]!))), lost = new Set<string>();
    for (const f of files.filter((x) => x.endsWith('.ts'))) for (const m of readFileSync(f, 'utf8').matchAll(/\bh(?:<\w+>)?\('[a-z0-9]*((?:\.[\w-]+)+)'/g)) for (const c of m[1]!.slice(1).split('.')) if (!known.has(c) && !PLAIN.includes(c)) lost.add(`${c} (${f})`);
    expect([...lost]).toEqual([]);
  });
});

describe('Jagdbrett und Hafen auf der gemeinsamen Bühne', () => {
  it('nutzen Bühne, Liste und Blatt wie die übrigen Stationen', () => { for (const f of ['panels/board.ts', 'panels/harbor.ts']) { const s = read(f); expect(s).toContain('stationView('); expect(s).toContain('sheetHead('); expect(s).toContain('listRow('); expect(s).not.toContain('solo-keeper'); } });
  it('der Hafen hat keine Reiter: hochkant steht dann „Schließen“ in der Leiste', () => { expect(read('stations/stage.ts')).toContain('id || list.length > 1 ? head : undefined'); });
  it('haben ein Bildnis für Jorid, Swantje und Onno', () => { for (const id of ['npc_guest_lodge', 'npc_swantje', 'npc_onno']) expect(portraitUrl(id), id).toBeTruthy(); });
  it('Jorid spricht über das, was am Brett hängt', () => {
    const { p } = hero(), say = () => boardWord(boardList(p)), fresh = say(); p.story.flags[linkFlag(CAPTAIN_IDS[0]!)] = 1 as never; const later = say(); expect(later).not.toBe(fresh);
    p.story.board = { hunt: CAPTAIN_IDS[1]! }; const def = boardList(p).hunts[1]!.def; expect(say()).toContain(def.name.split(',')[0]); for (const id of CAPTAIN_IDS) p.story.flags[linkFlag(id)] = 1 as never; expect(say()).toContain('Elf');
  });
});

describe('Reisekarte', () => {
  it('lässt unter dem südlichsten Ort Platz für Namen und Stufe, auch auf dem Tablet', () => { for (const l of [WIDE, TALL]) for (const r of PLACES) if (r !== 'hub') expect(l.h - l.places[r].y, `${r}, ${l.w}`).toBeGreaterThanOrEqual(l === WIDE ? 108 : 86); });
  it('setzt „Als Nächstes“ über den Namen, statt ihn auf den Nachbarn zu schieben', () => { expect(read('portal.css')).toMatch(/\.rm-tag em\{[^}]*position:absolute[^}]*bottom:calc\(100%/); });
  it('gibt der Schwierigkeit auf jedem Gerät mit Finger 44 Punkte Höhe', () => { expect(rule('portal.css', '.touch .rm-grades button')).toContain('min-height:44px'); });
  it('rückt den gewählten Ort samt Namen ins Bild', () => { expect(rule('portal.css', '.rm-spot')).toMatch(/scroll-margin:calc\(var\(--fit\)\*-\.1\) 3\.2rem/); });
  it('macht für lange Rohstoffe Platz, statt sie über den Rand laufen zu lassen', () => { expect(rule('portal.css', '.rm-facts li')).toContain('grid-template-columns:1.6rem minmax(0,1fr)'); });
});

describe('Gebietskarte', () => {
  it('zoomt weit genug heraus, dass die äußersten Ortsnamen quer auf dem Telefon ins Bild passen', () => {
    const b = { u0: -60, v0: -50, u1: 60, v1: 50 }, w = 560, h = 300, rem = 16, names = [{ u: 0, v: b.v0, w: rem * 2, h: rem * 2.2 }, { u: 0, v: b.v1, w: rem * 2, h: rem * 2.2 }], f = mapFit(b, names, w, h, 7, mapLeast(b, w, h, rem), 7), y = (v: number) => h / 2 + (v - f.v) * f.k;
    expect(y(b.v0) - rem * 2.15).toBeGreaterThanOrEqual(0); expect(y(b.v1) + rem * 2.15).toBeLessThanOrEqual(h);
  });
  it('misst Schilder am Bild und hält sie vom Auftragszeichen fern', () => { const s = read('panels/map.ts'); expect(s).toContain('p.label.offsetWidth'); expect(s).toMatch(/if \(run\.goal\) \{ const p = at\(run\.goal\.x, run\.goal\.z\); taken\.push/); });
  it('legt keinen Namen unter Auftragszettel, Legende oder Tasten', () => { expect(read('panels/map.ts')).toContain('for (const e of [task, signs, tools])'); });
  it('nutzt auf dem hochkanten Tablet die ganze Höhe und öffnet die Legende dort nicht von allein', () => { expect(rule('map.css', '.port:not(.phone) .map-window')).toContain('76rem'); expect(read('panels/map.ts')).toContain('const roomy = !ui.phone && !ui.portrait'); });
  it('klappt den Auftrag auf jedem Gerät mit Finger über 44 Punkte', () => { expect(rule('map.css', '.touch .map-fold')).toContain('width:44px;height:44px'); });
  it('lässt der Legende nur, was der Auftragszettel frei lässt', () => { expect(rule('map.css', '.map-signs')).toContain('var(--task'); expect(read('panels/map.ts')).toContain("'--task'"); });
});

describe('Große Schrift', () => {
  const css = read('stations.css');
  it('bricht die Tasten am Altar um, statt „Tauschen“ in die Liste zu schieben', () => { expect(css).toContain('.phone.land .st-fixed .alms-act{flex-wrap:wrap}'); expect(css).not.toMatch(/\.phone \.alms-act\{flex-wrap:nowrap/); });
  it('zeigt in Archiv und Schmiede alle Reiter: Der Vorrat weicht, er steht ohnehin bei den Kosten', () => { expect(css).toContain('.phone.land :is(.st-archive,.st-smithy) .bl-purse{display:none!important}'); expect(css).toContain('#ui:not(.phone) :is(.st-archive,.st-smithy) .bl-purse'); });
  it('lässt Ziele nie breiter werden als ihre Spalte', () => { expect(read('panels.css')).toMatch(/\.quests\{[^}]*minmax\(min\(\d+rem,100%\),1fr\)/); });
  it('trennt lange Namen im Bestiarium, statt sie unter „Schließen“ zu schieben', () => { expect(rule('stations.css', '.lib-intro h3')).toContain('overflow-wrap:anywhere'); });
  it('begrenzt auch Stufe und Lager auf der Reisekarte mit der Kartengröße', () => { for (const s of ['.rm-tag small', '.rm-home']) expect(rule('portal.css', s)).toContain('var(--fit)'); });
  it('räumt auf dem Tablet Platz für die Reiter von Gepäck und Jagdbrett frei', () => { expect(read('bag.css')).toContain('@container (max-width:38rem){#ui:not(.phone) .hv.tabbed :is(.window-title,.bl-purse){display:none!important}}'); expect(css).toContain('#ui:not(.phone) .hb-links .bl-pips'); });
  it('bricht die Zeile unter dem Werkstück auf dem Tablet um', () => { expect(read('forge.css')).toContain('#ui:not(.phone) .fo-title :is(h3,p){white-space:normal}'); });
  it('hält „Die Unterstadt von Valtheris“ hochkant im Kopf der Karte und die Arten der Ziele über 44 Punkte', () => { expect(rule('map.css', '.phone.port .map-window .window-title h2')).toContain('4.3vw'); expect(rule('panels.css', '.touch :where(.hv) .cats button')).toContain('min-height:44px'); });
  it('zeigt auf dem Tablet alle Reiter von Archiv und Trainingsplatz', () => { expect(css).toContain('@container (max-width:38rem){#ui:not(.phone) .station .tab{padding-inline:.35rem}#ui:not(.phone) :is(.st-archive .window-title,.st-training .bl-purse){display:none!important}}'); });
  it('setzt Swantjes Beruf unter ihren Namen, statt ihn in die Liste ragen zu lassen', () => { expect(rule('harbor.css', '#ui:not(.phone) .hf-one h3 small')).toContain('display:block'); });
  it('zeigt am PC alle Reiter des Archivs', () => { expect(css).toContain('@container (max-width:64rem){#ui:not(.phone) .st-archive .tab>.icon'); });
  it('hält „Trainingsplatz“ hochkant neben dem Vorrat', () => { expect(css).toMatch(/\.phone\.port \.st-training \.window-title h2\{font-size:min\(/); });
});
