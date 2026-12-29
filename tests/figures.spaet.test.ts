/** Kommt jemand erst mitten im Lauf dazu, während seine Modelldatei noch unterwegs ist, erscheint er erst mit ihr: Osric stand nach dem Sieg sekundenlang als grober Bauplan da und wechselte dann die Gestalt. */
import './packs.all';
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { cachedModels, createNpcFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR, RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';

const web = globalThis.fetch, tris = (m: { solid?: { index: { count: number } | null } }) => m.solid?.index?.count ?? 0;
it('Bewohner warten auf ihre Datei; wer schon steht, tauscht seine Netze', async () => {
  let open = () => {}; const gate = new Promise<void>((r) => (open = r));
  globalThis.fetch = async (from, init) => { const name = /\/([\w.@#-]+\.bin)(\?|$)/.exec(String(from))?.[1]; if (!name) return web(from, init); await gate; return new Response(new Uint8Array(await readFile(new URL(`../src/render/imported/data/${name}`, import.meta.url)))); };
  try {
    const q = qualityFor('low'), late = createNpcFigure('osric', q), actor = { ...IDLE_ACTOR, defId: 'npc_osric' } as never, m = figureModel('npc_frauke', null, 0.65), early = new RiggedFigure(m, q), plan = tris(m as never);
    for (let i = 0; i < 5; i++) { late.update(actor, 1 / 30, null); early.tick(1 / 30); } expect(late.root.children.length, 'noch nichts zu sehen').toBe(0);
    open(); for (let i = 0; i < 100 && (!late.root.children.length || tris(m as never) === plan); i++) { await new Promise((r) => setTimeout(r, 50)); late.update(actor, 1 / 30, null); }
    expect(late.root.children.length, 'mit der Datei erscheint er').toBe(1); expect(tris([...cachedModels()].find((x) => x.key === 'npc_osric') as never)).toBeGreaterThan(20000); // der Bauplan hat 14 000
    expect(tris(m as never)).toBeGreaterThan(plan); for (let i = 0; i < 3; i++) early.tick(1 / 30); expect(early.mesh.geometry).toBe(m.geometry);
  } finally { globalThis.fetch = web; }
}, 30000);
