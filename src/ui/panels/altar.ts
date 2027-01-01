/**
 * Altar der vier Wege: vier Karten zur Wahl, daneben die eigene Figur in der gewählten Klasse und ein Blatt, das vor dem Bezahlen ehrlich sagt, was gleich bleibt,
 * was sich ändert und was es kostet. Gerechnet wird alles mit `pathPreview`, also mit demselben Schritt wie der Wechsel selbst (meta/paths.ts).
 * Auf dem Telefon quer sind es zwei Schritte: erst die Karten, dann Figur und Blatt.
 */
import '../styles/altar.css';
import { CLASS_IDS, type ClassId } from '../../contracts/ids';
import type { ItemInstance } from '../../contracts/meta';
import { BAG_FULL, INVENTORY_CAP, PATH_PRICE, pathName, pathPreview, type PathPreview } from '../../meta/actions';
import { Classes, Companions } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, redraw, type Child } from '../core/dom';
import { nbsp, num } from '../core/format';
import { engraved, icon } from '../icons/icon';
import { actBar, purse } from './buildings/shared';
import { heroStill } from './hero/still';
import { portrait } from './stations/portrait';
import { stationView, type Sheet, type StageView } from './stations/stage';
import { fold } from '../core/fold';

/** Zwei kurze Sätze je Weg: wie man kämpft und was man davon hat */
const WAYS: Record<ClassId, string> = {
  guardian: 'Du stehst ganz vorn und hältst Angriffe auf. Mit Schild oder schwerer Waffe schützt du die ganze Gruppe.',
  shade: 'Du bist schnell und schlägst aus dem Rücken zu. Du triffst oft kritisch, hältst aber wenig aus.',
  arcanist: 'Du zauberst aus der Entfernung mit Feuer, Frost und Blitz. Damit triffst du ganze Gruppen auf einmal.',
  soulcaller: 'Du rufst Geister, die für dich kämpfen. Nebenbei heilst du deine Gruppe und schwächst Gegner.',
};
const points = (n: number, kind: string) => `${num(n)} ${kind}${n === 1 ? 'punkt' : 'punkte'}`;
/** „Eschenstab, Foliant und 2 weitere“ */
export function namesOf(l: readonly ItemInstance[], most = 3): string {
  const n = l.map((i) => i.name), more = n.length - most; if (more > 1) return `${n.slice(0, most).join(', ')} und ${more} weitere`; return n.join(', ').replace(/, ([^,]*)$/, ' und $1');
}
/** Zeilen der Übersicht: [Zeichen, Überschrift, Text]. Ohne Oberfläche, damit prüfbar */
export function overview(v: PathPreview, o: { from: ClassId; to: ClassId; level: number; /** Name des Begleiters, falls er dieselbe Klasse spielt */ twin?: string | null }): [icon: string, title: string, text: string][] {
  const from = pathName(o.from), to = pathName(o.to), free = [v.attributePoints ? points(v.attributePoints, 'Attribut') : '', v.talentPoints ? points(v.talentPoints, 'Talent') : ''].filter(Boolean), out: [string, string, string][] = [];
  out.push(['check', 'Das bleibt', `Level ${o.level}, Erfahrung, Geschichte, Zuflucht, Vorräte und jeder Gegenstand.${v.stay.length ? ` ${v.stay.length === 1 ? 'Ein Teil bleibt' : `${v.stay.length} Teile bleiben`} angelegt.` : ''}`]);
  if (v.stowed.length) out.push(['bag', 'Das wandert ins Gepäck', `${namesOf(v.stowed)}.${v.bag > INVENTORY_CAP ? ` Dein Gepäck ist dann übervoll (${v.bag} von ${INVENTORY_CAP}). Es geht trotzdem nichts verloren.` : ''}${v.bag >= BAG_FULL ? ' Vor der nächsten Expedition musst du etwas verkaufen oder zerlegen.' : ''}`]);
  const wear = [v.back.length ? `Aus deinem Gepäck: ${namesOf(v.back)}.` : '', v.gifts.length ? `Vom Altar: ${namesOf(v.gifts)}. Schlicht, aber passend zu deinem Level. Verkaufen und Zerlegen bringen dafür nichts.` : ''].filter(Boolean);
  if (wear.length) out.push(['weapon', 'Das trägst du danach', wear.join(' ')]);
  out.push(['star', v.known ? `Dein früherer Stand als ${to}` : 'Deine Punkte', `${v.known ? 'Talente, Attribute und Fähigkeiten stehen wieder so wie damals.' : 'Attribute und Talente beginnen neu.'} ${free.length ? `Frei zum Verteilen: ${free.join(' und ')}.` : 'Alle Punkte sind verteilt.'}`]);
  out.push(['book', 'Deine Fähigkeiten', `Alle Fähigkeiten dieser Klasse bis Level ${o.level} sind sofort bereit. Deinen Stand als ${from} merkt sich der Altar.`]);
  if (o.twin) out.push(['training', 'Dein Begleiter', `${o.twin} kämpft auf dieselbe Weise. Bei Talla kannst du jemand anderen wählen.`]); return out;
}

