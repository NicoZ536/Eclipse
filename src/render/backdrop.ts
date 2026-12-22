import type * as THREE from 'three';
import type { Backdrop } from '../contracts/app';
import type { EnvDeps } from './environment';
import type { Theme } from './environment/theme';
/** Eigenständige Menüszene mit Kamera; nutzt dieselben Materialien und Texturen wie die Spielwelt. */
export interface BackdropScene { scene: THREE.Scene; camera: THREE.PerspectiveCamera; theme: Theme; update(dt: number, aspect: number): void; dispose(): void }
export function createBackdrop(_b: Backdrop, _d: Omit<EnvDeps, 'scene'>): BackdropScene | null { return null; }
