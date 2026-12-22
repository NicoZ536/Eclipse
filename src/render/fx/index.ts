import type * as THREE from 'three';
import type { GameSession } from '../../contracts/app';
import type { SimEvent } from '../../contracts/sim';
import type { QualitySettings } from '../quality';
/** Projektile, Zonen, Telegraphen, Partikel, Beute, Schadenszahlen-Anker. Paket „Umgebung, Effekte & Performance“. */
export interface Fx { handle(e: SimEvent, s: GameSession): void; update(dt: number, s: GameSession | null, cam: THREE.Camera): void; dispose(): void }
export function createFx(_scene: THREE.Scene, _q: QualitySettings): Fx { return { handle() {}, update() {}, dispose() {} }; }
