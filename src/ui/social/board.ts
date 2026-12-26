/** Wartetafel des Aufbruchs: wohin es geht, wer schon zugesagt hat und auf wen noch gewartet wird. Alle, die mitkommen, sehen dieselbe. */
import type { Muster } from '../../contracts/social';
import type { Ui } from '../core/ctx';
import { h } from '../core/dom';
import { mateColor } from '../core/party';
import { loadRing } from '../core/ring';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { face } from '../panels/stations/portrait';
import { hurryLabel, musterRows, musterTitle, ownMark, type MusterRow } from './boardlogic';
import { nameTag } from './parts';
import { placeText } from './words';

const SIGN: Partial<Record<MusterRow['mark'], string>> = { lead: 'portal', yes: 'check', here: 'check', no: 'close', lost: 'close' };

function person(r: MusterRow, color: string): HTMLElement {
  const sign = SIGN[r.mark], cls = r.member.hero?.classId;
  return h('li.mu-one', { 'data-mark': r.mark, style: `--c:${color}` }, h('span.mu-face', (cls && face(`hero_${cls}`)) || icon(cls ?? 'person'), h('i.mu-sign', sign ? icon(sign) : loadRing())), h('span.mu-name', nameTag(r.name), h('small', r.text)));
}

/** Karte für `Notices`. `ring` zeigt die Frist an, null = keine; `say` liest die Sprachausgabe vor. */
export function musterCard(ui: Ui, m: Muster, ring: HTMLElement | null): { el: HTMLElement; ring: HTMLElement | null; say: string } {
  const { app } = ui, party = app.social.party, rows = musterRows(m, party), title = musterTitle(m, rows), place = placeText(m.region, m.difficulty, m.quest), mark = ownMark(m, party), hurry = hurryLabel(rows);
  const acts = m.phase !== 'ask' ? [] : mark === 'lead'
    ? [btn(ui, 'Abbrechen', () => app.cancelDeparture?.(), { tone: 'quiet', cls: 'soc-act', title: 'Aufbruch abbrechen', fk: 'muster-off' }), hurry ? btn(ui, hurry, () => app.departNow?.(), { tone: 'primary', cls: 'soc-act', fk: 'muster-go', title: hurry === 'Jetzt aufbrechen' ? 'Jetzt aufbrechen, ohne auf die anderen zu warten' : 'Allein aufbrechen, ohne zu warten' }) : null]
    : [btn(ui, 'Doch hierbleiben', () => app.social.answerEmbark(false), { tone: 'quiet', cls: 'soc-act', fk: 'muster-stay' })];
  const el = h('div.soc-card.muster', { role: 'group', 'aria-label': `Aufbruch: ${place}` },
    h('div.mu-head', h('span.soc-dial', ring ?? loadRing(), icon('portal'), ring ? h('b.soc-sec.tnum', { 'aria-hidden': 'true' }) : null), h('span.soc-who', nameTag(title), h('small', place))),
    h('ul.mu-crew', { 'aria-label': 'Deine Gruppe', 'data-n': String(rows.length) }, rows.map((r) => person(r, mateColor(party!, r.id)))), acts.length ? h('div.mu-acts', acts) : null);
  return { el, ring, say: `${title}. ${place}` };
}
