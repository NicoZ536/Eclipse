import type { Actor } from '../../../contracts/sim';
import type { AnimClip } from '../../../contracts/ids';
import type { Command, Value } from '../../core/commands';
import { placeName } from '../../core/game';
import type { Ctx } from '../../core/module';
import { keyOf } from '../../core/scene';
import type { ValueField } from '../../core/fields';
import { same } from '../../core/diff';
import type { EntityPart } from '../entities/game';
import type { ConsolePart } from './game';
import { argText, signature } from './lines';
import type { Shell } from './shell';
import { type Snapshot, capture, compare } from './snapshots';
import type { LiveState, StateFile, StatesPart } from '../states/game';
import { bookmark, keep } from '../states/keep';

const sec = (v: number) => Math.round(v * 100) / 100;

/** Befehle, die zur Konsole selbst gehören */
export function ownCommands(ctx: Ctx, shell: Shell): Command[] {
  const { commands } = ctx;
  return [
    { id: 'console.help', title: 'Hilfe zu Befehlen', group: 'Konsole', args: [{ name: 'befehl', type: 'string', optional: true, options: () => commands.all.map((c) => c.id) }], run: (id?: string) => {
      if (!id) { const by: Record<string, string[]> = {}; for (const c of commands.all) (by[c.group] ??= []).push(`${signature(c)}  ${c.title}`); return by; }
      const c = commands.get(id), s = shell.memory.find(id); if (s) return { Kurzbefehl: s.name, Befehle: s.text.split('\n') }; if (!c) throw new Error(`Den Befehl „${id}“ gibt es nicht.`);
      return { Befehl: signature(c), Wirkung: c.title, ...(ctx.keys.of(c) ? { Taste: ctx.keys.of(c) } : {}), ...(c.args?.length ? { Angaben: Object.fromEntries(c.args.map((a) => [a.name, argText(a)])) } : {}) };
    } },
    { id: 'console.clear', title: 'Konsole leeren', group: 'Konsole', run: () => shell.clear() },
    { id: 'console.print', title: 'Text in die Konsole schreiben', group: 'Konsole', args: [{ name: 'text', type: 'string' }], run: (t: string) => { shell.log('info', t, 'Notiz'); } },
    { id: 'console.toggleMacro', title: 'Makroaufnahme beginnen oder beenden', group: 'Konsole', run: () => { if (shell.tape) { const l = shell.tape; shell.tape = null; return l; } shell.tape = []; return 'Aufnahme läuft'; } },
  ];
}

