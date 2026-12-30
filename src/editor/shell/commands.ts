import type { Ctx } from '../core/module';
import type { Command } from '../core/commands';
import type { Start } from '../game/kit';
import { selectInput } from '../ui/controls';
import { button, chooseFile, download, h } from '../ui/dom';
import { type SceneData, blanksOf } from '../../pack/shape/scene';
import { openPalette } from './palette';
import type { Viewport } from './viewport';
import type { Layouts } from './layouts';

/** Befehle des Rahmens: Szene, Uhr, Bild, Bearbeiten, Projekt, Fenster. */
export function shellCommands(ctx: Ctx, viewport: Viewport, layouts: Layouts): Command[] {
  const { game, history, project, dialogs, selection, scene } = ctx, running = () => !!game.kit?.world, regions = () => game.kit?.catalog.regions.map((r) => r.id) ?? [];
  /** Gibt es etwas zu verlieren? Dann erst fragen. */
  const spare = async (what: string) => !project.dirty || (await dialogs.confirm({ title: 'Ungespeicherte Änderungen', text: `„${project.name}“ hat ungespeicherte Änderungen. ${what}`, ok: 'Verwerfen', danger: true }));
  const open = async (id: string) => { await project.open(id); history.clear(); if (game.kit?.world) await game.need().restart(); };
  return [
    { id: 'view.play', title: 'Spielen', group: 'Ansicht', run: () => { game.mode = 'play'; } }, { id: 'view.edit', title: 'Bearbeiten', group: 'Ansicht', run: () => { game.mode = 'edit'; } },
    { id: 'view.toggleMode', title: 'Zwischen Spielen und Bearbeiten wechseln', group: 'Ansicht', key: 'F5', always: true, run: () => { game.mode = game.mode === 'play' ? 'edit' : 'play'; } },
    { id: 'view.toggleFree', title: 'Freie Kamera ein- und ausschalten', group: 'Ansicht', key: 'F8', always: true, run: () => { const v = game.need().view; if (v.free) v.free = false; else v.takeOver(); } },
    { id: 'view.focus', title: 'Auswahl ins Bild rücken', group: 'Ansicht', key: 'F', run: () => viewport.focus() },
    { id: 'view.toggleUi', title: 'Spieloberfläche ein- und ausblenden', group: 'Ansicht', key: 'F9', always: true, run: () => viewport.toggleUi() },
    { id: 'game.togglePause', title: 'Spiel anhalten oder weiterlaufen lassen', group: 'Spiel', key: 'F6', always: true, run: () => { const c = game.need().clock; c.paused = !c.paused; } },
    { id: 'game.pause', title: 'Spiel anhalten', group: 'Spiel', run: () => { game.need().clock.paused = true; } }, { id: 'game.resume', title: 'Spiel weiterlaufen lassen', group: 'Spiel', run: () => { game.need().clock.paused = false; } },
    { id: 'game.step', title: 'Einzelschritte ausführen', group: 'Spiel', key: 'F7', always: true, args: [{ name: 'Schritte', type: 'integer', optional: true, min: 1, max: 36000 }], run: (n = 1) => game.need().clock.step(n) },
    { id: 'game.setTimeScale', title: 'Spielgeschwindigkeit setzen', group: 'Spiel', args: [{ name: 'value', type: 'number', min: 0, max: 8 }], run: (v: number) => { game.need().clock.scale = v; } },
    { id: 'scene.hub', title: 'Zuflucht öffnen', group: 'Szene', run: () => game.start({ place: 'hub' }) },
    { id: 'scene.start', title: 'Szene starten', group: 'Szene', args: [{ name: 'region', type: 'string', options: regions, strict: true }, { name: 'quest', type: 'string', optional: true, options: () => game.kit?.catalog.quests.map((q) => q.id) ?? [] }, { name: 'difficulty', type: 'string', optional: true, options: ['wanderer', 'veteran', 'nightmare', 'eclipse'], strict: true }, { name: 'seed', type: 'integer', optional: true, min: 0, max: 4294967295 }], run: (region: string, quest?: string, difficulty?: string, seed?: number) => game.start({ place: 'run', region, quest: quest || undefined, difficulty, seed } as Start) },
    { id: 'scene.choose', title: 'Szene auswählen …', group: 'Szene', key: 'Ctrl+Shift+O', run: () => chooseScene(ctx) },
    { id: 'scene.restart', title: 'Szene von vorn', group: 'Szene', key: 'Ctrl+R', always: true, when: running, run: () => game.need().restart() },
    { id: 'scene.reload', title: 'Spiel ganz neu laden, selbe Szene', group: 'Szene', key: 'Ctrl+Shift+R', always: true, run: async () => { await game.load(true); } },
    { id: 'edit.undo', title: 'Rückgängig', group: 'Bearbeiten', key: 'Ctrl+Z', when: () => history.canUndo, run: () => history.undo() }, { id: 'edit.redo', title: 'Wiederholen', group: 'Bearbeiten', key: 'Ctrl+Shift+Z', when: () => history.canRedo, run: () => history.redo() },
    { id: 'edit.deselect', title: 'Auswahl aufheben', group: 'Bearbeiten', key: 'Escape', when: () => selection.all.length > 0, run: () => selection.set(null) },
    { id: 'edit.select', title: 'Objekt auswählen', group: 'Bearbeiten', args: [{ name: 'ref', type: 'string', options: () => scene.list().slice(0, 500).map((n) => n.ref) }], run: (ref: string) => { if (!scene.get(ref)) throw new Error(`Das Objekt „${ref}“ gibt es nicht.`); selection.set(ref); } },
    { id: 'editor.search', title: 'Alles durchsuchen', group: 'Editor', key: 'Ctrl+P', always: true, run: () => openPalette(ctx) }, { id: 'editor.findObject', title: 'Objekt suchen', group: 'Editor', key: 'Ctrl+Shift+F', run: () => openPalette(ctx, 'objects') },
    { id: 'project.new', title: 'Neues Projekt', group: 'Projekt', run: async () => { if (!(await spare('Ein neues Projekt verwirft sie.'))) return; project.create(); history.clear(); if (running()) await game.need().restart(); } },
    { id: 'project.save', title: 'Projekt speichern', group: 'Projekt', key: 'Ctrl+S', run: async () => { if (project.name === 'Unbenanntes Projekt') { /* auch nach dem selbsttätigen Sichern: Das zählt nicht als Benennen */ const n = await dialogs.prompt({ title: 'Projekt speichern', label: 'Name', value: 'Mein Projekt', ok: 'Speichern' }); if (!n) return; project.rename(n); } await saveProject(ctx); } },
    { id: 'project.saveAs', title: 'Projekt speichern unter …', group: 'Projekt', key: 'Ctrl+Shift+S', run: async () => { const n = await dialogs.prompt({ title: 'Als neues Projekt speichern', label: 'Name', value: `${project.name} (Kopie)`, ok: 'Speichern' }); if (!n) return; const body = project.toJSON(); project.create(n); project.use(body); await saveProject(ctx); } },
    { id: 'project.open', title: 'Projekt öffnen …', group: 'Projekt', key: 'Ctrl+O', run: async () => {
      const list = await ctx.docs.list('project'), when = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
      await dialogs.show('Projekt öffnen', (close) => [list.length ? h('div.ed-scroll', { style: 'max-height:50vh' }, h('table.ed-table', h('tr', h('th', 'Name'), h('th', 'Gespeichert'), h('th', 'Ort'), h('th')), ...list.map((d) => h('tr', h('td', d.name), h('td', when.format(d.savedAt)), h('td', d.remote ? 'Server' : d.base ? 'Server und hier' : 'nur hier'), h('td', h('div.ed-row.end', { style: 'margin:0' }, button('Öffnen', async () => { close(); if (await spare('Beim Öffnen gehen sie verloren.')) await open(d.id).catch((e) => ctx.log('error', e.message)); }), button('Löschen', async () => { if (await dialogs.confirm({ title: `„${d.name}“ löschen?`, text: 'Das Projekt verschwindet mit allen älteren Fassungen, hier und auf dem Server.', ok: 'Löschen', danger: true })) { await ctx.docs.remove(d.id); close(); void ctx.commands.run('project.open'); } }, { danger: true }))))))) : h('p.ed-empty', 'Noch kein Projekt gespeichert.'), h('div.ed-row.end', button('Schließen', close))], true);
    } },
    { id: 'project.export', title: 'Projekt als Datei sichern', group: 'Projekt', run: () => download(`${project.name.replace(/[^\p{L}\p{N} _-]/gu, '')}.eclipse.json`, JSON.stringify({ app: 'eclipse-editor', name: project.name, body: project.toJSON() }, null, 1)) },
    { id: 'project.import', title: 'Projekt aus Datei laden …', group: 'Projekt', run: async () => { const f = await chooseFile('.json,application/json'); if (!f || !(await spare('Beim Laden gehen sie verloren.'))) return; let raw: { app?: string; name?: string; body?: unknown }; try { raw = JSON.parse(await f.text()); } catch { throw new Error('Das ist keine lesbare Projektdatei.'); } if (raw.app !== 'eclipse-editor') throw new Error('Diese Datei stammt nicht aus dem Editor.'); project.create(String(raw.name ?? f.name)); project.use(raw.body); history.clear(); if (running()) await game.need().restart(); } },
    { id: 'window.open', title: 'Fenster öffnen', group: 'Fenster', args: [{ name: 'fenster', type: 'string', options: () => ctx.dock.panels.map((p) => p.id), strict: true }], run: (id: string) => ctx.dock.open(id) },
    { id: 'window.maximize', title: 'Fenster groß stellen', group: 'Fenster', key: 'F11', always: true, run: () => ctx.dock.maximize(ctx.dock.big ?? (document.activeElement?.closest<HTMLElement>('[data-panel]')?.dataset.panel ?? 'viewport')) },
    { id: 'window.reset', title: 'Fenster zurücksetzen', group: 'Fenster', run: () => layouts.preset('scene') },
    { id: 'window.saveLayout', title: 'Fensteranordnung speichern …', group: 'Fenster', run: () => layouts.saveAs() },
    { id: 'editor.leave', title: 'Debugging-Modus verlassen', group: 'Editor', run: async () => { if (await spare('Beim Verlassen gehen sie verloren.')) { project.dirty = false; location.href = new URL('./', location.href).href; } } },
  ];
}
async function saveProject(ctx: Ctx) {
  const { project, dialogs } = ctx; try { const d = await project.save(); dialogs.toast(d.dirty ? 'Gespeichert, aber nur auf diesem Rechner: Der Server ist nicht erreichbar.' : 'Projekt gespeichert', d.dirty ? 'info' : 'good'); }
  catch (e) { if ((e as Error).name !== 'DocConflict') throw e; const how = await dialogs.choose({ title: 'In einem anderen Fenster geändert', text: 'Auf dem Server liegt inzwischen eine neuere Fassung dieses Projekts.', options: [{ value: 'copy', label: 'Meine Fassung als Kopie speichern' }, { value: 'force', label: 'Mit meiner Fassung überschreiben (die andere bleibt als ältere Fassung erhalten)', danger: true }] }); if (how === 'force') { await project.save({ force: true }); dialogs.toast('Projekt gespeichert', 'good'); } else if (how === 'copy') { const body = project.toJSON(), name = `${project.name} (Kopie)`; project.create(name); project.use(body); await project.save(); dialogs.toast('Als Kopie gespeichert', 'good'); } }
}
/** Auswahl von Gebiet, Auftrag, Schwierigkeit und Startwert */
async function chooseScene(ctx: Ctx) {
  const kit = ctx.game.need(), { catalog } = kit, at = kit.where(), pick = at.place === 'run' ? { ...at, difficulty: at.difficulty ?? 'wanderer', quest: at.quest ?? '' } : { region: catalog.regions[0]!.id, difficulty: 'wanderer' as const, quest: '', seed: undefined as number | undefined }; pick.seed = undefined;
  await ctx.dialogs.show('Szene starten', (close) => {
    const quest = selectInput(() => [{ value: '', label: 'Freie Expedition' }, ...catalog.quests.filter((q) => q.region === pick.region).map((q) => ({ value: q.id, label: q.name }))], () => pick.quest, (v) => { pick.quest = v; }, 'Auftrag'), region = selectInput(catalog.regions.map((r) => ({ value: r.id, label: r.name })), () => pick.region, (v) => { pick.region = v as typeof pick.region; pick.quest = ''; quest.refresh(); }, 'Gebiet'), grade = selectInput(catalog.difficulties.map((d) => ({ value: d.id, label: d.name })), () => pick.difficulty, (v) => { pick.difficulty = v as typeof pick.difficulty; }, 'Schwierigkeit'), seed = h<HTMLInputElement>('input.ed-in', { type: 'text', inputmode: 'numeric', placeholder: 'zufällig', 'aria-label': 'Startwert' });
    const row = (label: string, el: HTMLElement, hint?: string) => h('div.ed-field', { style: 'padding:3px 0' }, h('span.ed-lab', { title: hint ?? label }, label), el), go = (s: Start) => { close(); ctx.game.start(s).catch((e) => ctx.log('error', e.message)); };
    const own = blanksOf(ctx.project.raw<SceneData>('scene')), mine = selectInput([{ value: '', label: 'keine' }, ...own.map((m) => ({ value: m.key, label: m.blank.title }))], () => '', (v) => { const m = own.find((q) => q.key === v); if (m) go({ place: 'run', region: m.region as typeof pick.region, difficulty: pick.difficulty, seed: m.seed }); }, 'Eigene Karte');
    return [...(own.length ? [row('Eigene Karte', mine.el, 'Startet sofort')] : []), row('Gebiet', region.el), row('Auftrag', quest.el), row('Schwierigkeit', grade.el), row('Startwert', seed, 'Gleicher Startwert = genau dieselbe Karte'), h('div.ed-row.end', button('Zuflucht', () => go({ place: 'hub' })), button('Hauptmenü', () => go({ place: 'title' })), button('Neue leere Karte …', () => { close(); void ctx.commands.run('map.new').catch((e) => ctx.log('error', e.message)); }), h('span.ed-grow'), button('Abbrechen', close), button('Starten', () => { const n = seed.value.trim() ? Number(seed.value) : undefined; if (n !== undefined && !(Number.isInteger(n) && n >= 0 && n < 2 ** 32)) { ctx.dialogs.toast('Der Startwert muss eine ganze Zahl ab 0 sein.', 'bad'); return; } go({ place: 'run', region: pick.region, difficulty: pick.difficulty, quest: pick.quest || undefined, seed: n }); }, { primary: true }))];
  });
}
