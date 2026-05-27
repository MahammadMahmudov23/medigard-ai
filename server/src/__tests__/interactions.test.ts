import { checkInteractions } from '../services/interactionChecker';
import { shouldAlert } from '../services/interactionChecker';

describe('shouldAlert', () => {
  it('returns true for severe interactions', () => {
    expect(shouldAlert('severe')).toBe(true);
  });

  it('returns true for contraindicated interactions', () => {
    expect(shouldAlert('contraindicated')).toBe(true);
  });

  it('returns false for mild interactions', () => {
    expect(shouldAlert('mild')).toBe(false);
  });

  it('returns false for no interaction', () => {
    expect(shouldAlert('none')).toBe(false);
  });

  it('returns false for moderate interactions', () => {
    expect(shouldAlert('moderate')).toBe(false);
  });
});

describe('checkInteractions', () => {
  it('returns empty result for single medication', async () => {
    const result = await checkInteractions(['Aspirin']);
    expect(result.interactions).toHaveLength(0);
    expect(result.summary).toContain('Need at least 2');
  });

  it('returns empty result for empty list', async () => {
    const result = await checkInteractions([]);
    expect(result.interactions).toHaveLength(0);
  });
});
