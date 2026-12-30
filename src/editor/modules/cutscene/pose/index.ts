import type { PoseSeat } from '../simple/contract';
import type { Editor } from '../editor';

const whoOf = (ed: Editor, id: string) => { const x = ed.reel?.roles.find((r) => r.id === id); return x?.kind === 'part' ? x.ref : id; };
/** Platz in der Ansicht „Einfach“: Der Knopf dort öffnet dieselbe Oberfläche wie „Bewegen“ im Bild (./view.ts), sie legt sich über das Filmfenster. */
export const poseSeat: PoseSeat = {
  fits: (ed, role) => ed.desk.poses(whoOf(ed, role)),
  mount(ed, _host, role, tools) { let open = false; tools.go(() => ed.desk.start(whoOf(ed, role))); const off = ed.desk.bus.on('mode', () => { if (ed.desk.on) open = true; else if (open) { open = false; tools.back(); } }); return { draw() {}, dispose() { off(); if (ed.desk.on) ed.desk.stop(); } }; },
};
