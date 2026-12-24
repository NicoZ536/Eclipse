/** Heimweg nach der Jagd: Mit dem Kettenglied darf man heim, der Boss des Gebiets ist freiwillig. Das Portal nennt beides, und wer wählt, wählt für die Gruppe wie an jedem Heimweg. */
import type { Actor, Interactable } from '../../../contracts/sim';
import { CAPTAINS } from '../../../data/hunts/captains';
import { jobById } from '../../../data/hunts/jobs';
import { DialogHandlers, Enemies, Regions } from '../../registry';
import type { World } from '../../World';
import { showDialog } from '../dialogs';
import { fightIn, roomById } from '../encounters';
import { openExit } from '../quests';
import { huntOnly } from '../quiet';

const gateOf = (w: World) => w.state.interactables.find((i) => i.kind === 'exit_portal' && i.data.hunt);
/** Öffnet das Portal im Versteck, solange der Boss noch steht. Im Auftrag eines Kapitels führt erst dessen Ende heim. */
export function openHome(w: World, roomId: number) {
  const r = roomById(w, roomId); if (!r || gateOf(w) || !huntOnly(w.state.run)) return; const i = openExit(w, r.x + 2.6, r.z + 1.2, roomId); i.prompt = 'Heim mit dem Kettenglied'; i.data = { ...i.data, hunt: true };
}
/** Während des Bosskampfs geht niemand heim, danach steht das Portal beim Boss. */
export function tendHome(w: World) { const i = gateOf(w); if (i && w.state.run.bossDown) w.state.interactables = w.state.interactables.filter((o) => o !== i); }
export const homeOpen = (w: World, i: Interactable) => !w.state.run.bossId && !fightIn(w, i.roomId);

export function askHome(w: World, i: Interactable, by: Actor) {
  const run = w.state.run, boss = Enemies.find(Regions.get(w.state.spec.regionId).boss ?? '')?.name ?? 'Der Boss', name = run.hunt ? CAPTAINS[run.hunt.id].name.split(',')[0] : 'Der Hauptmann', open = (run.jobs ?? []).filter((j) => j.state === 'open').map((j) => jobById(j.id)?.title).filter((t) => !!t);
  showDialog(w, by.id, { id: `hunt_home_${i.id}`, kind: 'choice', title: 'Der Heimweg ist offen', text: `${name} ist besiegt, die Jagd ist geschafft.${w.players.length > 1 ? ' Du entscheidest für alle.' : ''}`, options: [
    { id: 'home', label: 'Heim mit dem Kettenglied', desc: `Ihr behaltet alles, was ihr gefunden habt.${open.length ? ` Der Auftrag „${open.join('“ und „')}“ zählt aber erst nach dem Boss.` : ''}`, tone: 'good' },
    { id: 'on', label: 'Weiter zum Boss', desc: `${boss} bringt noch mehr Beute und den Sieg im Gebiet. Fallt ihr dabei, verliert ihr einen Teil der Vorräte. Das Portal bleibt offen.`, tone: 'neutral' },
  ] }, 'hunt_home', { gate: i.id });
}
DialogHandlers.add('hunt_home', (w, _pid, option, data) => { const i = gateOf(w); if (option === 'home' && i && i.id === data.gate && homeOpen(w, i)) w.endRun(true); });
