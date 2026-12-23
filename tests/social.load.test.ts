import { expect, it } from 'vitest';
import { performance } from 'node:perf_hooks';
import { world, type P } from './social.rig';

/** Volle Häuser: 64 Spieler in vier Instanzen, jeder meldet zehnmal in der Sekunde seinen Ort. Gemessen ohne Netz und TLS. */
it('trägt 64 Wanderer in vier Zufluchten', async () => {
  const w = world(), l: P[] = [], heap = () => { (globalThis as { gc?: () => void }).gc?.(); return process.memoryUsage().heapUsed; }, before = heap(); for (let i = 0; i < 64; i++) { const p = await w.visitor(`Last${i}`, i % 2 ? 'shade' : 'guardian'); p.wire!.onReliable = null; l.push(p); } expect(w.hubs.list.map((h) => h.size)).toEqual([16, 16, 16, 16]); const held = (heap() - before) / 64 / 1024;
  const hall = w.hubs as unknown as { wake(): void }, flush = w.hubs.flush.bind(w.hubs); hall.wake = () => {}; // der Zeitgeber ist hier von Hand
  let cpu = 0, worst = 0; const bytes = l.map((p) => p.far!.bytes), SEC = 30; for (let f = 0; f < SEC * 10; f++) { w.clock.t += 100; const from = performance.now(); l.forEach((p, i) => p.wire!.sendReliable(`{"t":"move","x":${(48 + 8 * Math.sin(f / 12 + i)).toFixed(3)},"z":${(50 + 8 * Math.cos(f / 12 + i)).toFixed(3)},"f":${((f / 12 + i) % 6).toFixed(3)}}`)); flush(); if (f % 3 === 0) w.rooms.care(); const t = performance.now() - from; cpu += t; worst = Math.max(worst, t); }
  const rate = l.reduce((n, p, i) => n + p.far!.bytes - bytes[i]!, 0) / 64 / SEC, load = cpu / (SEC * 1000); console.log(`64 Wanderer: ${(load * 100).toFixed(1)} % eines Kerns, längster Takt ${worst.toFixed(1)} ms, ${(rate / 1024).toFixed(2)} kB/s je Spieler, ${held.toFixed(0)} kB Speicher je Spieler`);
  expect(rate).toBeLessThan(6 * 1024); expect(load).toBeLessThan(0.1); expect(w.errors).toEqual([]); expect(l.every((p) => !p.closed)).toBe(true);
}, 60_000);
