import { useSyncExternalStore } from 'react';
import { getState, subscribe } from './store';
import type { State } from './store';

export function useStore(): State {
  return useSyncExternalStore(subscribe, getState, getState);
}
