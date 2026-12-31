/** Ruhende Netze (render/rest): Gepackt und wieder ausgepackt muss jedes Feld dieselben Bytes haben, gleich ob nebenher oder auf der Stelle. */
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rest } from '../src/render/core/rest';
import { asleep, bytesOf, helper, hold, layDown, look, restNow, wake, wakeSteps, type RestJob, type RestWorker } from '../src/render/rest/beds';
import { inflate } from '../src/render/rest/inflate';
import { RAW, ROWS, STEPS, loosen, squeeze } from '../src/render/rest/squeeze';
import { shareFields } from '../src/render/core/uploads';

const noise = (n: number, range: number) => Uint8Array.from({ length: n }, () => Math.floor(Math.random() * range));
describe('Auspacken auf der Stelle', () => {
  it.each([[0, 1], [1, 256], [70_000, 1], [70_000, 3], [70_000, 256], [200_000, 40]])('%i Byte aus %i Werten', (n, range) => { const b = noise(n, range); for (const level of [0, 1, 6, 9]) expect(Buffer.compare(inflate(new Uint8Array(deflateRawSync(b, { level })), n), b), `Stufe ${level}`).toBe(0); });
  it('feste Tafeln, Beschädigtes und falsche Länge', () => { const b = noise(300, 9), p = new Uint8Array(deflateRawSync(b, { strategy: 4 })); expect(inflate(p, 300)).toEqual(b); expect(() => inflate(p, 299)).toThrow(); expect(() => inflate(p, 301)).toThrow(); expect(() => inflate(new Uint8Array([7, 7, 7]), 10)).toThrow(); });
});

