import type { Ui } from '../core/ctx';
import { together } from '../account/access';

/** Einladungslink einlösen: erst anmelden, dann ans Feuer und in die Gruppe. Der Code bleibt bis dahin in `app.invite` liegen, auch über eine Anmeldung hinweg. false = abgebrochen */
export async function followInvite(ui: Ui): Promise<boolean> {
  let went = false; await together(ui, () => { const { app } = ui, code = app.invite; went = true; if (code) app.social.useLink?.(code); app.enterHub(); }); return went;
}
