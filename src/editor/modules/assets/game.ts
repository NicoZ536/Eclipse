import type { Kit } from '../../game/kit';
import { packFiles } from '../../../pack/files';
export type AssetPart = ReturnType<typeof create>;
function create(_kit: Kit) { return { provide: (id: string, url: string) => packFiles.set(id, url), readModel: async (_b: Uint8Array): Promise<{ tris: number; bones: number; height: number }> => { throw new Error('Modelle kommen gleich.'); } }; }
export default create;
