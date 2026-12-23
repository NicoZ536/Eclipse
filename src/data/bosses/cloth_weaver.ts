/** Mechthild, die Weberin (docs/MORGENLAND.md). Gerüst: Angriffe folgen. */
import { Enemies, reg } from '../../sim/registry';
import { bossDef } from './kit';
reg(Enemies, bossDef('cloth_weaver', 'Mechthild, die Weberin', 'Webt das Tal dunkel', 'Albrecht hat ihr gesagt, dass die Toten im Licht verschwinden. Seitdem webt sie Tücher, um sie zu beschützen.', 'Sie sitzt in der Sonne, die Hände im Schoß, und webt nichts mehr.', { hp: 6600, scale: 1.7, abilities: ['hv_sweep', 'hv_push', 'hv_slam'] }));
Enemies.get('cloth_weaver').boss!.phases = [0.5];
