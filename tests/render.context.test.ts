import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { tuneContext } from '../src/render/core/context';

const C = { COLOR_BUFFER_BIT: 0x4000, DEPTH_BUFFER_BIT: 0x100, STENCIL_BUFFER_BIT: 0x400 };
/** Grafik, die nur mitschreibt; `ext` = kennt die Eckpunktwahl */
function fake(rt: Partial<THREE.WebGLRenderTarget> | null, ext = true) {
  const log: string[] = [], mask = (n: string) => ({ setMask: (v: unknown) => log.push(`${n} ${String(v)}`) });
  const ctx = { ...C, clear: (m: number) => log.push(`löschen ${m.toString(16)}`), blitFramebuffer: (..._a: number[]) => { log.push('auflösen'); }, getExtension: (n: string) => (ext && n === 'WEBGL_provoking_vertex' ? { FIRST_VERTEX_CONVENTION_WEBGL: 7, provokingVertexWEBGL: (v: number) => log.push(`Ecke ${v}`) } : null) };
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
});
