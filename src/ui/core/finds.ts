/** Funde der laufenden Reise aus Sicht der Oberfläche: was noch lose im Bündel steckt und was der Spieler davon schon angesehen hat. */
import type { AppApi } from '../../contracts/app';
import type { ItemInstance } from '../../contracts/meta';
import { compareItem } from '../../meta/actions';
import { judge, type Verdict } from '../panels/hero/better';

type App = Pick<AppApi, 'session' | 'character' | 'profile'>;
/** Schon angesehene Funde; gilt bis zum Neuladen, danach trägt das Gepäck seine eigenen Marken. */
const seen = new Set<string>();
/** Lose Funde: gefunden, aber noch nicht angelegt. In der Zuflucht gibt es keine. */
export function runFinds(app: App): ItemInstance[] {
  const s = app.session; if (!s || s.state.run.phase === 'hub') return []; const l = s.state.run.loot[s.localId]; return l ? (l.claimed?.length ? l.items.filter((i) => !l.claimed!.includes(i.uid)) : l.items) : [];
}
export const findSeen = (uid: string): boolean => seen.has(uid);
export const markFindSeen = (uid: string): void => { seen.add(uid); };
/** Ändert sich, sobald die Zahl an der Tasche neu zu rechnen ist. */
export const newsKey = (app: App): string => { const c = app.character; return c ? `${runFinds(app).length}|${seen.size}|${c.inventory.length}|${Object.values(c.equipment).map((i) => i?.uid).join()}` : ''; };
/** Zahl an der Tasche: neue Stücke im Gepäck und ungesehene Funde. `up` = darunter etwas, das stärker macht. */
export function news(app: App): { count: number; up: boolean } {
  const c = app.character; if (!c) return { count: 0, up: false }; const list = [...c.inventory.filter((i) => i.isNew), ...runFinds(app).filter((i) => !seen.has(i.uid))]; return { count: list.length, up: list.some((i) => judge(app.profile, c, i) === 'up') };
}
/** Der ungesehene Fund, der am meisten bringt: Ihn zeigt ein Tipp auf die Tasche. */
export function bestNews(app: App): ItemInstance | null {
  const c = app.character; if (!c) return null; let best: ItemInstance | null = null, top = 0;
  for (const i of [...runFinds(app).filter((x) => !seen.has(x.uid)), ...c.inventory.filter((x) => x.isNew)]) { if (judge(app.profile, c, i) !== 'up') continue; const r = compareItem(app.profile, c, i), v = r ? r.damage + r.toughness : 0; if (v > top || !best) { top = v; best = i; } } return best;
}
/** Wo ein gemeldeter Fund jetzt steht: `own` = schon angelegt oder im Gepäck, sonst das Urteil gegenüber dem, was der Held gerade trägt. */
export function findStanding(app: App, it: ItemInstance): 'own' | Verdict {
  const c = app.character; if (!c || !app.session || app.session.state.run.phase === 'hub') return null; if (Object.values(c.equipment).some((i) => i?.uid === it.uid) || c.inventory.some((i) => i.uid === it.uid)) return 'own'; return judge(app.profile, c, it);
}
/** Ändert sich mit jedem Umrüsten. */ export const gearKey = (app: App): string => { const c = app.character; return c ? Object.values(c.equipment).map((i) => i?.uid).join() : ''; };
