import { Late } from '../../core/late';
import type { PanelName, Ui, View } from '../core/ctx';
import { inventoryPanel } from './inventory';
import { characterPanel } from './character';
import { pausePanel } from './pause';
import { settingsPanel } from './settings';
import { newsPanel } from './news';
import { installPanel } from './install';
import { friendsPanel } from '../social/friends';
import { personPanel } from '../social/person';
import { chatPanel } from '../social/chat';

/** Stationen, Portal, Wegweiser und Karte braucht der Titel nicht: Sie kommen, sobald das Spiel läuft, oder wenn jemand sie vorher aufschlägt */
export const far = new Late('Stationen', () => import('./far'));
const LATER: ReadonlySet<PanelName> = new Set(['smithy', 'archive', 'sanctuary', 'market', 'training', 'board', 'harbor', 'altar', 'portal', 'guide', 'shop', 'map']);
export const panelReady = (name: PanelName): boolean => !LATER.has(name) || !!far.fetch();

const PANELS: Record<PanelName, (ui: Ui, arg?: string) => View> = { inventory: inventoryPanel, character: characterPanel, map: (ui) => far.now!.mapPanel(ui), smithy: (ui, arg) => far.now!.smithyPanel(ui, arg), archive: (ui, arg) => far.now!.archivePanel(ui, arg), sanctuary: (ui, arg) => far.now!.sanctuaryPanel(ui, arg), market: (ui, arg) => far.now!.marketPanel(ui, arg), training: (ui, arg) => far.now!.trainingPanel(ui, arg), board: (ui, arg) => far.now!.boardPanel(ui, arg), harbor: (ui) => far.now!.harborPanel(ui), altar: (ui) => far.now!.altarPanel(ui), portal: (ui, arg) => far.now!.portalPanel(ui, arg), shop: (ui, arg) => far.now!.shopPanel(ui, arg), pause: pausePanel, settings: settingsPanel, guide: (ui, arg) => far.now!.guidePanel(ui, arg), news: newsPanel, install: installPanel, friends: friendsPanel, person: personPanel, chat: chatPanel };
export const createPanel = (ui: Ui, name: PanelName, arg?: string): View => PANELS[name](ui, arg);
