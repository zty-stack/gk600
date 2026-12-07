import { useMemo } from 'react';
import { WorkbenchState } from '../types/workbench';
import {
  DigitalTwinSnapshot,
  computeDigitalTwinSnapshot,
} from '../utils/digitalTwinEngine';

export function useDigitalTwin(state: WorkbenchState): DigitalTwinSnapshot {
  return useMemo(() => computeDigitalTwinSnapshot(state), [state]);
}
