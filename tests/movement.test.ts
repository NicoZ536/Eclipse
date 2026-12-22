/** Akteurstrennung und Platzsuche: Tore, Bosse, Puppen, Ausweichrollen. */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { CompanionId, EnemyId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { moveActors } from '../src/sim/movement';
import { startDodge } from '../src/sim/combat/actions';
import { arenaWorld, hero } from './ai.bot';
import { input, run } from './helpers';

const DT = 1 / 60, GX = 45, Z = 35;
/** Arena (Mitte 40/35, Radius 14) mit einem geschlossenen Tor quer durch den Raum bei x=GX */
function gated() { const w = arenaWorld(); w.state.gates.push({ id: 90001, x: GX, z: Z, rot: Math.PI / 2, len: 40, closed: true, look: 'portcullis' }); return w; }
const place = (a: Actor, x: number, z = Z) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; return a; };
/** Nur Bewegung, ohne KI: `drive` setzt je Tick die Geschwindigkeiten. */
function glide(w: World, ticks: number, drive: () => void) { for (let i = 0; i < ticks; i++) { for (const a of w.state.actors) { a.px = a.x; a.pz = a.z; } w.grid.rebuild(w.state.actors); drive(); moveActors(w, DT); } }

describe('Trennung an geschlossenen Toren', () => {
  it.each(['lost', 'cursed_knight', 'thorn_beast', 'colossus'] as EnemyId[])('hält einen betäubten Gegner diesseits des Tors: %s', (id) => {
    const w = gated(), p = place(hero(w, 'guardian', 6), GX - 4), e = w.spawnEnemy(id, GX - 2, Z); place(e, GX - 0.3 - e.radius); w.status(e, 'stun', 60); p.stats.maxHp = p.hp = 1e6;
    let worst = -Infinity; for (let i = 0; i < 300; i++) { input(w, p.id, { mx: 1 }); w.step(); w.drain(); worst = Math.max(worst, e.x, p.x); }
    expect(worst).toBeLessThan(GX);
  });
  it('hält auch bei großer Überlappung in einem einzigen Tick', () => {
    const w = gated(), p = place(hero(w, 'guardian', 6), GX - 0.8), e = place(w.spawnEnemy('lost', GX - 3, Z), GX - 0.75); glide(w, 1, () => {}); expect(e.x).toBeLessThan(GX); expect(p.x).toBeLessThan(GX);
  });
});

describe('Spieler werden von Gegnern nicht geschoben', () => {
  it.each(['fallen_guardian', 'colossus', 'lost'] as EnemyId[])('steht fest, während der Gegner drängt: %s', (id) => {
    const w = arenaWorld(), p = place(hero(w, 'guardian', 6), 40), e = place(w.spawnEnemy(id, 44, Z), 44);
    glide(w, 240, () => { e.vx = -3; e.vz = 0; }); expect(Math.hypot(p.x - 40, p.z - Z)).toBeLessThan(1e-6); expect(e.x - p.x).toBeGreaterThan((e.radius + p.radius) * 0.8);
  });
  it('der Boss bleibt stehen, wenn der Spieler gegen ihn läuft, und lässt ihn nicht hindurch', () => {
    const w = arenaWorld(), p = place(hero(w, 'guardian', 6), 36), b = place(w.spawnEnemy('fallen_guardian', 40, Z), 40);
    glide(w, 180, () => { p.vx = 5.4; p.vz = 0; }); expect(Math.hypot(b.x - 40, b.z - Z)).toBeLessThan(0.05); expect(b.x - p.x).toBeGreaterThan((b.radius + p.radius) * 0.9);
  });
  it('nach einer Rolle in den Boss löst sich die Überlappung ohne Sprung', () => {
    const w = arenaWorld(), p = place(hero(w, 'guardian', 6), 40), b = place(w.spawnEnemy('fallen_guardian', 44, Z), 40.4); let step = 0;
    glide(w, 60, () => { step = Math.max(step, Math.hypot(b.x - b.px, b.z - b.pz)); }); expect(p.x).toBeCloseTo(40, 6); expect(b.x - p.x).toBeGreaterThan((b.radius + p.radius) * 0.94);
    place(b, 40.4); const x = b.x; glide(w, 1, () => {}); step = Math.abs(b.x - x); expect(step).toBeGreaterThan(0); expect(step).toBeLessThan(0.15);
  });
});

