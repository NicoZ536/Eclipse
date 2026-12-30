import type { Applier, SimHost } from '../section';
import { frame } from '../scripting/rules';
import { type GameData, shape } from '../shape/game';
import { cardDef, compileCard } from '../shape/game/cards';
import { setRuleCards } from './scripts';

/** Spielregeln für Eclipse: Karten werden zu Blaupausen, eigene Werte zum Stand der Welt. Ein eigenes Spiel läuft auf seinem eigenen Kern (src/pack/game) und lässt Eclipse, wie es ist. */
const applier: Applier<GameData, SimHost> = {
  shape,
  mount() {
    frame.data = shape.empty();
    return { set(data, world) { frame.data = data; for (const f of frame.heard) f(); setRuleCards(data.kind === 'own' ? null : data.cards.filter((c) => c.on && cardDef(c.card)?.eclipse).flatMap((c) => compileCard(c) ?? []), world); } };
  },
  verify: (d) => (d.kind === 'own' ? [{ level: 'error', text: 'Ein eigenes Spiel lässt sich nicht in Eclipse einspielen. Gib es unter „Als eigenes Spiel ausgeben“ als Paket aus.' }] : d.cards.filter((c) => c.on && !cardDef(c.card)?.eclipse).map((c) => ({ level: 'warn' as const, text: `Die Regel „${cardDef(c.card)?.title ?? c.card}“ gibt es nur in eigenen Spielen.` }))),
};
export default applier;
