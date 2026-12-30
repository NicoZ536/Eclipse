import './navigate.css';
import type { MenuItem } from '../../ui/menu';
import { moreMenu, navBar, viewCube } from './bar';
import type { Eye } from './eye';
import { Navigator } from './navigator';
import { Views } from './views';

export type { Eye } from './eye';
export { Navigator } from './navigator';
/** gemeinsam für alle Bilder */ export const views = new Views();
export interface NavOptions { /** Kürzel eines Befehls, wie es auf der Tastatur steht */ key(id: string): string; ask(value: string): Promise<string | null>; settings(): void }
/** Leiste und Würfel über einem Bild. `draw` nach jedem gezeichneten Bild rufen; die Eingaben meldet das Bild selbst an `nav`. */
export function navigation(host: HTMLElement, eye: Eye, o: NavOptions, nav = new Navigator(eye)): { nav: Navigator; menu(): MenuItem[]; draw(): void; show(on: boolean): void; hush(): void; dispose(): void } {
  const menu = () => moreMenu(nav, views, o), bar = navBar(nav, { menu, key: o.key }), cube = viewCube(nav, o.key); host.append(cube.el, bar.el); const show = (on: boolean) => { bar.el.hidden = cube.el.hidden = !on; }; show(false);
  return { nav, menu, show, hush: bar.hush, draw() { nav.frame(); if (bar.el.hidden) return; bar.draw(); cube.draw(); }, dispose() { bar.el.remove(); cube.el.remove(); } };
}
