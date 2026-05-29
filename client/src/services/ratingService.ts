interface RatingState {
  medicationsAdded: number;
  leylaMessagesCount: number;
  hasRated: boolean;
  lastShownAt: number | null;
  dismissedCount: number;
}

const KEY = 'qaygi_rating_state';

function getState(): RatingState {
  try {
    return { ...({ medicationsAdded: 0, leylaMessagesCount: 0, hasRated: false, lastShownAt: null, dismissedCount: 0 }), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch { return { medicationsAdded: 0, leylaMessagesCount: 0, hasRated: false, lastShownAt: null, dismissedCount: 0 }; }
}

function saveState(state: RatingState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function shouldShowRating(): boolean {
  const s = getState();
  if (s.hasRated) return false;
  if (s.dismissedCount >= 3) return false;
  if (s.lastShownAt && Date.now() - s.lastShownAt < 7 * 24 * 60 * 60 * 1000) return false;
  return true;
}

export function incrementMedicationsAdded(onShow: () => void) {
  const s = getState();
  const next = { ...s, medicationsAdded: (s.medicationsAdded || 0) + 1 };
  saveState(next);
  if (next.medicationsAdded === 2 && shouldShowRating()) {
    onShow();
    saveState({ ...next, lastShownAt: Date.now() });
  }
}

export function incrementLeylaMessages(onShow: () => void) {
  const s = getState();
  const next = { ...s, leylaMessagesCount: (s.leylaMessagesCount || 0) + 1 };
  saveState(next);
  if (next.leylaMessagesCount === 3 && shouldShowRating()) {
    onShow();
    saveState({ ...next, lastShownAt: Date.now() });
  }
}

export function markRated() {
  saveState({ ...getState(), hasRated: true });
}

export function markDismissed() {
  const s = getState();
  saveState({ ...s, dismissedCount: (s.dismissedCount || 0) + 1, lastShownAt: Date.now() });
}
