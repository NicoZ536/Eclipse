/**
 * Alle Spielstand-Aktionen der UI, gebündelt an einer Stelle. Signaturen sind Vertrag zwischen UI und „Fortschritt & Beute“.
 * Aktionen liefern eine MetaAction, die Profil/Charakter ändert oder mit { ok:false, message } ablehnt (dann bleibt alles unverändert).
 * Erreichte Ziele verbucht `withGoals` und nennt sie in der Meldung. Reine Abfragen (…Cost, …Info, describeItem, …) verändern nichts.
 */
import * as hub from './hub';
import * as inv from './inventory';
import * as path from './paths';
import * as prog from './progress';
import { withGoals } from './goals';

export type { Cost } from './common';
export { canAfford, costText, missing, resourceText } from './common';
// Ausrüstung
export const equip = withGoals(inv.equip), equipFind = withGoals(inv.equipFind), unequip = withGoals(inv.unequip), wearAll = withGoals(inv.wearAll), toggleLock = inv.toggleLock, markSeen = inv.markSeen;
export const salvage = withGoals(inv.salvage), sell = withGoals(inv.sell);
export { BAG_FULL, BAG_LIMIT, INVENTORY_CAP, canEquip, salvageValue, sellValue, slotsFor, targetSlot } from './inventory';
// Charakter
export const spendAttribute = withGoals(prog.spendAttribute), resetAttributes = withGoals(prog.resetAttributes);
export const learnTalent = withGoals(prog.learnTalent), resetTalents = withGoals(prog.resetTalents);
export const { setAbility, setUltimate, setSpecial } = prog;
export const unlockAbility = withGoals(prog.unlockAbility);
export { MAX_LEVEL, abilityCost, attributeResetCost, learnBlock, learnables, talentGate, talentResetCost, talentStatus, xpForLevel, type Learnable, type TalentState } from './progress';
// Altar der vier Wege
export const changePath = withGoals(path.changePath);
export { PATH_PRICE, pathName, pathPreview, type PathPreview } from './paths';
// Basis
export const upgradeBuilding = withGoals(hub.upgradeBuilding), upgradeItem = withGoals(hub.upgradeItem), rerollAffix = withGoals(hub.rerollAffix), rerollTrait = withGoals(hub.rerollTrait), craftItem = withGoals(hub.craftItem), commissionPiece = withGoals(hub.commissionPiece);
export const buyMarketItem = withGoals(hub.buyMarketItem), refreshMarket = withGoals(hub.refreshMarket), buySanctuary = withGoals(hub.buySanctuary), exchange = withGoals(hub.exchange);
export {
  BUILDING_NAME, buildingCost, buildingInfo, commissionCost, commissions, craftCost, craftLevel, exchangeYield, exchangeable, itemUpgradeCost, marketOffers, marketRefreshCost, maxCraftRarity, maxUpgrade,
  rerollCost, sanctuaryCost, sanctuaryList, type MarketOffer, type SanctuaryEntry,
} from './hub';
// Jagdbrett
export { harborView, orderMeal, upgradeBoat, type HarborView } from './harbor';
export { boardIn, boardList, boardRegion, pickHunt, pickJob, type BoardList } from './board';
// Anzeige
export { BESIDE, attributeHint, compareItem, describeItem, itemScore, legendaryText, statSheet, traitLines, weaponName, type ItemCompare, type ItemInfo, type ItemLine, type StatGroup, type StatRow, type TraitLine } from './stats';
export { goalList, type GoalEntry } from './goals';
export { nextSteps, onward, type NextStep } from './next';
export { SPECIALS } from '../data/specials';
// Lauf
export { DIFFICULTY_NAME, applyRunResult, canEnter, entryHint, keepShare, waitingHere, type RunOutcome } from './run';
