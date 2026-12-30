import type { Ctx } from '../../core/module';
import { button, h } from '../../ui/dom';

/** Leerer Zustand, solange keine Szene läuft: sagt, was fehlt, und bietet den nächsten Schritt an. */
export const noScene = (ctx: Ctx, text: string): HTMLElement => { const run = (id: string) => () => void ctx.commands.run(id).catch((e) => ctx.log('error', e.message)); return h('div.wo-empty', h('p', text), h('div.ed-row', button('Szene starten …', run('scene.choose'), { icon: 'open', primary: true }), button('Neue leere Karte …', run('map.new')), button('Zuflucht', run('scene.hub')))); };
