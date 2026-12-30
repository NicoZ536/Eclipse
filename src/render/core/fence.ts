import type * as THREE from 'three';
import { waitFor, type Steps } from '../figures/core/tables';

/** So lange (ms) wird höchstens auf den Übersetzer der Grafikkarte gewartet */ export const LINK_MS = 4000;
/** Wartet, bis die Grafikkarte alles bisher Aufgetragene erledigt hat. Fragte man sie vorher etwas, stünde der Hauptfaden bis dahin still. */
export function* settled(gl: THREE.WebGLRenderer): Steps {
  const c = gl.getContext() as WebGL2RenderingContext, mark = c.fenceSync?.(c.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!mark) return; c.flush();
  try { yield* waitFor(() => c.getSyncParameter(mark, c.SYNC_STATUS) === c.SIGNALED || c.isContextLost(), LINK_MS); } finally { c.deleteSync(mark); }
}
