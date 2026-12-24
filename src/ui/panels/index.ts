import type { PanelName, Ui, View } from '../core/ctx';
import { inventoryPanel } from './inventory';
import { characterPanel } from './character';
import { mapPanel } from './map';
import { smithyPanel } from './smithy';
import { archivePanel } from './archive';
import { sanctuaryPanel } from './sanctuary';
import { marketPanel } from './market';
import { trainingPanel } from './training';
import { portalPanel } from './portal';
import { pausePanel } from './pause';
import { settingsPanel } from './settings';
import { guidePanel } from './guide';
import { newsPanel } from './news';
import { boardPanel } from './board';
import { harborPanel } from './harbor';

const PANELS: Record<PanelName, (ui: Ui, arg?: string) => View> = { inventory: inventoryPanel, character: characterPanel, map: mapPanel, smithy: smithyPanel, archive: archivePanel, sanctuary: sanctuaryPanel, market: marketPanel, training: trainingPanel, board: boardPanel, harbor: harborPanel, portal: portalPanel, pause: pausePanel, settings: settingsPanel, guide: guidePanel, news: newsPanel };
export const createPanel = (ui: Ui, name: PanelName, arg?: string): View => PANELS[name](ui, arg);
