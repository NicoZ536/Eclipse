import { describe, expect, it } from 'vitest';
import { setupFor, world } from './helpers';
import { showDialog, pendingDialogs } from '../src/sim/world/dialogs';
import { offerBoons } from '../src/sim/world/api';
import { pickTarget } from '../src/sim/ai/senses';
import { Enemies } from '../src/sim/registry';
import { woundedMate } from '../src/sim/combat/kit';
import { unrest } from '../src/sim/world/quiet';
import type { World } from '../src/sim/World';

const pair = () => { const { w, p } = world({ empty: true }), q = w.addPlayer(setupFor('shade', { name: 'Mira' })); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); w.drain(); return { w, p, q }; };
const run = (w: World, sec: number) => { for (let i = 0; i < sec * 60; i++) w.step(); };

describe('Zu zweit: Wer wartet auf wen', () => {
  it('ein Trödler hält Heimkehr und Beitritt keine drei Minuten auf und verliert nichts', () => {
    const { w, p, q } = pair(); offerBoons(w, q.id); run(w, 1); expect(pendingDialogs(w)).toBe(true); expect(unrest(w)).toBe('dialog'); run(w, 40); expect(pendingDialogs(w)).toBe(true); run(w, 6); expect(pendingDialogs(w)).toBe(false); expect(unrest(w)).toBe(null);
    expect(w.state.run.boons[q.id]).toHaveLength(1); expect(w.state.run.boons[p.id]).toHaveLength(0); expect(w.drain().filter((e) => e.type === 'toast' && e.playerId === q.id && e.text.startsWith('Die anderen warten')).length).toBe(1);
  });
  it('allein drängt niemand, auch nicht, wenn der andere getrennt ist', () => {
    const solo = world({ empty: true }); solo.w.mem.spawned = Object.fromEntries(solo.w.map.rooms.map((r) => [r.id, true])); offerBoons(solo.w, solo.p.id); run(solo.w, 100); expect(pendingDialogs(solo.w)).toBe(true);
    const { w, p, q } = pair(); q.mem.absent = true; offerBoons(w, p.id); run(w, 100); expect(pendingDialogs(w)).toBe(true); expect(w.drain().some((e) => e.type === 'toast' && e.text.startsWith('Die anderen warten'))).toBe(false);
  });
  it('das Portal nennt den, auf den es wartet, und danach wieder seinen Zweck', () => {
    const { w, p, q } = pair(), i = w.addInteractable({ kind: 'exit_portal', x: p.x + 3, z: p.z, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: 0, data: {} }); run(w, 0.5); expect(i.prompt).toBe('Heimkehren');
    showDialog(w, q.id, { id: 'x', kind: 'talk', title: 'T', text: 'T', options: [{ id: 'close', label: 'Weiter' }] } as Parameters<typeof showDialog>[2], 'boon', { list: [] }, true); run(w, 0.5); expect(i.prompt).toBe('Warte auf Mira'); q.mem.called = 'Nordlicht'; q.mem.absent = true; run(w, 0.5); expect(i.prompt).toBe('Heimkehren'); q.mem.absent = false; run(w, 0.5); expect(i.prompt, 'derselbe Name wie in der Gruppe').toBe('Warte auf Nordlicht');
  });
  it('wer beim Reden zu Boden geht, sieht es: Freiwilliges schließt sich, eine Segenswahl bleibt', () => {
    const { w, q } = pair(), talk = { id: 'x', kind: 'talk', title: 'T', text: 'T', options: [{ id: 'close', label: 'Weiter' }] } as Parameters<typeof showDialog>[2]; const shut = () => w.drain().filter((e) => e.type === 'dialogClose' && e.playerId === q.id).length;
    showDialog(w, q.id, talk, 'boon', { list: [] }); run(w, 0.2); expect(shut()).toBe(0); q.downed = true; q.bleedout = 40; run(w, 0.2); expect(shut()).toBe(1); offerBoons(w, q.id); run(w, 0.5); expect([shut(), pendingDialogs(w)]).toEqual([0, true]);
  });
});

it('ein noch gesperrtes Portal bleibt gesperrt und geht danach ganz gewöhnlich auf', () => {
  const { w, p, q } = pair(), i = w.addInteractable({ kind: 'exit_portal', x: p.x + 3, z: p.z, rot: 0, radius: 1.1, state: 0, prompt: '', hold: 1, roomId: 0, data: {} }); offerBoons(w, q.id); run(w, 1); expect(i.prompt).toBe(''); i.prompt = 'Heimkehren'; run(w, 0.5); expect(i.prompt).toBe('Warte auf Mira');
  w.command(q.id, { cmd: 'dialog', dialogId: Object.keys(w.mem.dialogs)[0]!.split(':')[1]!, option: 'close' }); run(w, 0.5); expect(i.prompt).toBe('Heimkehren'); expect(i.data).toEqual({});
});

describe('Zu zweit: Einer verliert die Verbindung', () => {
  it('sein Spott bindet keine Gegner mehr, sie greifen den an, der da ist', () => {
    const { w, p, q } = pair(), e = w.spawnEnemy('lost', p.x + 3, p.z, { level: 1 }); w.status(e, 'taunt', 20, { src: q }); expect(pickTarget(w, e, Enemies.get('lost'))).toBe(q); q.mem.absent = true; e.mem.thinkAt = 0; expect(pickTarget(w, e, Enemies.get('lost'))).toBe(p);
  });
  it('er zieht keine Heilung an und hält kein Gespräch auf', () => { const { w, p, q } = pair(); q.x = p.x + 1; q.z = p.z; q.hp = 1; expect(woundedMate(w, p, 10)).toBe(q); q.mem.absent = true; expect(woundedMate(w, p, 10)).toBe(null); offerBoons(w, q.id); run(w, 0.2); expect(pendingDialogs(w)).toBe(false); });
});
