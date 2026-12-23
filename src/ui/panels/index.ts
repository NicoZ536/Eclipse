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
import { friendsPanel } from '../social/friends';
import { personPanel } from '../social/person';
import { chatPanel } from '../social/chat';

const PANELS: Record<PanelName, (ui: Ui, arg?: string) => View> = { inventory: inventoryPanel, character: characterPanel, map: mapPanel, smithy: smithyPanel, archive: archivePanel, sanctuary: sanctuaryPanel, market: marketPanel, training: trainingPanel, portal: portalPanel, pause: pausePanel, settings: settingsPanel, guide: guidePanel, friends: friendsPanel, person: personPanel, chat: chatPanel };
export const createPanel = (ui: Ui, name: PanelName, arg?: string): View => PANELS[name](ui, arg);
