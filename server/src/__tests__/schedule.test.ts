// Schedule generation logic tests

function generateScheduledTime(date: string, timeOfDay: string): string {
  return `${date}T${timeOfDay}:00`;
}

function isScheduledForDay(daysOfWeek: string, dayOfWeek: number): boolean {
  const days = daysOfWeek.split(',').map(Number);
  return days.includes(dayOfWeek);
}

function calculateAdherenceRate(taken: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((taken / total) * 100);
}

describe('generateScheduledTime', () => {
  it('combines date and time correctly', () => {
    expect(generateScheduledTime('2024-01-15', '08:00')).toBe('2024-01-15T08:00:00');
  });

  it('handles afternoon times', () => {
    expect(generateScheduledTime('2024-01-15', '14:30')).toBe('2024-01-15T14:30:00');
  });
});

describe('isScheduledForDay', () => {
  it('returns true when day is in schedule', () => {
    expect(isScheduledForDay('1,2,3,4,5,6,7', 3)).toBe(true);
  });

  it('returns false when day is not in schedule', () => {
    expect(isScheduledForDay('1,3,5', 2)).toBe(false);
  });

  it('handles Monday-only schedule', () => {
    expect(isScheduledForDay('1', 1)).toBe(true);
    expect(isScheduledForDay('1', 2)).toBe(false);
  });

  it('handles weekday schedule', () => {
    expect(isScheduledForDay('1,2,3,4,5', 5)).toBe(true);
    expect(isScheduledForDay('1,2,3,4,5', 6)).toBe(false);
  });
});

describe('calculateAdherenceRate', () => {
  it('returns 100 for perfect adherence', () => {
    expect(calculateAdherenceRate(10, 10)).toBe(100);
  });

  it('returns 0 for no doses taken', () => {
    expect(calculateAdherenceRate(0, 10)).toBe(0);
  });

  it('returns 0 for no total doses', () => {
    expect(calculateAdherenceRate(0, 0)).toBe(0);
  });

  it('rounds correctly', () => {
    expect(calculateAdherenceRate(2, 3)).toBe(67);
    expect(calculateAdherenceRate(1, 3)).toBe(33);
  });
});