describe('Umordnen', () => {
  const words = (n: number, of: number) => { const p = Uint32Array.from({ length: of }, () => Math.random() * 2 ** 32); return new Uint8Array(Uint32Array.from({ length: n }, () => p[Math.floor(Math.random() * of)]!).buffer); };
  it.each([[0, 12, ROWS, 1], [900, 12, ROWS, 2], [900, 12, ROWS, 1e4], [1, 16, ROWS, 1], [3000, 16, ROWS, 3], [70_000, 12, ROWS, 4], [900, 2, STEPS, 1e4], [900, 4, RAW, 5]])('%i Zeilen zu %i Byte', (n, wide, how, of) => {
    const a = words(Math.ceil((n * wide) / 4), of).subarray(0, n * wide), b = words(40, 5), src = new Uint8Array(((a.length + 3) & ~3) + b.length); src.set(a); src.set(b, src.length - b.length); const lanes = [{ at: 0, bytes: a.length, wide, how }, { at: src.length - b.length, bytes: b.length, wide: 16, how: ROWS }];
    const s = squeeze(src, lanes); expect(Buffer.compare(loosen(s, lanes, src.length), src)).toBe(0); if (how === ROWS && n === 3000) expect(s.length).toBeLessThan(src.length / 2);
  });
});
const net = (n = 900) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => Math.sin(i) * 3), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(noise(n * 4, 40), 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(noise(n * 3, 256)), 3, true)); g.setIndex(new THREE.BufferAttribute(Uint16Array.from({ length: n * 3 }, (_, i) => (i * 7) % n), 1)); return g; };
const copy = (g: THREE.BufferGeometry) => [...Object.values(g.attributes), g.index!].map((a) => a.array.slice()), now = (g: THREE.BufferGeometry) => [...Object.values(g.attributes), g.index!].map((a) => a.array);
describe('Ruhen', () => {
  const mail: (() => void)[] = []; let broken = false; const deliver = () => { while (mail.length) mail.shift()!(); }, rounds = (n = 6) => { for (let i = 0; i < n; i++) { look(); deliver(); } };
  class Helper implements RestWorker { onmessage: RestWorker['onmessage'] = null; onerror: RestWorker['onerror'] = null; terminate() {} postMessage(m: RestJob) { const b = new Uint8Array(m.data.slice(0)); let data: ArrayBuffer | null = null, size = m.size; if (!broken && m.pack) { const s = squeeze(b, m.lanes); size = s.length; data = new Uint8Array(deflateRawSync(s)).slice().buffer; } else if (!broken) data = loosen(new Uint8Array(inflateRawSync(b)).slice(), m.lanes, m.size).buffer; mail.push(() => this.onmessage!({ data: { id: m.id, data, size } })); } }
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout'] }); rest.off = false; helper.spawn = () => new Helper(); rest.rushed = 0; broken = false; mail.length = 0; }); afterEach(() => { deliver(); rest.off = true; vi.useRealTimers(); });
  it('ruht erst nach einer Weile und kommt auf der Stelle gleich wieder', () => { const g = net(), was = copy(g), size = bytesOf(g.attributes.position!); layDown([g]); look(); deliver(); expect(asleep(g)).toBe(false); rounds(); expect(asleep(g)).toBe(true); expect(bytesOf(g.attributes.position!)).toBe(size); expect(asleep(g)).toBe(true); expect(now(g)).toEqual(was); expect(rest.rushed).toBe(1); expect(asleep(g)).toBe(false); rounds(); expect(asleep(g)).toBe(true); });
  it('packt nebenher aus', () => { const g = net(), was = copy(g); layDown([g]); rounds(); wake([g]); expect(asleep(g)).toBe(true); deliver(); expect(asleep(g)).toBe(false); expect(now(g)).toEqual(was); expect(rest.rushed).toBe(0); });
  it('wartet in Schritten', () => { const g = net(); layDown([g]); rounds(); const s = wakeSteps([g]); expect(s.next()).toEqual({ done: false, value: 'wait' }); deliver(); expect(s.next().done).toBe(true); expect(asleep(g)).toBe(false); });
  it('gelesen oder gehalten bleibt wach', () => { const g = net(), h = net(); layDown([g]); layDown([h], true); for (let i = 0; i < 8; i++) { void g.attributes.position!.array; rounds(1); } expect(asleep(g)).toBe(false); expect(asleep(h)).toBe(false); hold([h], false); rounds(); expect(asleep(h)).toBe(true); });
  it('eine Änderung geht nicht verloren', () => { const g = net(); layDown([g]); rounds(); const a = g.attributes.position! as THREE.BufferAttribute; a.setXYZ(3, 9, 8, 7); a.needsUpdate = true; rounds(); expect(asleep(g)).toBe(true); expect([a.getX(3), a.getY(3), a.getZ(3)]).toEqual([9, 8, 7]); });
  it('auch nicht, während der Helfer packt', () => { const g = net(); layDown([g]); for (let i = 0; i < 4 && !mail.length; i++) look(); expect(mail).toHaveLength(1); const a = g.attributes.position! as THREE.BufferAttribute; a.setX(0, 42); a.needsUpdate = true; deliver(); rounds(); expect(a.getX(0)).toBe(42); });
  it('eigene Felder lösen die Gruppe auf', () => { const g = net(), was = copy(g); layDown([g]); rounds(); const own = new Float32Array(2700); (g.attributes.position as { array: THREE.TypedArray }).array = own; expect(g.attributes.position!.array).toBe(own); expect(now(g).slice(1)).toEqual(was.slice(1)); rounds(); expect(asleep(g)).toBe(false); expect(Object.getOwnPropertyDescriptor(g.attributes.normal!, 'array')!.get).toBeUndefined(); });
  it('schon einmal Gepacktes ruht sofort, auch solange nichts Neues gepackt wird', () => { const g = net(), was = copy(g); layDown([g]); rounds(); void g.index!.array; rest.hush = true; restNow([g]); expect(asleep(g)).toBe(true); rest.hush = false; expect(now(g)).toEqual(was); });
  it('ein Klon ist ein gewöhnliches Netz', () => { const g = net(), was = copy(g); layDown([g]); rounds(); const c = g.clone(); expect(now(c)).toEqual(was); expect(asleep(c)).toBe(false); });
  it('Fehler des Helfers: alles bleibt ausgepackt', () => { broken = true; const g = net(), was = copy(g); layDown([g]); rounds(); expect(asleep(g)).toBe(false); expect(now(g)).toEqual(was); });
});
it('Stapel und Vorlagen teilen sich die Felder', () => {
  const list = [net(900), net(500), net(700)], was = list.map(copy), m = new THREE.BatchedMesh(3, 2100, 6300, new THREE.MeshBasicMaterial()), ids = list.map((g) => [g, m.addGeometry(g)] as const), all = copy(m.geometry); shareFields(m, ids);
  list.forEach((g, i) => { expect(now(g)).toEqual(was[i]); for (const k in g.attributes) expect(g.attributes[k]!.array.buffer).toBe(m.geometry.attributes[k]!.array.buffer); }); expect(now(m.geometry)).toEqual(all);
});
