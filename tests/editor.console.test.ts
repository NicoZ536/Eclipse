import { describe, expect, it, vi } from 'vitest';
import { Commands } from '../src/editor/core/commands';
import { Logs } from '../src/editor/core/logs';
import type { Ctx } from '../src/editor/core/module';
import { SceneIndex, Selection } from '../src/editor/core/scene';
import { fillIn, lineOf, match, nearest, quote, splitCommands, spotAt, toPlain } from '../src/editor/modules/console/lines';
import { Memory, readShortcuts } from '../src/editor/modules/console/memory';
import { Shell } from '../src/editor/modules/console/shell';
import { suggest } from '../src/editor/modules/console/suggest';
import { compare } from '../src/editor/modules/console/snapshots';
import { parseLine } from '../src/editor/core/commands';

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
function make() {
  const commands = new Commands(), logs = new Logs(), scene = new SceneIndex(), selection = new Selection(), ran: unknown[][] = [];
  scene.add({ id: 'actor', list: () => [{ ref: 'actor:7', name: 'Wolf', branch: 'enemies', parent: null }], get: (r) => (r === 'actor:7' ? { ref: r, name: 'Wolf', branch: 'enemies', parent: null } : null), fields: () => [] });
  commands.add({ id: 'player.teleport', title: 'Spieler versetzen', group: 'Spieler', args: [{ name: 'x', type: 'number' }, { name: 'z', type: 'number' }], run: (...a: unknown[]) => { ran.push(a); return { a }; } }, { id: 'scene.start', title: 'Szene starten', group: 'Szene', args: [{ name: 'region', type: 'string', options: ['woods', 'sands', 'zwei Wörter'], strict: true }], run: (r: string) => { ran.push([r]); } }, { id: 'entity.destroy', title: 'Weg', group: 'Wesen', args: [{ name: 'id', type: 'integer' }], run: (id: number) => { ran.push([id]); } }, { id: 'a.fail', title: 'Fehler', group: 'x', run: () => { throw new Error('kaputt'); } });
  vi.stubGlobal('localStorage', store()); const ctx = { commands, logs, scene, selection } as unknown as Ctx, shell = new Shell(ctx); return { ctx, shell, commands, logs, selection, ran };
}