export function altarPanel(ui: Ui): View {
  const { app } = ui, me = () => app.character!, figure = h('div.pa-figure'), others = () => CLASS_IDS.filter((c) => c !== me().classId);
  let seen: { key: string; v: PathPreview } | null = null;
  /** Einmal gerechnet je Stand und Klasse: Das Fenster fragt bei jedem Neuzeichnen */
  const look = (id: ClassId): PathPreview => { const key = id + JSON.stringify([app.profile.resources.gold, me()]); if (seen?.key !== key) seen = { key, v: pathPreview(app.profile, me(), id) }; return seen.v; };
  const isClass = (id: string | null): id is ClassId => CLASS_IDS.includes(id as ClassId);
  const pose = (id: ClassId) => { const c = me(), own = id === c.classId, cls = Classes.get(id); redraw(figure, [heroStill(ui, own ? c : look(id).after), h('div.pa-name', { style: `--c:${cls.color}` }, h('h3', c.name), h('p', own ? `${pathName(id)}, Level ${c.level}` : `als ${pathName(id)}`))]); };
  const card = (id: ClassId): HTMLElement => {
    const own = id === me().classId, cls = Classes.get(id), was = !own && !!me().paths?.[id];
    return h('button.pa-card', { type: 'button', class: own ? 'own' : '', style: `--c:${cls.color}`, 'aria-pressed': 'false', 'data-pick': id, 'data-fk': 'path-' + id, onclick: () => { ui.click(); view.pick(id); } },
      h('span.pa-face', portrait('hero_' + id) ?? engraved(id)), h('span.pa-words', h('b', fold(pathName(id))), h('small', nbsp(WAYS[id] ?? Classes.get(id).desc))), own ? h('em', 'Dein Weg') : was ? h('em.was', 'Schon gespielt') : null);
  };
  const list = (): Child => h('div.pa-ways.scroll', { 'data-keep': 'ways' }, h('p.pa-purpose', nbsp(`Hier kannst du für ${num(PATH_PRICE)} Gold deine Klasse wechseln. Dein Spielstand und deine Gegenstände bleiben.`)), h('div.pa-cards', CLASS_IDS.map(card)));
  async function change(id: ClassId) {
    ui.click(); const name = pathName(id), ok = await ui.confirm({ title: `${name} werden?`, text: `Du bezahlst ${num(PATH_PRICE)} Gold. Zurück kannst du jederzeit, das kostet wieder ${num(PATH_PRICE)} Gold.`, yes: 'Wechseln' }); if (!ok) return;
    const v = look(id), r = app.changeClass?.(id) ?? { ok: false }; if (!r.ok) { ui.audio.ui('error'); ui.toast(r.message ?? 'Das geht gerade nicht.', 'bad'); view.redraw(); return; }
    ui.audio.ui('ui_coin_pay'); ui.closeAll(); // Fenster zu: Die Verwandlung geschieht in der Welt
    const [own = '', ...goals] = (r.message ?? '').split(/(?: · |^)Ziel erreicht: /), free = v.attributePoints + v.talentPoints; ui.toast(`${own}.${free ? ` Unter „Charakter“ kannst du ${free === 1 ? 'einen freien Punkt' : `${free} freie Punkte`} verteilen.` : ''}`, 'good'); goals.forEach((g) => ui.toast(`Ziel erreicht: ${g}`, 'epic'));
  }
  const sheet = (pick: string | null): Sheet | null => {
    const id = isClass(pick) ? pick : null; pose(id ?? me().classId); if (!id) return null; const own = id === me().classId, cls = Classes.get(id), head = h('div.st-title', h('span.crest.pa-crest', { style: `--c:${cls.color}` }, engraved(id)), h('div', h('h3', fold(pathName(id))), h('p', cls.role)));
    if (own) return { key: id, head, brief: [h('p', nbsp(WAYS[id] ?? Classes.get(id).desc)), h('p.bl-note', `So kämpfst du gerade. Wähle einen der anderen drei Wege, um zu sehen, was sich ändert.`)] };
    const v = look(id), mate = Companions.find(app.settings.companion), twin = app.settings.companion === `c_${id}` ? mate?.name : null;
    return { key: id, head, brief: h('ul.pa-list', overview(v, { from: me().classId, to: id, level: me().level, twin }).map(([sign, title, text]) => h('li', icon(sign), h('div', h('h4', title), h('p', nbsp(text)))))),
      foot: actBar(ui, { label: 'Wechseln', icon: 'check', cost: { gold: PATH_PRICE }, block: app.classBlock || v.block, fk: 'change', run: () => void change(id) }) };
  };
  const view: StageView = stationView(ui, { id: 'altar', title: 'Altar der vier Wege', icon: 'sanctuary', name: '', role: '', said: '', face: '', purse: () => purse(ui, ['gold']) },
    [{ id: 'ways', label: 'Klasse wechseln', icon: 'sanctuary', draw: () => ({ cls: 'ways', list: list(), scene: figure }), sheet, first: () => others()[0]! }], { back: () => null });
  return view;
}
