/** Albrecht, der Haushofmeister (docs/MORGENLAND.md). Gerüst: Angriffe folgen. */
import { Enemies, reg } from '../../sim/registry';
import { bossDef } from './kit';
reg(Enemies, bossDef('house_steward', 'Albrecht, der Haushofmeister', 'Hält das Sommerhaus dunkel', 'Er hat Linns Schlitten bei Schnee losgeschickt. Im Licht erinnert er sich daran, darum schließt er jeden Laden.', 'Er sitzt am offenen Fenster und sieht zu, wie die Sonne über das Tal steigt.', { hp: 9800, scale: 2.2, abilities: ['hv_sweep', 'hv_push', 'hv_slam'] }));
