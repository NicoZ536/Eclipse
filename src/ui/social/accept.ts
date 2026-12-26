import type { Invite, SocialApi } from '../../contracts/social';
import type { Ui } from '../core/ctx';
import { inMission, leaveMission } from './logic';

/** Einladung annehmen. Endet dabei eine eigene Mission, fragt das Spiel vorher nach; ist die Einladung derweil abgelaufen, sagt es das. */
export async function accept(ui: Ui, i: Invite): Promise<boolean> {
  const { app } = ui; if (inMission(app.session) && !await ui.confirm(leaveMission(i.from.name))) return false;
  if (!app.social.invites.some((x) => x.id === i.id)) { ui.audio.ui('error'); ui.toast('Diese Einladung gilt nicht mehr.', 'bad'); return false; }
  app.social.answerInvite(i.id, true); ui.audio.ui('ui_join'); ui.closeAll(); return true;
}
/** Beim Aufbruch der Gruppe mitkommen; auch dafür endet eine eigene Mission erst nach Rückfrage. */
export async function comeAlong(ui: Ui, e: NonNullable<SocialApi['embark']>): Promise<boolean> {
  const { app } = ui; if (inMission(app.session) && !await ui.confirm(leaveMission(e.name))) return false;
  if (app.social.embark?.until !== e.until) { ui.audio.ui('error'); ui.toast('Der Aufbruch ist schon vorbei.', 'bad'); return false; }
  app.social.answerEmbark(true); ui.audio.ui('ui_join'); ui.closeAll(); return true;
}
