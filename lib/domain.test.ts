import { describe, expect, it } from 'vitest';
import {
  CAPACITY_LIMIT,
  getOutcomeStatus,
  isCapacityHoldingStatus,
} from './domain';

describe('promise mechanism invariants', () => {
  it('uses a small fixed capacity with no minting or transfer', () => {
    expect(CAPACITY_LIMIT).toBe(3);
    expect(isCapacityHoldingStatus('proposed')).toBe(true);
    expect(isCapacityHoldingStatus('active')).toBe(true);
    expect(isCapacityHoldingStatus('awaiting_confirmation')).toBe(true);
    expect(isCapacityHoldingStatus('kept')).toBe(false);
    expect(isCapacityHoldingStatus('needs_repair')).toBe(false);
  });

  it('requires aligned perspectives for a kept outcome', () => {
    expect(getOutcomeStatus('completed', 'aligned')).toBe('kept');
    expect(getOutcomeStatus('completed', 'different_view')).toBe('needs_repair');
    expect(getOutcomeStatus('partly_completed', 'aligned')).toBe('needs_repair');
    expect(getOutcomeStatus('unable', 'aligned')).toBe('needs_repair');
  });
});