describe('Eingabe zerlegen', () => {
  it('trennt Befehle, aber nicht in Texten und Klammern', () => { expect(splitCommands('a.b(1; 2)\n# Bemerkung\nc.d "x;y"; e.f').map((p) => p.text)).toEqual(['a.b(1; 2)', 'c.d "x;y"', 'e.f']); const t = ' a.b ;  c.d'; for (const p of splitCommands(t)) expect(t.slice(p.from, p.to)).toBe(p.text); });
  it('weiß, welche Angabe gerade getippt wird', () => {
    const at = (t: string) => { const c = t.indexOf('|'); return spotAt(t.replace('|', ''), c); };
    expect(at('pla|')).toMatchObject({ kind: 'command', word: 'pla' }); expect(at('a.b(|)')).toMatchObject({ kind: 'arg', id: 'a.b', index: 0, word: '' }); expect(at('a.b(1, wo|)')).toMatchObject({ index: 1, word: 'wo' }); expect(at('a.b("x, y", |)')).toMatchObject({ index: 1 }); expect(at('a.b([1,2], 3|)')).toMatchObject({ index: 1, word: '3' });
    expect(at('a.b 1 zw|')).toMatchObject({ index: 1, word: 'zw' }); expect(at('a.b(1)|')).toBeNull(); expect(at('x.y(1); a.|')).toMatchObject({ kind: 'command', word: 'a.', from: 8 }); expect(at('a.b("offen|')).toMatchObject({ index: 0, word: 'offen' });
  });
  it('schreibt Werte so, dass sie gleich wieder gelesen werden', () => { for (const v of ['woods', 'zwei Wörter', '12', 'true', 'a"b\\c', '', 'x\ny', '@', '#1', "o'k"]) expect(parseLine(`a.b(${quote(v)})`).args).toEqual([v]); expect(lineOf('a.b', [1, 'x', undefined, undefined])).toBe('a.b(1, x)'); expect(parseLine(lineOf('a.b', [{ x: [1, 'z z'] }, null, 2])).args).toEqual([{ x: [1, 'z z'] }, null, 2]); });
  it('findet auch verstreute Buchstaben und Tippfehler', () => { expect(match('player.teleport', 'tele')).toBeGreaterThan(match('player.teleport', 'plte')); expect(match('player.teleport', 'plte')).toBeGreaterThan(0); expect(match('player.teleport', 'xyz')).toBe(0); expect(nearest('player.telport', ['scene.start', 'player.teleport'])).toEqual(['player.teleport']); expect(nearest('teleport', ['scene.start', 'player.teleport'])).toEqual(['player.teleport']); });
  it('macht aus allem begrenzte, reine Daten', () => { const a: Record<string, unknown> = { n: NaN, m: new Map([['k', new Set([1])]]), f: () => 0, u: new Uint8Array(9) }; a.self = a; const p = toPlain(a) as Record<string, unknown>; expect(p.n).toBe('NaN'); expect(p.m).toEqual({ k: [1] }); expect(p.self).toBe('(schon oben enthalten)'); expect(String(p.u)).toContain('9'); expect(() => JSON.stringify(p)).not.toThrow(); });
});
describe('Kurzbefehle und Verlauf', () => {
  it('setzt Angaben ein und meldet fehlende', () => { expect(fillIn('a.b($1, $2)', [1, 'x y'])).toBe('a.b(1, "x y")'); expect(fillIn('a.b($*)', [1, 2])).toBe('a.b(1, 2)'); expect(() => fillIn('a.b($2)', [1])).toThrow(/2\. Angabe/); expect(() => fillIn('a.b', [1])).toThrow(/keine Angaben/); });
  it('überdauert einen Neustart und hält Unbrauchbares aus', () => { const s = store(), m = new Memory(s); m.add('a'); m.add('b'); m.add('a'); m.put({ name: 'x', text: 'a.b' }); const n = new Memory(s); expect(n.past).toEqual(['b', 'a']); expect(n.shortcuts).toEqual([{ name: 'x', text: 'a.b' }]); s.setItem('eclipse-editor-konsole', '{kaputt'); expect(new Memory(s).past).toEqual([]); expect(readShortcuts([{ name: '1 x', text: 'a' }, null, { name: 'ok', text: 'a' }])).toHaveLength(1); });
});
describe('Konsole', () => {
  it('führt mehrere Befehle aus und hält beim ersten Fehler an', async () => { const { shell, ran } = make(); expect(await shell.enter('player.teleport(1, 2); a.fail; player.teleport(3, 4)')).toBe(false); expect(ran).toEqual([[1, 2]]); expect(shell.rows.map((r) => r.kind)).toEqual(['in', 'out', 'in', 'out']); expect(shell.rows[3]).toMatchObject({ level: 'error', text: 'kaputt' }); expect(shell.memory.past).toHaveLength(1); });
  it('führt nichts aus, was nicht angemeldet ist, und hilft bei Tippfehlern', async () => { const { shell, ran } = make(); expect(await shell.enter('alert(1)')).toBe(false); await shell.enter('player.telport(1, 2)'); expect(ran).toEqual([]); expect(shell.rows.at(-1)!.hints).toEqual(['player.teleport']); });
  it('kennt Kurzbefehle auch als echte Befehle und bremst Kreise', async () => { const { shell, ran, commands } = make(); shell.saveShortcut({ name: 'hin', text: 'player.teleport($1, $1)\nscene.start(woods)' }); await shell.enter('hin 5'); expect(ran).toEqual([[5, 5], ['woods']]); await commands.run('kurz.hin', [6]); expect(ran[2]).toEqual([6, 6]); shell.saveShortcut({ name: 'kreis', text: 'kreis' }); expect(await shell.enter('kreis')).toBe(false); shell.dropShortcut('hin'); expect(commands.get('kurz.hin')).toBeUndefined(); expect(() => shell.saveShortcut({ name: 'help', text: 'a.b' })).toThrow(); });
  it('setzt für @ das gewählte Objekt ein', async () => { const { shell, ran, selection } = make(); expect(await shell.enter('entity.destroy(@)')).toBe(false); selection.set('actor:7'); await shell.enter('entity.destroy(@)'); expect(ran).toEqual([[7]]); });
  it('zählt gleiche Meldungen und nimmt Bedienung als Makro auf', async () => { const { shell, logs, commands } = make(); logs.add('warn', 'Achtung', 'Spiel'); logs.add('warn', 'Achtung', 'Spiel'); expect(shell.rows).toHaveLength(1); expect(shell.rows[0]!.count).toBe(2); shell.tape = []; await commands.run('scene.start', 'zwei Wörter'); expect(shell.tape).toEqual(['scene.start("zwei Wörter")']); expect(shell.rows.at(-1)!.kind).toBe('menu'); logs.add('error', 'x', 'Spiel', 'Error: x\n    at f (a.js:1)'); expect(shell.rows.at(-1)!.stack).toContain('a.js'); });
  it('schlägt Befehle, erlaubte Werte und Objekte vor', () => { const { ctx, shell, selection } = make(), s = (t: string) => suggest(ctx, shell.memory, t, t.length)!; expect(s('tele').offers[0]).toMatchObject({ insert: 'player.teleport()', back: 1 }); expect(s('scene.start(').offers.map((o) => o.insert)).toEqual(['woods', 'sands', '"zwei Wörter"']); expect(s('scene.start(sa').offers[0]!.insert).toBe('sands'); expect(s('entity.destroy(').offers[0]).toMatchObject({ insert: '7', label: 'Wolf' }); selection.set('actor:7'); expect(s('entity.destroy(').offers[0]!.insert).toBe('@'); expect(s('player.teleport(1, ').help).toMatchObject({ index: 1 }); });
});
it('vergleicht Zustände nach Kennung, nicht nach Reihenfolge', () => { const s = (actors: object, tick: number) => ({ name: '', at: 0, place: '', tick, state: { tick, actors } }); const l = compare(s({ 1: { name: 'A', hp: 5 }, 2: { name: 'B', hp: 1 } }, 1), s({ 1: { name: 'A', hp: 3 } }, 2)); expect(l).toEqual([{ wo: 'actors.1.hp · A', vorher: 5, nachher: 3 }, { wo: 'actors.2 · B', vorher: { name: 'B', hp: 1 }, nachher: undefined }]); });
