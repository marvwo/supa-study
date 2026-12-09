import type { CardDirection, CardState, DeckDirection, Flag, Queue } from '../types';
import { Queue as Q } from '../types';

export function directionsFor(direction: DeckDirection): CardDirection[] {
  return direction === 'both' ? ['forward', 'backward'] : [direction];
}

/** Leitet die Index-Queue aus Zustand und Flags ab. */
export function deriveQueue(state: CardState, suspended: Flag, disabled: Flag): Queue {
  if (disabled) return Q.Disabled;
  if (suspended) return Q.Suspended;
  return state;
}