/** Eingebaute Bewegungen des Spiels an einer Figur zeigen; ohne Kennung an der gewählten, sonst am Spieler */
export function motions(ctx: Ctx) {
  const part = () => ctx.game.need().part<ConsolePart>('console'), figure = (id?: number): number => { const w = ctx.game.needWorld(), r = ctx.selection.main, chosen = r?.startsWith('actor:') ? Number(keyOf(r)) : NaN, to = id ?? (w.actor(chosen) ? chosen : ctx.game.need().session!.localId); if (!w.actor(to)) throw new Error(`Eine Figur mit der Kennung ${to} gibt es nicht.`); return to; };
  return { names: (): readonly string[] => (ctx.game.kit ? part().clips : []), play: (name: string, id?: number, loop = false) => part().play(figure(id), name as AnimClip, loop), stop: (id?: number) => part().release(id === undefined ? null : figure(id)) };
}
/** Befehle für laufende Welt, Szene und Untersuchung. Jeder springt nur ein, wenn kein anderes Modul denselben Namen anmeldet. */
export function spareCommands(ctx: Ctx): Command[] {
  const { game, scene, history, selection } = ctx, world = () => game.needWorld(), running = () => !!game.kit?.world, part = () => game.need().part<ConsolePart>('console'), entities = () => game.need().part<EntityPart>('entities');
  const me = (): Actor => { const w = world(), a = w.actor(game.need().session!.localId); if (!a) throw new Error('Der Spieler ist nicht in der Welt.'); return a; };
  const about = (a: Actor) => ({ id: a.id, name: a.name, art: a.defId, leben: sec(a.hp), hoechstens: sec(a.stats.maxHp), x: sec(a.x), z: sec(a.z), bewegung: a.anim.clip });
  /** Wert der laufenden Welt ändern, mit Schritt im Verlauf */
  const change = <T>(label: string, get: () => T, set: (v: T) => void, to: T) => { const from = get(); history.do({ label, scope: 'console', here: true, redo: () => { set(to); scene.changed(`actor:${me().id}`); }, undo: () => { set(from); scene.changed(`actor:${me().id}`); } }); };
  /** Angabe einer Figur; ohne Angabe die gewählte, sonst der Spieler */
  const figure = (id?: number): number => { if (id !== undefined) { if (!world().actor(id)) throw new Error(`Eine Figur mit der Kennung ${id} gibt es nicht.`); return id; } const r = selection.main; return r?.startsWith('actor:') && world().actor(Number(keyOf(r))) ? Number(keyOf(r)) : me().id; };
  const fieldOf = (ref: string, key: string): ValueField => { if (!scene.get(ref)) throw new Error(`Das Objekt „${ref}“ gibt es nicht.`); const l = scene.fields(ref).filter((f): f is ValueField => f.kind !== 'action'), f = l.find((x) => x.key === key) ?? l.find((x) => x.label.toLowerCase() === key.toLowerCase()); if (!f) throw new Error(`Dieses Objekt hat kein Feld „${key}“. Es gibt: ${l.map((x) => x.key).join(', ')}`); return f; };
  const refs = () => scene.list().slice(0, 500).map((n) => n.ref), keys = () => { const r = selection.main ?? refs()[0]; return r ? scene.fields(r).filter((f) => f.kind !== 'action').map((f) => f.key) : []; };

  /** Zu jeder Aufnahme die ganze Lage, damit man dorthin zurückkann */ const lages = new Map<string, () => LiveState | StateFile>();
  const shots: Snapshot[] = [], shot = (name: string) => { const s = shots.find((x) => x.name === name); if (!s) throw new Error(shots.length ? `Die Aufnahme „${name}“ gibt es nicht. Vorhanden: ${shots.map((x) => x.name).join(', ')}` : 'Es gibt noch keine Aufnahme. Mit debug.snapshot() hältst du den jetzigen Zustand fest.'); return s; };
  const snap = (name: string): Snapshot => { const w = world(); return { name, at: Date.now(), place: placeName(game.need()), tick: w.state.tick, state: capture(w.state) }; }, names = () => shots.map((s) => s.name);

  /** Lässt die Welt genau so viele Schritte rechnen und wartet darauf. */
  const pass = (seconds: number) => new Promise<number>((ok, no) => {
    const w = world(), end = w.state.tick + Math.max(1, Math.round(seconds * 60)); let last = w.state.tick, idle = performance.now();
    const off = game.on('frame', () => { if (game.kit?.world !== w) { off(); no(new Error('Die Szene hat gewechselt.')); return; } if (w.state.tick >= end) { off(); ok(w.state.tick); return; } if (w.state.tick !== last) { last = w.state.tick; idle = performance.now(); } else if (performance.now() - idle > 8000) { off(); no(new Error('Das Spiel steht still. Lass es weiterlaufen (F6).')); } });
  });

  return [
    // ---- Szene
    { id: 'scene.info', title: 'Angaben zur laufenden Szene', group: 'Szene', when: running, run: () => { const k = game.need(), w = world(), r = w.state.run; return { ort: placeName(k), start: k.where() as unknown as Value, schritt: w.state.tick, zeit: sec(w.state.time), karte: `${w.map.w} × ${w.map.h} m`, raeume: w.map.rooms.length, ziel: r.objective, gegner: r.enemiesLeft, figuren: w.state.actors.length, objekte: w.state.interactables.length, spieler: about(me()) }; } },
    { id: 'scene.find', title: 'Objekte der Szene suchen', group: 'Szene', args: [{ name: 'text', type: 'string', hint: 'Name, Art oder Kennzeichen' }], run: (q: string) => { const t = q.toLowerCase(), l = scene.list().filter((n) => `${n.name} ${n.ref} ${n.note ?? ''} ${n.tags?.join(' ') ?? ''}`.toLowerCase().includes(t)); return l.slice(0, 200).map((n) => ({ ref: n.ref, name: n.name, ...(n.note ? { art: n.note } : {}) })); } },
    { id: 'scene.count', title: 'Objekte der Szene zählen', group: 'Szene', run: () => { const by: Record<string, number> = {}; for (const n of scene.list()) by[n.branch] = (by[n.branch] ?? 0) + 1; return by; } },
    { id: 'scene.title', title: 'Zum Hauptmenü des Spiels', group: 'Szene', run: () => game.start({ place: 'title' }) },
    // ---- Spiel
    { id: 'game.info', title: 'Zustand des Spiels', group: 'Spiel', run: () => { const k = game.need(); return { bildschirm: k.app.screen, angehalten: k.clock.paused, zeitfaktor: k.clock.scale, freieKamera: k.view.free, schritt: k.world?.state.tick ?? null, bildgroesse: `${k.view.size.w} × ${k.view.size.h}`, zeichenaufrufe: k.parts.gl.info.render.calls, dreiecke: k.parts.gl.info.render.triangles, geometrien: k.parts.gl.info.memory.geometries, texturen: k.parts.gl.info.memory.textures }; } },
    { id: 'game.wait', title: 'Spielzeit abwarten', group: 'Spiel', args: [{ name: 'sekunden', type: 'number', min: 0.02, max: 600, hint: 'Sekunden der Spielwelt, nützlich in Makros' }], run: async (s: number) => { await pass(s); } },
    { id: 'game.endRun', title: 'Lauf beenden', group: 'Spiel', when: () => game.kit?.world?.state.run.phase === 'active', args: [{ name: 'sieg', type: 'boolean' }], run: (won: boolean) => world().endRun(won) },
    // ---- Objekte über ihre Felder: was der Inspektor zeigt, geht auch hier
    { id: 'object.fields', title: 'Felder eines Objekts zeigen', group: 'Objekt', args: [{ name: 'ref', type: 'string', options: refs }], run: (ref: string) => { if (!scene.get(ref)) throw new Error(`Das Objekt „${ref}“ gibt es nicht.`); return Object.fromEntries(scene.fields(ref).flatMap((f) => (f.kind === 'action' || f.kind === 'custom' ? [] : [[f.key, f.get()]]))); } },
    { id: 'object.get', title: 'Wert eines Objekts lesen', group: 'Objekt', args: [{ name: 'ref', type: 'string', options: refs }, { name: 'feld', type: 'string', options: keys }], run: (ref: string, key: string) => fieldOf(ref, key).get() },
    { id: 'object.set', title: 'Wert eines Objekts ändern', group: 'Objekt', args: [{ name: 'ref', type: 'string', options: refs }, { name: 'feld', type: 'string', options: keys }, { name: 'wert', type: 'json' }], run: (ref: string, key: string, v: unknown) => {
      const f = fieldOf(ref, key); if (!f.set) throw new Error(`„${f.label}“ lässt sich nicht ändern.`); const now = f.get(), kind = Array.isArray(now) ? 'Liste' : typeof now;
      if (f.kind !== 'json' && f.kind !== 'ref' && (Array.isArray(v) ? 'Liste' : typeof v) !== kind) throw new Error(`„${f.label}“ erwartet ${{ number: 'eine Zahl', string: 'Text', boolean: 'true oder false', object: 'ein Objekt wie {x: 1, y: 0, z: 2}', Liste: 'eine Liste' }[kind as 'number'] ?? kind}.`);
      if (f.kind === 'number' && ((f.min !== undefined && (v as number) < f.min) || (f.max !== undefined && (v as number) > f.max))) throw new Error(`„${f.label}“ geht von ${f.min ?? '–'} bis ${f.max ?? '–'}.`);
      const set = f.set as (x: unknown) => void, from = structuredClone(now), to = f.kind === 'vec' ? { ...(now as object), ...(v as object) } : v; if (f.own) set(to); else if (!same(from, to)) history.do({ label: `${scene.get(ref)!.name}: ${f.label}`, scope: 'console', here: /^(actor|thing):/.test(ref), redo: () => { set(structuredClone(to)); scene.changed(ref); }, undo: () => { set(structuredClone(from)); scene.changed(ref); } }); return f.get();
    } },
    // ---- Untersuchen
    { id: 'debug.snapshot', title: 'Zustand der Welt festhalten', group: 'Untersuchen', when: running, args: [{ name: 'name', type: 'string', optional: true }], run: (name?: string) => { let n = name?.trim() || `Aufnahme ${shots.length + 1}`; for (let i = 2; shots.some((s) => s.name === n); i++) n = `${name?.trim() || 'Aufnahme'} (${i})`; const s = snap(n); shots.push(s); lages.set(n, keep(ctx, game.need().part<StatesPart>('states').capture())); if (shots.length > 30) lages.delete(shots.shift()!.name); return s; } },
    { id: 'debug.restore', title: 'Zu einem festgehaltenen Zustand zurückkehren', group: 'Untersuchen', args: [{ name: 'name', type: 'string', options: names, strict: true }], run: async (name: string) => { shot(name); const done = bookmark(ctx); await game.need().part<StatesPart>('states').restore(lages.get(name)!()); scene.changed(); done(`Zurück zu „${name}“`); return about(me()); } },
    { id: 'debug.snapshots', title: 'Festgehaltene Zustände auflisten', group: 'Untersuchen', run: () => shots.map((s) => ({ name: s.name, ort: s.place, schritt: s.tick, um: new Date(s.at).toLocaleTimeString('de-DE') })) },
    { id: 'debug.diff', title: 'Zustände vergleichen', group: 'Untersuchen', args: [{ name: 'von', type: 'string', options: names, strict: true }, { name: 'bis', type: 'string', optional: true, options: names, hint: 'ohne Angabe: der jetzige Zustand' }], run: (a: string, b?: string) => { const l = compare(shot(a), b ? shot(b) : snap('jetzt')); return l.length ? l : 'Kein Unterschied'; } },
    // ---- Spieler und Figuren
    { id: 'player.info', title: 'Werte des Spielers', group: 'Spieler', when: running, run: () => about(me()) },
    { id: 'player.teleport', title: 'Spieler versetzen', group: 'Spieler', when: running, args: [{ name: 'x', type: 'number' }, { name: 'y', type: 'number', hint: 'Höhe; Figuren stehen immer am Boden' }, { name: 'z', type: 'number' }], run: (x: number, _y: number, z: number) => { const w = world(), a = me(); if (x < 0 || z < 0 || x > w.map.w || z > w.map.h) throw new Error(`Die Karte reicht von 0 bis ${w.map.w} (x) und 0 bis ${w.map.h} (z).`); const to = w.freeSpot(x, z, a.radius); change('Spieler versetzen', () => ({ x: a.x, z: a.z }), (p) => { a.x = a.px = p.x; a.z = a.pz = p.z; a.vx = a.vz = 0; }, to); return { x: sec(a.x), z: sec(a.z) }; } },
    { id: 'player.setHealth', title: 'Leben des Spielers setzen', group: 'Spieler', when: running, args: [{ name: 'value', type: 'number', min: 0 }], run: (v: number) => { const a = me(); change('Leben setzen', () => a.hp, (x) => { a.hp = Math.min(x, a.stats.maxHp); }, v); return about(a); } },
    { id: 'player.setSpeed', title: 'Tempo des Spielers setzen', group: 'Spieler', when: running, args: [{ name: 'value', type: 'number', min: 0, max: 40, hint: 'Meter je Sekunde' }], run: (v: number) => { const a = me(); change('Tempo setzen', () => a.stats.moveSpeed, (x) => { a.stats.moveSpeed = x; }, v); } },
    { id: 'entity.spawn', title: 'Gegner erzeugen', group: 'Wesen', when: running, args: [{ name: 'type', type: 'string', options: () => game.kit?.catalog.enemies.map((e) => e.id) ?? [], strict: true }, { name: 'x', type: 'number', optional: true }, { name: 'y', type: 'number', optional: true, hint: 'ohne Wirkung, Figuren stehen am Boden' }, { name: 'z', type: 'number', optional: true }], run: (type: string, x?: number, _y?: number, z?: number) => { let id = 0; const p = me(), at = { x: x ?? p.x + Math.sin(p.facing) * 5, z: z ?? p.z + Math.cos(p.facing) * 5 }; history.do({ label: `${type} erzeugen`, scope: 'console', here: true, redo: () => { id = world().spawnEnemy(type as never, at.x, at.z, { level: p.level, look: 'emerge' }).id; scene.changed(); }, undo: () => { if (world().actor(id)) world().removeActor(id); scene.changed(); } }); return about(world().actor(id)!); } },
    { id: 'entity.destroy', title: 'Wesen entfernen', group: 'Wesen', when: running, args: [{ name: 'id', type: 'integer' }], run: (id: number) => { figure(id); let back = () => {}; history.do({ label: 'Wesen entfernen', scope: 'console', here: true, redo: () => { back = entities().take(id); scene.changed(); }, undo: () => { back(); scene.changed(); } }); } },
    // ---- Bewegungen, nur im Bild
    { id: 'animation.play', title: 'Bewegung abspielen', group: 'Animation', when: running, args: [{ name: 'name', type: 'string', options: () => game.kit?.part<ConsolePart>('console').clips ?? [], strict: true }, { name: 'id', type: 'integer', optional: true, hint: 'ohne Angabe die gewählte Figur, sonst der Spieler' }, { name: 'schleife', type: 'boolean', optional: true }], run: (name: string, id?: number, loop?: boolean) => { const f = figure(id); part().play(f, name as AnimClip, !!loop); } },
    { id: 'animation.pause', title: 'Bewegungen anhalten', group: 'Animation', when: running, args: [{ name: 'id', type: 'integer', optional: true, hint: 'ohne Angabe alle Figuren' }], run: (id?: number) => part().pause(id === undefined ? null : figure(id), true) },
    { id: 'animation.resume', title: 'Bewegungen weiterlaufen lassen', group: 'Animation', when: running, args: [{ name: 'id', type: 'integer', optional: true }], run: (id?: number) => part().pause(id === undefined ? null : figure(id), false) },
    { id: 'animation.stop', title: 'Bewegungen dem Spiel zurückgeben', group: 'Animation', when: running, args: [{ name: 'id', type: 'integer', optional: true }], run: (id?: number) => part().release(id === undefined ? null : figure(id)) },
  ];
}
