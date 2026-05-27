// Drug interaction pair generation tests

function generatePairs(meds: string[]): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i = 0; i < meds.length; i++) {
    for (let j = i + 1; j < meds.length; j++) {
      pairs.push([meds[i], meds[j]]);
    }
  }
  return pairs;
}

function pairKey(drug1: string, drug2: string): string {
  return [drug1.toLowerCase(), drug2.toLowerCase()].sort().join('+');
}

describe('generatePairs', () => {
  it('returns empty for single medication', () => {
    expect(generatePairs(['Aspirin'])).toHaveLength(0);
  });

  it('returns one pair for two medications', () => {
    const pairs = generatePairs(['Aspirin', 'Warfarin']);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]).toEqual(['Aspirin', 'Warfarin']);
  });

  it('returns three pairs for three medications', () => {
    const pairs = generatePairs(['A', 'B', 'C']);
    expect(pairs).toHaveLength(3);
  });

  it('returns six pairs for four medications', () => {
    const pairs = generatePairs(['A', 'B', 'C', 'D']);
    expect(pairs).toHaveLength(6);
  });

  it('follows n*(n-1)/2 formula', () => {
    const meds = ['A', 'B', 'C', 'D', 'E'];
    const expected = (meds.length * (meds.length - 1)) / 2;
    expect(generatePairs(meds)).toHaveLength(expected);
  });
});

describe('pairKey', () => {
  it('produces same key regardless of order', () => {
    expect(pairKey('Aspirin', 'Warfarin')).toBe(pairKey('Warfarin', 'Aspirin'));
  });

  it('normalizes to lowercase', () => {
    expect(pairKey('ASPIRIN', 'warfarin')).toBe('aspirin+warfarin');
  });

  it('sorts alphabetically', () => {
    expect(pairKey('warfarin', 'aspirin')).toBe('aspirin+warfarin');
  });
});
