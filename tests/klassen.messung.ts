/**
 * Messreihe je Klasse: dieselben Aufträge, Karten und Startwerte für alle, mit gestellter Ausrüstung. Nennt Niederlagen, Stürze und wer den Helden getroffen hat.
 * `REGION=skychain,mistsea SEEDS=1,2 CLS=soulcaller PART=1/2 npx vite-node tests/klassen.messung.ts >> messung.csv`; HEIL=1: der Seelenrufer spart seine Heilung auf; KIND=boss,hunt und QUEST=… schränken ein.
 */
import './helpers';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { siteOf } from '../src/sim/world/gen/sites';
import { alliesNear } from '../src/sim/combat/kit';
import { Classes, Effects } from '../src/sim/registry';
import { playRun } from './world.bot';
usePace(true);
/** Versuche am Seelenrufer, ohne das Spiel zu ändern: RAUB=0.03 heilt ihn je Treffer, GELEIT=0.04 je besiegtem Gegner */
if (process.env.RAUB) Classes.get('soulcaller').base.lifesteal = Number(process.env.RAUB);
if (process.env.GELEIT) Effects.get('cls_soulcaller').onKill = ({ w, a }) => { for (const h of alliesNear(w, a, a.x, a.z, 12)) w.heal(null, h, h.stats.maxHp * Number(process.env.GELEIT)); };
const env = process.env, list = (v: string | undefined) => v?.split(','), [part, parts] = (env.PART ?? '1/1').split('/').map(Number) as [number, number], regions = list(env.REGION), kinds = list(env.KIND), want = list(env.QUEST), classes = (list(env.CLS) ?? CLASS_IDS) as ClassId[]; let job = 0;
for (const seed of (env.SEEDS ?? '1').split(',').map(Number)) for (const c of Object.values(CHAPTERS)) if (!regions || regions.includes(c.region)) for (const t of questsOf(c)) {
  if ((want && !want.includes(t.id)) || (kinds && !kinds.includes(t.kind)) || job++ % parts !== part - 1) continue;
  const site = t.sites[seed % t.sites.length]!, level = c.stages.find((s) => s.story === t)?.level ?? (t === c.boss ? c.bossLevel : c.stages[1]!.level);
  for (const cls of classes) {
    const hurt: Record<string, number> = {}; let pet = 0;
    const r = playRun({ region: siteOf(site)!.region, seed: seed * 101 + 7, cls, level: level + Number(env.OVER ?? 1), maxMin: 25, ...(env.HEIL ? { bot: { mend: true } } : {}), quest: { id: t.id, kind: t.kind, step: 'free', stage: 0, level, site, ...(t.foe ? { foe: t.foe } : {}) }, watch: (w, p, ev) => { for (const e of ev) if (e.type === 'hit') { const s = w.actor(e.srcId), d = w.actor(e.dstId); if (d === p) { const k = `${s?.defId ?? '?'}`; hurt[k] = (hurt[k] ?? 0) + e.amount / p.stats.maxHp; } else if (d?.team === 'heroes' && d !== p) pet += e.amount / p.stats.maxHp; } } });
    console.log([c.region, t.id, t.kind, seed, cls, r.phase, r.minutes, r.downs, r.deaths, Object.values(hurt).reduce((a, b) => a + b, 0).toFixed(2), pet.toFixed(2), r.stuck ? 'hängt' : '', Object.entries(hurt).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k}:${v.toFixed(1)}`).join(' ')].join(','));
  }
}
