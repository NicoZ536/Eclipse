import type { PanelDef } from '../../core/module';
import { button, clear, h, iconButton } from '../../ui/dom';
import { openMenu } from '../../ui/menu';
import { selectInput } from '../../ui/controls';
import { CAT_MATERIAL, type ShaderText } from '../../../pack/shape/materials';
import type { ShaderFault } from '../../../pack/view/materials/compile';
import { SNIPPETS, appendToMain, changedLines, dense, tidyGlsl, tokens } from './glsl';
import type { Model } from './model';

type Side = 'fragment' | 'vertex'; const ROW = 18;
interface Draft { text: ShaderText; /** Text des Spiels, lesbar umbrochen */ game: ShaderText; raw: ShaderText; id: string }
const LIVE_MS = 450;

/** Quelltext des gewählten Materials. Ins Bild kommt nur, was die Grafikkarte übersetzt und was das Bild nicht zerstört; bis dahin zeigt es den letzten gültigen Stand. */
export const shaderPanel = (m: Model): PanelDef => ({
  id: 'materials.shader', title: 'Shader', icon: 'script', group: 'create', home: 'bottom', min: { w: 260, h: 160 },
  mount(host, view) {
    const { ctx } = m, drafts = new Map<string, Draft>(); let key: string | null = null, variant = '', side: Side = 'fragment', auto = true, faults: ShaderFault[] = [], state: { tone: 'good' | 'bad' | 'info'; text: string } = { tone: 'info', text: '' }, timer = 0, changed = new Set<number>(), inside: boolean[] = [];
    host.classList.add('mat'); const area = h<HTMLTextAreaElement>('textarea.sh-in', { spellcheck: 'false', autocomplete: 'off', wrap: 'off', 'aria-label': 'Quelltext des Shaders' }), ink = h('div.sh-ink', { 'aria-hidden': 'true' }), gutter = h('div.sh-gutter', { 'aria-hidden': 'true' }), box = h('div.sh-box', gutter, h('div.sh-pane', ink, area)), errors = h('div.sh-errors', { role: 'status' }), bar = h('div.ed-bar-row.sh-bar'), empty = h('p.ed-empty', 'Wähle ein Material im Fenster „Material“ oder klicke im Bild darauf.');
    const find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Im Text suchen …', 'aria-label': 'Im Text suchen' }); host.append(bar, empty, box, errors);
    const slot = () => `${key}/${variant}`, draft = () => drafts.get(slot()), put = (d: Draft, v: string) => { d.text = { ...d.text, [side]: v }; };
    /** Nur die sichtbaren Zeilen werden gezeichnet: Weltmaterialien haben Hunderte. */
    const draw = () => {
      const lines = area.value.split('\n'), from = Math.max(0, Math.floor(area.scrollTop / ROW) - 2), to = Math.min(lines.length, Math.ceil((area.scrollTop + area.clientHeight) / ROW) + 2), bad = new Map<number, ShaderFault>(); for (const f of faults) if (f.stage === side && f.line) bad.set(f.line, f);
      clear(ink, ...lines.slice(from, to).map((l, i) => { const n = from + i + 1, f = bad.get(n); return h('div', { class: f ? 'bad' : '' }, ...tokens(l, inside[from + i]).list.map((t) => (f?.token && t.text.trim() === f.token ? h('u', t.text) : t.kind === 'plain' && f?.token && t.text.includes(f.token) ? h('u', t.text) : h(`span.${t.kind}`, t.text))), '​'); })); ink.style.transform = `translate(${-area.scrollLeft}px, ${from * ROW - area.scrollTop}px)`;
      clear(gutter, h('div', { style: `transform:translateY(${from * ROW - area.scrollTop}px)` }, ...lines.slice(from, to).map((_, i) => { const n = from + i + 1, f = bad.get(n); return h('div', { class: `${f ? 'bad' : ''} ${changed.has(n) ? 'mod' : ''}`, title: f?.text }, String(n)); })));
    };
    /** Welche Zeilen beginnen in einem Kommentar? */ const scan = () => { let open = false; inside = area.value.split('\n').map((l) => { const was = open; if (open || l.includes('/*')) open = tokens(l, open).inside; return was; }); const d = draft(); changed = d ? changedLines(area.value, d.game[side]) : new Set(); };
    const status = () => {
      const d = draft(), saved = key ? m.data.edits[key]?.shaders?.[variant] : undefined, same = !!d && d.text.fragment === d.game.fragment && d.text.vertex === d.game.vertex, open = !!d && !(saved ? saved.fragment === d.text.fragment && saved.vertex === d.text.vertex : same); apply.disabled = !d || !open; apply.classList.toggle('primary', open); undo.disabled = !open; original.disabled = !d || (same && !saved);
      clear(errors, h(`p.${state.tone}`, state.text || (saved ? 'Eigener Shader im Bild' : 'Shader des Spiels')), ...faults.map((f) => h('button', { type: 'button', onclick: () => { if (f.stage !== side) swap(f.stage); if (f.line) goto(f.line); } }, h('b', f.line ? `${f.stage === 'vertex' ? 'Form' : 'Fläche'}, Zeile ${f.line}` : 'Allgemein'), ` ${f.text}`)));
    };
    const goto = (line: number) => { const lines = area.value.split('\n'), at = lines.slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0); area.focus(); area.setSelectionRange(at, at + (lines[line - 1]?.length ?? 0)); area.scrollTop = Math.max(0, (line - 1) * ROW - area.clientHeight / 2); draw(); };
    const swap = (s: Side) => { side = s; area.value = draft()?.text[s] ?? ''; area.scrollTop = area.scrollLeft = 0; scan(); tools(); draw(); status(); };

    /** Prüft und übernimmt. `asked`: ausdrücklich verlangt, dann auch Rückfragen */
    const commit = async (asked: boolean) => {
      clearTimeout(timer); const d = draft(), k = key, v = variant; if (!d || !k || !m.ready) return; const same = d.text.fragment === d.game.fragment && d.text.vertex === d.game.vertex; if (same) { faults = []; state = { tone: 'info', text: '' }; if (m.data.edits[k]?.shaders?.[v]) m.put(k, 'shaders', v, undefined, 'Shader zurücksetzen'); draw(); status(); return; }
      let r; try { r = m.part.test(k, v, d.text); } catch (e) { state = { tone: 'bad', text: e instanceof Error ? e.message : String(e) }; faults = []; draw(); status(); return; } faults = r.faults;
      if (faults.length) state = { tone: 'bad', text: `${faults.length === 1 ? 'Ein Fehler' : `${faults.length} Fehler`}. Das Bild zeigt weiter den letzten gültigen Stand.` };
      else if (r.broken) state = { tone: 'bad', text: 'Der Shader rechnet mit ungültigen Werten (etwa durch 0 geteilt); sie würden das ganze Bild schwarz färben. Nicht übernommen.' };
      else if (r.dark > 0.5 && !(asked && (await ctx.dialogs.confirm({ title: 'Das Bild würde fast ganz schwarz', text: `Mit diesem Shader würden ${Math.round(r.dark * 100)} % des Bildes schwarz.`, ok: 'Trotzdem übernehmen' })))) state = { tone: 'bad', text: `Damit würden ${Math.round(r.dark * 100)} % des Bildes schwarz. Nicht übernommen${asked ? '' : '; Strg+Enter übernimmt es trotzdem'}.` };
      else { m.put(k, 'shaders', v, { ...d.text }, 'Shader'); state = { tone: 'good', text: 'Übersetzt und im Bild' }; } draw(); status();
    };
    const apply = button('Übernehmen', () => void commit(true), { title: 'Übersetzen und ins Bild setzen (Strg+Enter)' }), undo = button('Verwerfen', () => { const d = draft(); if (!d) return; const saved = m.data.edits[key!]?.shaders?.[variant]; d.text = saved ? { ...saved } : { ...d.game }; faults = []; state = { tone: 'info', text: '' }; swap(side); }, { title: 'Zurück zum Stand, der im Bild ist' }), original = button('Original', () => { const d = draft(); if (!d) return; d.text = { ...d.game }; swap(side); void commit(true); }, { title: 'Shader des Spiels wiederherstellen' });
    const live = h<HTMLInputElement>('input', { type: 'checkbox' }); live.checked = auto; live.onchange = () => { auto = live.checked; };
    const tools = () => { const l = m.key ? m.info()?.variants ?? [] : [], pick = selectInput(l.map((x) => ({ value: x.id, label: `Fassung: ${x.label}` })), () => variant, (v) => { variant = v; load(); }, 'Fassung'); const tab = (s: Side, label: string, hint: string) => h('button', { type: 'button', title: hint, 'aria-pressed': String(side === s), onclick: () => swap(s) }, label);
      clear(bar, h('b.mat-name', key ? m.nameOf(key) : 'Shader'), l.length > 1 ? pick.el : null, h('div.ed-seg.text', tab('fragment', 'Fläche', 'Fragment-Shader: Farbe jedes Bildpunkts'), tab('vertex', 'Form', 'Vertex-Shader: Lage jedes Punkts')), apply, undo, original, h('label.ed-inline', { title: 'Prüft beim Tippen und übernimmt, sobald es übersetzt' }, live, 'beim Tippen'), h('span.ed-grow'), find, iconButton('plus', 'Vorlage einfügen', (e) => openMenu(SNIPPETS.map((s) => ({ label: s.label, disabled: side !== 'fragment' || (!!s.needs && !s.needs.test(area.value)), run: () => { const t = appendToMain(area.value, s.code); if (t) replace(t); else ctx.dialogs.toast('In diesem Text gibt es kein Hauptprogramm.', 'bad'); } })), e.clientX, e.clientY)), iconButton('layout', 'Text ordnen: eine Anweisung je Zeile', () => replace(tidyGlsl(area.value)))); };
    /** Ersetzt den Text so, dass Strg+Z im Feld ihn zurückholt */
    const replace = (v: string) => { area.focus(); area.select(); if (!document.execCommand('insertText', false, v)) { area.value = v; input(); } };
    const input = () => { const d = draft(); if (!d) return; put(d, area.value); scan(); draw(); state = { tone: 'info', text: 'Geändert, noch nicht übernommen' }; status(); clearTimeout(timer); if (auto) timer = window.setTimeout(() => void commit(false), LIVE_MS); };
    const load = () => {
      const k = m.key; key = k; faults = []; state = { tone: 'info', text: '' }; const src = k && m.ready ? m.part.source(k, variant || undefined) ?? m.part.source(k) : null; empty.hidden = !!src; box.hidden = !src; errors.hidden = !src; if (!src || !k) { variant = ''; empty.textContent = k ? `„${m.nameOf(k)}“ ist gerade nicht in der Szene.` : 'Wähle ein Material im Fenster „Material“ oder klicke im Bild darauf.'; clear(bar, h('b.mat-name', 'Shader')); return; }
      variant = src.id; area.readOnly = m.spared(k); if (area.readOnly) state = { tone: 'info', text: CAT_MATERIAL }; if (!drafts.has(slot())) { const nice = (t: string) => (dense(t) ? tidyGlsl(t) : t), game = { vertex: nice(src.vertex), fragment: nice(src.fragment) }, saved = m.data.edits[k]?.shaders?.[variant]; drafts.set(slot(), { id: variant, raw: src, game, text: saved ? { ...saved } : { ...game } }); } faults = m.part.live.faults.get(slot()) ?? []; swap(side);
    };
    area.addEventListener('input', input); area.addEventListener('scroll', draw, { passive: true }); view.onResize(draw);
    area.addEventListener('keydown', (e) => { e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); void commit(true); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); find.focus(); find.select(); } else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); document.execCommand('insertText', false, '  '); } });
    const seek = () => { const q = find.value.toLowerCase(); if (!q) return; const t = area.value.toLowerCase(), i = t.indexOf(q, area.selectionEnd), at = i < 0 ? t.indexOf(q) : i; if (at < 0) { ctx.dialogs.toast(`„${find.value}“ kommt nicht vor.`); return; } area.setSelectionRange(at, at + q.length); area.scrollTop = Math.max(0, (t.slice(0, at).split('\n').length - 1) * ROW - area.clientHeight / 2); draw(); }; find.addEventListener('keydown', (e) => { if (e.key === 'Enter') { seek(); area.focus(); } });
    const follow = () => { if (view.visible && (m.key !== key || (!box.hidden && !draft()))) { if (m.key !== key) variant = ''; load(); } };
    view.tidy.add(m.bus.on('change', () => { if (box.hidden && view.visible) load(); else follow(); })); view.tidy.add(m.bus.on('data', () => { const d = draft(); if (!d || !key) return; const saved = m.data.edits[key]?.shaders?.[variant], want = saved ?? d.game; if (document.activeElement === area && auto) { status(); return; } if (want.fragment !== d.text.fragment || want.vertex !== d.text.vertex) { d.text = { ...want }; faults = []; state = { tone: 'info', text: '' }; const top = area.scrollTop; swap(side); area.scrollTop = top; draw(); } status(); }));
    view.onVisible((on) => { if (on) load(); }); view.tidy.add(() => clearTimeout(timer)); if (!m.key) load();
  },
});
