import { addEvent } from '../../sim/world/events/registry';
addEvent({ id: 'probe', name: 'Probe', room: 'event', weight: 1, place(s) { s.thing('shrine', 0, 0, { prompt: 'x', data: { event: 'probe' } }); }, use() {} });
addEvent({ id: 'probe2', name: 'Probe', room: 'event', weight: 1, place(s) { s.thing('shrine', 0, 0, { prompt: 'x', data: { event: 'probe2' } }); }, use() {} });
addEvent({ id: 'probem', name: 'Probe', room: 'merchant', weight: 1, place(s) { s.thing('merchant', 0, 0, { prompt: 'x', data: { event: 'probem' } }); }, use() {} });
