import type * as THREE from 'three';
import type { FxCtx, FxKit } from './types';
export interface FxKitImpl extends FxKit { update(dt: number, cam: THREE.Camera): void; reset(): void; dispose(): void }
export function createKit(ctx: FxCtx): FxKitImpl { return { ctx, emit() {}, decal() {}, beam() {}, slash() {}, update() {}, reset() {}, dispose() {} }; }
