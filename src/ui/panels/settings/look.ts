import type { AudioOutput, QualityChoice } from '../../../contracts/meta';
import type { Ui } from '../../core/ctx';
import { h, setText } from '../../core/dom';
import { btn } from '../../core/widgets';
import { KEEP } from './keep';
import type { Page } from './folio';
import { choiceField, group, percent, sliderField, toggleField } from './fields';

const TIER = { low: 'Niedrig', medium: 'Mittel', high: 'Hoch' } as const;

export function graphicsPage(ui: Ui): Page {
  const live = h('p.set-note'), quality = choiceField<QualityChoice>(ui, 'Bildqualität', '„Auto“ passt die Grafik an die Leistung deines Geräts an.', [{ id: 'auto', label: 'Auto' }, { id: 'low', label: 'Niedrig' }, { id: 'medium', label: 'Mittel' }, { id: 'high', label: 'Hoch' }], (s) => s.quality, (s, v) => { s.quality = v; });
  const rate = choiceField<'auto' | '60' | 'max'>(ui, 'Bildrate', '„Auto“ passt sich deinem Gerät an. „60“ hält es kühler und schont den Akku.', [{ id: 'auto', label: 'Auto' }, { id: '60', label: '60' }, { id: 'max', label: 'So hoch wie möglich' }], (s) => s.frameRate ?? 'auto', (s, v) => { s.frameRate = v; });
  const report = ui.render.report ? h('div.set-actions', btn(ui, 'Leistungsbericht kopieren', () => void ui.copy(ui.render.report!(), 'Bericht kopiert. Du kannst ihn jetzt einfügen.'), { icon: 'copy', tone: 'quiet', fk: 'perf-copy' })) : null;
  const picture = group('Bild', [quality, rate, toggleField(ui, 'Bildrate anzeigen', undefined, (s) => s.showFps, (s, v) => { s.showFps = v; }),
    sliderField(ui, 'Kameraabstand', ui.input.touch ? 'Im Spiel auch mit zwei Fingern.' : 'Im Spiel auch mit dem Mausrad.', { min: 0.75, max: 1.35, step: 0.05, show: percent }, (s) => s.cameraZoom, (s, v) => { s.cameraZoom = v; })], undefined, [live, report]);
  const motion = group('Kampfgefühl', [toggleField(ui, 'Schadenszahlen', undefined, (s) => s.damageNumbers, (s, v) => { s.damageNumbers = v; }),
    sliderField(ui, 'Kamerabeben', 'Die Kamera wackelt bei schweren Treffern.', { min: 0, max: 1.5, step: 0.1, show: (v) => (v ? percent(v) : 'Aus') }, (s) => s.shake, (s, v) => { s.shake = v; })]);
  let t = 0; const measure = () => { const p = ui.render.perf; setText(live, `Gerade: ${TIER[p.tier]}, ${Math.round(p.fps)} Bilder pro Sekunde.${p.held ? ' Dein Gerät lässt im Moment nur 30 zu: Es ist warm oder der Stromsparmodus ist an.' : ''}`); }; measure();
  return { el: h('div.set-cols', picture.el, motion.el), sync: () => { picture.sync(); motion.sync(); }, frame: (dt) => { if ((t += dt) > 0.5) { t = 0; measure(); } } };
}

