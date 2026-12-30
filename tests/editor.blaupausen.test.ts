/** Bedienung der Blaupausen im Editor: Suche in Alltagswörtern, Sätze, Vorlagen je Zweck */
import { describe, expect, it } from 'vitest';
import { ALLTAG } from '../src/editor/modules/scripting/alltag';
import { ICONS } from '../src/editor/ui/icons';
import { KINDS, TEMPLATES } from '../src/editor/modules/scripting/templates';
import { GROUP, PORT, TYPE_NAME } from '../src/editor/modules/scripting/desk';
import { matches, type PickItem } from '../src/editor/ui/picker';
import { GROUPS, NODES } from '../src/pack/scripting/nodes';
import { PORT_TYPES } from '../src/pack/shape/ports';

const items: PickItem[] = [...NODES.values()].filter((d) => d.group !== 'tree').map((d) => ({ value: d.type, label: d.title, group: GROUPS[d.group], note: d.hint, words: `${d.words ?? ''} ${ALLTAG[d.type] ?? ''}`, more: d.example }));
/** So fragt, wer noch nie programmiert hat → einer dieser Bausteine steht unter den ersten drei */
const ASKED: [string, ...string[]][] = [
  ['dem spieler etwas melden', 'hint'], ['nachricht', 'hint'], ['gegner soll erscheinen', 'spawn', 'appears'], ['tür öffnen', 'gate'], ['gegner stirbt', 'killed'], ['jemand betritt', 'enter'], ['gold geben', 'give', 'purse'], ['5 sekunden warten', 'delay', 'wait', 'timer'], ['heilen', 'heal'], ['es soll regnen', 'weather'], ['regen', 'weather'], ['licht anmachen', 'light'],
  ['musik', 'music'], ['geräusch abspielen', 'sound'], ['kamera wackeln', 'shake'], ['punkte anzeigen', 'hud_text'], ['countdown', 'hud_clock'], ['lebensbalken', 'hud_bar'], ['würfeln', 'chance', 'random', 'routes', 'dice'], ['nur einmal', 'once'], ['teleportieren', 'teleport'], ['schatz', 'chest'], ['kaufen', 'pay'], ['taste drücken', 'pressed'],
  ['wenn dann sonst', 'if'], ['merken', 'setvar', 'save_set', 'story'], ['in der nähe', 'around', 'close_by'], ['folgen', 'follow'], ['explosion', 'field', 'fx'], ['vergiften', 'status'], ['schneller machen', 'boost'], ['film', 'film'], ['zählen', 'addvar', 'count', 'number_of'], ['dauerhaft speichern', 'save_set', 'save_add', 'save_get'], ['ja nein frage', 'say'], ['fass hinstellen', 'put_thing'], ['gewinnen', 'end'], ['größer', 'grow'], ['schießen', 'shot'], ['schwarz', 'fade'],
];
describe('Blaupausen im Editor', () => {
  it('findet Bausteine in Alltagswörtern', () => { const missed = ASKED.flatMap(([q, ...want]) => { const got = matches(items, q).slice(0, 3).map((x) => x.value); return got.some((v) => want.includes(v)) ? [] : [`${q}: ${got.join(', ') || 'nichts'}`]; }); expect(missed).toEqual([]); });
  it('jedes Alltagswort gehört zu einem Baustein', () => { expect(Object.keys(ALLTAG).filter((t) => !NODES.has(t))).toEqual([]); });
  it('jeder Baustein hat Titel, Erklärung und einen Satz, der nur eigene Anschlüsse nennt', () => {
    for (const d of NODES.values()) { if (d.group === 'tree') continue; expect(d.hint?.length ?? 0, d.type).toBeGreaterThan(10); const say = d.say ?? ''; if (d.type !== 'call') expect(say, d.type).not.toBe(''); for (const [, id] of say.matchAll(/\{(\w+)\}/g)) expect(d.in.some((p) => p.id === id), `${d.type}: {${id}}`).toBe(true); }
  });
  it('Farben und Namen gibt es für jede Art und Gruppe', () => { for (const t of PORT_TYPES) { expect(PORT[t], t).toBeTruthy(); expect(TYPE_NAME[t], t).toBeTruthy(); } for (const d of NODES.values()) if (d.group !== 'tree') expect(GROUP[d.group], d.group).toBeTruthy(); });
  it('Vorlagen: jede hat einen Zweck, eine Erklärung und ein Zeichen, jeder Zweck eine Vorlage', () => { for (const t of TEMPLATES) { expect(KINDS[t.kind], t.id).toBeTruthy(); expect(ICONS[t.icon], t.icon).toBeTruthy(); expect(t.text.length).toBeGreaterThan(15); } for (const k of Object.keys(KINDS)) expect(TEMPLATES.some((t) => t.kind === k), k).toBe(true); expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length); });
});
