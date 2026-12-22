/** Nachgebildete Web-Audio-Knoten: Regler übernehmen jeden Wert sofort, Verbindungen reichen nur durch. */
const PARAMS = ['gain', 'frequency', 'Q', 'threshold', 'ratio', 'knee', 'attack', 'release', 'delayTime', 'pan', 'playbackRate'] as const;
const CREATE = ['Gain', 'DynamicsCompressor', 'BiquadFilter', 'ChannelSplitter', 'ChannelMerger', 'WaveShaper', 'Convolver', 'Delay', 'MediaElementSource', 'StereoPanner'] as const;
export const param = (value = 0) => {
  const p = { value, setTargetAtTime(v: number) { p.value = v; }, setValueAtTime(v: number) { p.value = v; }, linearRampToValueAtTime(v: number) { p.value = v; }, exponentialRampToValueAtTime(v: number) { p.value = v; }, cancelScheduledValues() {} }; return p;
};
export function node(more: object = {}): any { const n: any = { to: [] as any[], connect: (o: any) => (n.to.push(o), o), disconnect() {} }; for (const k of PARAMS) n[k] = param(k === 'gain' || k === 'playbackRate' ? 1 : 0); return Object.assign(n, more); }
/** Fabrikmethoden für einen nachgebildeten Kontext */
export const factories = (): any => Object.fromEntries(CREATE.map((c) => [`create${c}`, () => node()]));
