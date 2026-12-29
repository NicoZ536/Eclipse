import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { even, tuneContext } from '../src/render/core/context';

const C = { COLOR_BUFFER_BIT: 0x4000, DEPTH_BUFFER_BIT: 0x100, STENCIL_BUFFER_BIT: 0x400 };
/** Grafik, die nur mitschreibt; `ext` = kennt die Eckpunktwahl */
function fake(rt: Partial<THREE.WebGLRenderTarget> | null, ext = true) {
  const log: string[] = [], mask = (n: string) => ({ setMask: (v: unknown) => log.push(`${n} ${String(v)}`) });
  const ctx = { ...C, clear: (m: number) => log.push(`löschen ${m.toString(16)}`), blitFramebuffer: (..._a: number[]) => { log.push('auflösen'); }, bufferSubData: (_t: number, at: number, d: ArrayBufferView, from?: number, n?: number) => { log.push([at, from ?? '-', n ?? '-', (d as Uint16Array).length].join(' ')); }, getExtension: (n: string) => (ext && n === 'WEBGL_provoking_vertex' ? { FIRST_VERTEX_CONVENTION_WEBGL: 7, provokingVertexWEBGL: (v: number) => log.push(`Ecke ${v}`) } : null) };
  return { log, ctx, gl: { getContext: () => ctx, getRenderTarget: () => rt, state: { buffers: { color: mask('Farbe'), depth: mask('Tiefe'), stencil: mask('Stencil') } } } as unknown as THREE.WebGLRenderer };
}
const RT = { samples: 2, width: 80, height: 40, scissorTest: false, stencilBuffer: true }, whole = [0, 0, 80, 40, 0, 0, 80, 40] as const;

describe('Einstellungen der Grafik', () => {
  it('löscht das Ziel vor dem Auflösen vollständig, mit offenen Masken', () => {
    const { log, ctx, gl } = fake(RT); tuneContext(gl); log.length = 0; ctx.blitFramebuffer(...whole, C.COLOR_BUFFER_BIT | C.DEPTH_BUFFER_BIT, 0);
    expect(log).toEqual(['Farbe true', 'Tiefe true', 'Stencil 255', 'löschen 4500', 'auflösen']);
  });
  it('lässt die Tiefe stehen, wenn nur Farbe aufgelöst wird', () => { const { log, ctx, gl } = fake(RT); tuneContext(gl); log.length = 0; ctx.blitFramebuffer(...whole, C.COLOR_BUFFER_BIT, 0); expect(log).toEqual(['Farbe true', 'löschen 4000', 'auflösen']); });
  it('fasst Ausschnitte, Ziele ohne Kantenglättung und die Leinwand nicht an', () => {
    for (const [rt, box] of [[{ ...RT, scissorTest: true }, whole], [{ ...RT, samples: 0 }, whole], [null, whole], [RT, [0, 0, 80, 40, 0, 0, 40, 40]]] as const) { const { log, ctx, gl } = fake(rt); tuneContext(gl); log.length = 0; ctx.blitFramebuffer(...(box as typeof whole), C.COLOR_BUFFER_BIT, 0); expect(log).toEqual(['auflösen']); }
  });
  it('wählt nach jedem Kontextverlust erneut den ersten Eckpunkt, hüllt das Auflösen aber nur einmal ein; ohne die Erweiterung geht es auch', () => {
    const { log, ctx, gl } = fake(RT); tuneContext(gl); tuneContext(gl); expect(log).toEqual(['Ecke 7', 'Ecke 7']); log.length = 0; ctx.blitFramebuffer(...whole, C.COLOR_BUFFER_BIT, 0); expect(log.filter((s) => s.startsWith('löschen'))).toHaveLength(1);
    const bare = fake(RT, false); expect(() => tuneContext(bare.gl)).not.toThrow();
  });
  it('erweitert Teilstücke auf das 4-Byte-Raster, denn sonst wartet ANGLE auf die Grafikeinheit', () => {
    const { log, ctx, gl } = fake(RT); tuneContext(gl); const send = (at: number, d: ArrayBufferView, from?: number, n?: number) => { log.length = 0; ctx.bufferSubData(1, at, d, from, n); return log[0]; }, short = new Uint16Array(12), byte = new Uint8Array(12), long = new Float32Array(12);
    expect(send(6, short, 3, 3)).toBe('4 2 4 12'); expect(send(4, short, 2, 4)).toBe('4 2 4 12'); expect(send(22, short, 11, 1)).toBe('20 10 2 12'); expect(send(0, short)).toBe('0 0 12 12'); expect(send(5, byte, 5, 2)).toBe('4 4 4 12');
    expect(send(12, long, 3, 3)).toBe('12 3 3 12'); expect(send(0, long)).toBe('0 - - 12'); expect(send(8, short, 0, 3), 'fremde Stelle bleibt unberührt').toBe('8 0 3 12');
    for (let from = 0; from < 12; from++) for (let n = 1; n <= 12 - from; n++) { const [at, first, count] = send(from * 2, short, from, n)!.split(' ').map(Number) as [number, number, number]; expect(at % 4).toBe(0); expect((count * 2) % 4).toBe(0); expect(at).toBe(first * 2); expect(first <= from && first + count >= from + n).toBe(true); }
    expect([0, 3, 4, 7].map(even)).toEqual([0, 4, 4, 8]);
  });
});
