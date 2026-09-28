const RECENT_SEARCHES_KEY = 'saat_recent_searches';
const MAX_RECENT_SEARCHES = 5;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

/** Reads the admin's recent search terms, most-recent-first. Never throws. */
export function getRecentSearches(): string[] {
  if (!isBrowser()) return [];

  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((entry): entry is string => typeof entry === 'string');
  } catch {
    return [];
  }
}

function saveRecentSearches(list: string[]): void {
  if (!isBrowser()) return;

  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
  } catch {
    // Storage full/unavailable — recent search history is a convenience,
    // not something worth surfacing an error for.
  }
}

/**
 * Records a search term as most-recent, deduplicating case-insensitively
 * (re-searching the same term moves it to the top instead of adding a
 * second entry) and capping the list at MAX_RECENT_SEARCHES. Returns the
 * updated list so callers can update their own state without a second read.
 */
export function addRecentSearch(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return getRecentSearches();

  const withoutDuplicate = getRecentSearches().filter(
    (entry) => entry.toLowerCase() !== trimmed.toLowerCase(),
  );

  const next = [trimmed, ...withoutDuplicate].slice(0, MAX_RECENT_SEARCHES);
  saveRecentSearches(next);

  return next;
}

/** Removes a single recent search entry (exact match) and returns the updated list. */
export function removeRecentSearch(query: string): string[] {
  const next = getRecentSearches().filter((entry) => entry !== query);
  saveRecentSearches(next);

  return next;
}
