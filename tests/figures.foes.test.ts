import { MODELS, isBoss, testModels } from './figures.helper';
testModels(Object.keys(MODELS).filter((id) => !id.startsWith('npc_') && !isBoss(id)));
