import { Late } from '../../core/late';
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
import { installPanel } from './install';
import { friendsPanel } from '../social/friends';
import { personPanel } from '../social/person';
import { chatPanel } from '../social/chat';

/** Jagdbrett, Hafen und den Altar der vier Wege braucht der Titel nicht: Sie kommen danach, sobald die Zuflucht steht */
export const far = new Late('Jagdbrett, Hafen und Altar', () => import('./far'));
export const panelReady = (name: PanelName): boolean => (name !== 'board' && name !== 'harbor' && name !== 'altar') || !!far.fetch();

const PANELS: Record<PanelName, (ui: Ui, arg?: string) => View> = { inventory: inventoryPanel, character: characterPanel, map: mapPanel, smithy: smithyPanel, archive: archivePanel, sanctuary: sanctuaryPanel, market: marketPanel, training: trainingPanel, board: (ui, arg) => far.now!.boardPanel(ui, arg), harbor: (ui) => far.now!.harborPanel(ui), altar: (ui) => far.now!.altarPanel(ui), portal: portalPanel, pause: pausePanel, settings: settingsPanel, guide: guidePanel, news: newsPanel, install: installPanel, friends: friendsPanel, person: personPanel, chat: chatPanel };
export const createPanel = (ui: Ui, name: PanelName, arg?: string): View => PANELS[name](ui, arg);
