import type { Ctx } from './module';

/** Gibt es etwas zu verlieren? Dann erst fragen: sichern, verwerfen oder bleiben. `true` = weiter. */
export async function spare(ctx: Ctx): Promise<boolean> {
  const { project, dialogs, commands } = ctx; if (!project.dirty) return true;
  const how = await dialogs.choose({ title: 'Ungespeicherte Änderungen', text: `„${project.name}“ hat ungespeicherte Änderungen. Ohne Speichern gehen sie verloren.`, options: [{ value: 'save', label: 'Speichern und weiter' }, { value: 'drop', label: 'Verwerfen', danger: true }] });
  if (how !== 'save') return how === 'drop'; /* Wer beim Namen abbricht, hat nicht gespeichert und bleibt */ await commands.run('project.save'); return !project.dirty;
}
