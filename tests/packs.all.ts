/** Lädt alle Figurenpakete der Etappen (render/figures/packs.ts), bevor ein Test Figuren baut. Im Spiel kommen sie erst mit dem Gebiet. */
import { loadAllPacks } from '../src/render/figures/packs';
await loadAllPacks();