export function soundPage(ui: Ui): Page {
  const vol = (label: string, key: 'master' | 'music' | 'sfx' | 'voice' | 'ambience', hint?: string) => sliderField(ui, label, hint, { min: 0, max: 1, step: 0.05, show: (v) => (v ? percent(v) : 'Aus'), done: () => { if (key === 'sfx' || key === 'master') ui.audio.ui('success'); } }, (s) => s.volume[key] ?? 0.7, (s, v) => { s.volume[key] = v; });
  const g = group('Lautstärke', [toggleField(ui, 'Stumm', 'Schaltet den Ton ganz aus. Die Regler bleiben, wie sie sind.', (s) => s.muted, (s, v) => { s.muted = v; }), vol('Gesamt', 'master'), vol('Musik', 'music'), vol('Klänge', 'sfx', 'Treffer, Schritte, Zauber und Beute.'), vol('Umgebung', 'ambience', 'Wind, Wasser, Feuer und ferne Rufe.'), vol('Stimmen', 'voice', 'Kurze Laute von Personen, Begleitern und Bossen.')], ui.input.touch ? KEEP.mute : undefined);
  const out = group('Wiedergabe', [
    choiceField<AudioOutput>(ui, 'Ausgabe', 'Kopfhörer spielen auch die tiefen Schläge.', [{ id: 'speaker', label: ui.input.touch ? 'Handy' : 'Lautsprecher' }, { id: 'headphones', label: 'Kopfhörer' }], (s) => s.audioOutput ?? (matchMedia('(pointer: coarse)').matches ? 'speaker' : 'headphones'), (s, v) => { s.audioOutput = v; }),
    choiceField<'full' | 'calm'>(ui, 'Klangdichte im Kampf', 'Ruhig lässt Beiwerk weg. Gefahr und eigene Treffer bleiben.', [{ id: 'full', label: 'Voll' }, { id: 'calm', label: 'Ruhig' }], (s) => s.soundDensity ?? 'full', (s, v) => { s.soundDensity = v; })]);
  return { el: h('div.set-cols', g.el, out.el), sync: () => { g.sync(); out.sync(); } };
}

const SCALES = [{ id: '0.85', label: 'Klein' }, { id: '1', label: 'Normal' }, { id: '1.15', label: 'Groß' }, { id: '1.3', label: 'Sehr groß' }];
export function displayPage(ui: Ui): Page {
  const scale = choiceField(ui, 'Größe der Oberfläche', undefined, SCALES, (s) => SCALES.reduce((a, b) => (Math.abs(+b.id - (s.uiScale ?? 1)) < Math.abs(+a.id - (s.uiScale ?? 1)) ? b : a)).id, (s, v) => { s.uiScale = +v; });
  const read = group('Lesbarkeit', [scale, toggleField(ui, 'Hoher Kontrast', 'Dunklere Flächen, hellere Schrift, kräftigere Linien.', (s) => !!s.highContrast, (s, v) => { s.highContrast = v; }),
    toggleField(ui, 'Weniger Bewegung', 'Kamera, Übergänge und Texte bewegen sich weniger.', (s) => s.reducedMotion, (s, v) => { s.reducedMotion = v; }),
    toggleField(ui, 'Untertitel', 'Zeigt in Filmszenen mit, was gesprochen wird.', (s) => s.subtitles !== false, (s, v) => { s.subtitles = v; })]);
  const hints = group('Einführung', [toggleField(ui, 'Hinweise anzeigen', 'Kurze Erklärungen, wenn etwas zum ersten Mal passiert.', (s) => s.hints !== false, (s, v) => { s.hints = v; })], undefined,
    h('div.set-actions', ui.app.prolog?.canWatch ? btn(ui, 'Anfangsfilm ansehen', () => { ui.closeAll(); ui.app.prolog?.watch(); }, { icon: 'eclipse', tone: 'quiet' }) : null, btn(ui, 'Hinweise erneut zeigen', () => { ui.app.updateSettings((s) => { s.seenHints = []; s.hints = true; }); ui.toast('Alle Hinweise werden wieder angezeigt.', 'good'); }, { icon: 'refresh', tone: 'quiet' })));
  const others = group('Miteinander', [toggleField(ui, 'Andere Spieler in der Zuflucht zeigen', 'Aus heißt: Du siehst dort nur dich und deine Leute vom Lager.', (s) => s.showOthers !== false, (s, v) => { s.showOthers = v; }),
    toggleField(ui, 'Nachrichten anzeigen', 'Aus heißt: Geschriebenes bleibt verborgen. Schnellnachrichten siehst du weiterhin.', (s) => s.chat !== false, (s, v) => { s.chat = v; })]);
  return { el: h('div.set-cols', read.el, h('div', others.el, hints.el)), sync: () => { read.sync(); others.sync(); hints.sync(); } };
}
