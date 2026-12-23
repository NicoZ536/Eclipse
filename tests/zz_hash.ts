import './helpers';
import { createHash } from 'node:crypto';
import { spec } from './helpers';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { generateLevel } from '../src/sim/world/generator';
import { CHAPTERS } from '../src/data/chapters';
const h = (s: any) => { const m = generateLevel(s); return createHash('sha1').update(JSON.stringify({ ...m, solid: [...m.solid].join(''), ground: [...m.ground].join(''), fill: [...m.fill].join('') })).digest('hex').slice(0, 12); };
for (const r of EXPEDITION_REGIONS) for (let i = 0; i < 16; i++) console.log(r, i, h(spec(r, i * 7919 + 3)));
const c = CHAPTERS.woods!; for (const t of [...c.stages.map((s) => s.story), c.boss, ...c.pool]) for (const site of t.sites) console.log(t.id, site, h({ ...spec('woods', 4242), quest: { id: t.id, kind: t.kind, step: 'free', stage: 0, level: 1, site } }));