describe('Trainingspuppe', () => {
  it('lässt sich weder von Spielern noch von Gegnern verschieben und hält sie auf', () => {
    const w = arenaWorld(), p = place(hero(w, 'guardian', 6), 38), d = place(w.spawnEnemy('training_dummy', 40, Z), 40), e = place(w.spawnEnemy('lost', 44, Z), 44);
    glide(w, 120, () => { p.vx = 5.4; p.vz = 0; e.vx = -3.3; e.vz = 0; });
    expect(d.x).toBe(40); expect(d.z).toBe(Z); expect(d.x - p.x).toBeGreaterThan(0.85); expect(e.x - d.x).toBeGreaterThan(0.85);
  });
  it.each([36, 36.25, 36.5, 36.75])('eine Rolle, die in der Puppe endet, löst sich ohne Sprung: ab x=%s', (x) => {
    const w = arenaWorld(), p = place(hero(w, 'guardian', 6), x), d = place(w.spawnEnemy('training_dummy', 40, Z), 40); let step = 0; p.stamina = 100; expect(startDodge(w, p, Math.PI / 2)).toBe(true);
    for (let i = 0; i < 80; i++) { input(w, p.id, {}); w.step(); w.drain(); step = Math.max(step, Math.hypot(p.x - p.px, p.z - p.pz)); }
    expect(step).toBeLessThan(0.25); expect(Math.abs(d.x - p.x)).toBeGreaterThan((d.radius + p.radius) * 0.94); expect(d.x).toBe(40);
  });
  it('betäubte Gegner bleiben verschiebbar', () => {
    const w = arenaWorld(), p = place(hero(w, 'guardian', 6), 38), e = place(w.spawnEnemy('lost', 40, Z), 40); w.status(e, 'stun', 60); for (let i = 0; i < 60; i++) { input(w, p.id, { mx: 1 }); w.step(); w.drain(); } expect(e.x).toBeGreaterThan(41);
  });
});

describe('Ausweichrollen', () => {
  const roll = (w: World, a: Actor) => { a.stamina = 100; expect(startDodge(w, a, Math.PI / 2)).toBe(true); };
  it.each(['c_guardian', 'c_hunter'] as CompanionId[])('Begleiter rollen durch Gegner: %s', (id) => {
    const w = arenaWorld(), p = place(hero(w, 'guardian', 6), 30), c = place(w.addCompanion(p.id, id, 6), 37.9), e = place(w.spawnEnemy('colossus', 46, Z), 40); w.status(e, 'stun', 60);
    roll(w, c); for (let i = 0; i < 60 && c.action?.id === 'dodge'; i++) { c.intent.mx = c.intent.mz = 0; w.step(); w.drain(); }
    expect(c.x).toBeGreaterThan(40.5);
  });
  it('ohne Rolle hält der Koloss den Begleiter auf', () => {
    const w = arenaWorld(), p = place(hero(w, 'guardian', 6), 30), c = place(w.addCompanion(p.id, 'c_guardian', 6), 37.9), e = place(w.spawnEnemy('colossus', 46, Z), 40); glide(w, 60, () => { c.vx = 5; c.vz = 0; e.vx = e.vz = 0; }); expect(c.x).toBeLessThan(e.x - 1);
  });
});

describe('Freier Platz mit Bezugspunkt', () => {
  it('liefert vor geschlossenem Tor nie einen Platz dahinter', () => {
    const w = gated(), from = { x: GX - 1.4, z: Z };
    for (let i = 0; i < 200; i++) { const p = w.freeSpot(GX - 0.74 + (i / 199) * 2.5, Z - 4 + (i % 9), 0.5, from); expect(p.x).toBeLessThan(GX); }
  });
  it('Begleiter, Beschwörungen und gerufene Gegner erscheinen auf der Seite ihres Besitzers', () => {
    const w = gated(), p = place(hero(w, 'soulcaller', 6), GX - 1.4), c = w.addCompanion(p.id, 'c_guardian', 6), s = w.spawnSummon('spirit_guard', p, GX + 1, Z), boss = place(w.spawnEnemy('mist_witch', GX - 4, Z), GX - 0.8);
    const m = w.spawnEnemy('shadeling', GX + 1.7, Z, { ownerId: boss.id }); for (const a of [c, s, m]) expect(a.x).toBeLessThan(GX);
  });
  it('fällt ohne erreichbaren Platz auf den Bezugspunkt zurück', () => { const w = gated(), from = { x: GX - 1.4, z: Z }; expect(w.freeSpot(GX + 30, Z, 0.5, from)).toEqual(from); });
  it('ohne Bezugspunkt bleibt es beim nächsten freien Platz', () => { const w = arenaWorld(); expect(w.freeSpot(41, 36, 0.5)).toEqual({ x: 41, z: 36 }); });
});

it('Gedränge am Tor bleibt deterministisch', () => {
  const go = () => { const w = gated(), p = place(hero(w, 'guardian', 6), GX - 3); for (let i = 0; i < 8; i++) w.spawnEnemy(i % 2 ? 'lost' : 'thorn_beast', GX - 1.2, Z - 4 + i); for (let i = 0; i < 4; i++) { input(w, p.id, { mx: 1 }); run(w, 0.5); } return JSON.stringify(w.state); };
  expect(go()).toBe(go());
});
