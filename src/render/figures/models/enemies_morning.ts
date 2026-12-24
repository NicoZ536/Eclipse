/** Verlorene und Gesinde aus dem Land im Morgen. Aufbau je Figur in eigenen Dateien. */
import type { Builder } from './index';
import { shutterGuard } from './enemies_morning_shutter';
import { veilWalker } from './enemies_morning_veil';
import { bellFootman } from './enemies_morning_footman';
import { scarecrow } from './enemies_morning_scarecrow';
import { nightMoth } from './enemies_morning_moth';
import { candleSnuffer } from './enemies_morning_snuffer';
export const ENEMIES_MORNING: Record<string, Builder> = { veil_walker: (_l, d) => veilWalker(d), shutter_guard: (_l, d) => shutterGuard(d), night_moth: (_l, d) => nightMoth(d), candle_snuffer: (_l, d) => candleSnuffer(d), bell_footman: (_l, d) => bellFootman(d), scarecrow: (_l, d) => scarecrow(d) };
