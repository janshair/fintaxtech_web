// One list of circuits, one on/off state. The 3D breakers, the HTML switches
// and the drawn home all read from here, so they can never disagree.
export const circuits = [
  { id: 'shower', label: ['Shower'], name: 'Shower', rating: 'B40', kind: 'rcbo', slot: 3 },
  { id: 'outside', label: ['Outside'], name: 'Outside', rating: 'B16', kind: 'rcbo', slot: 4 },
  { id: 'ev', label: ['EV', 'charger'], name: 'EV charger', rating: 'B40', kind: 'rcbo', slot: 5 },
  {
    id: 'lights-up',
    label: ['Lights', 'up'],
    name: 'Lights up',
    rating: 'B6',
    kind: 'mcb',
    slot: 8,
  },
  {
    id: 'lights-down',
    label: ['Lights', 'down'],
    name: 'Lights down',
    rating: 'B6',
    kind: 'mcb',
    slot: 9,
  },
  {
    id: 'sockets-up',
    label: ['Sockets', 'up'],
    name: 'Sockets up',
    rating: 'B32',
    kind: 'mcb',
    slot: 10,
  },
  {
    id: 'sockets-down',
    label: ['Sockets', 'down'],
    name: 'Sockets down',
    rating: 'B32',
    kind: 'mcb',
    slot: 11,
  },
  { id: 'kitchen', label: ['Kitchen'], name: 'Kitchen', rating: 'B32', kind: 'mcb', slot: 12 },
  { id: 'cooker', label: ['Cooker'], name: 'Cooker', rating: 'B32', kind: 'mcb', slot: 13 },
] as const;
export type CircuitId = (typeof circuits)[number]['id'];
export type CircuitState = Record<CircuitId, boolean>;

export type Change = { id: CircuitId; on: boolean; tripped: boolean };
export function createCircuits() {
  const on = Object.fromEntries(circuits.map((c) => [c.id, true])) as CircuitState;
  let tripped: CircuitId | null = null;
  const listeners = new Set<(change: Change) => void>();
  return {
    on,
    tripped: () => tripped,
    set(id: CircuitId, value: boolean, trip = false) {
      if (on[id] === value) return;
      on[id] = value;
      if (trip && !value) tripped = id;
      else if (tripped === id && value) tripped = null;
      listeners.forEach((l) => l({ id, on: value, tripped: tripped === id }));
    },
    watch: (l: (change: Change) => void) => (listeners.add(l), () => listeners.delete(l)),
  };
}
