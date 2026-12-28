/** three liefert den Vereinfacher ohne Typen mit */
declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    simplify(indices: Uint32Array, positions: Float32Array, positionStride: number, targetIndexCount: number, targetError: number, flags?: string[]): [Uint32Array, number];
    ready: Promise<void>;
    simplifyWithAttributes(indices: Uint32Array, positions: Float32Array, positionStride: number, attributes: Float32Array, attributeStride: number, weights: number[], lock: Uint8Array | null, targetIndexCount: number, targetError: number, flags?: string[]): [Uint32Array, number];
  };
}
