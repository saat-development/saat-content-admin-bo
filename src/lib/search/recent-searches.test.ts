import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { addRecentSearch, getRecentSearches, removeRecentSearch } from './recent-searches';

const STORAGE_KEY = 'saat_recent_searches';

// This test environment's window.localStorage isn't a working Storage
// implementation (throws "getItem is not a function"), so a small in-memory
// stand-in is installed for these tests — same reason other tests in this
// codebase mock @/lib/auth/token-storage instead of touching localStorage
// directly.
class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

Object.defineProperty(window, 'localStorage', {
  value: new MemoryStorage(),
  writable: true,
});

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  window.localStorage.clear();
});

describe('recent searches', () => {
  it('starts empty when nothing has been stored', () => {
    expect(getRecentSearches()).toEqual([]);
  });

  it('records a search as the most recent entry', () => {
    addRecentSearch('media library');

    expect(getRecentSearches()).toEqual(['media library']);
  });

  it('persists across separate reads (simulating a re-open of the dialog)', () => {
    addRecentSearch('analytics');

    // A fresh read (as a newly-mounted dialog would do) sees the same data.
    expect(getRecentSearches()).toEqual(['analytics']);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual(['analytics']);
  });

  it('moves a re-searched term to the top instead of duplicating it', () => {
    addRecentSearch('cms');
    addRecentSearch('media');
    addRecentSearch('cms');

    expect(getRecentSearches()).toEqual(['cms', 'media']);
  });

  it('dedupes case-insensitively', () => {
    addRecentSearch('Analytics');
    addRecentSearch('analytics');

    expect(getRecentSearches()).toEqual(['analytics']);
  });

  it('caps the list at 5 entries, dropping the oldest', () => {
    for (const term of ['one', 'two', 'three', 'four', 'five', 'six']) {
      addRecentSearch(term);
    }

    expect(getRecentSearches()).toEqual(['six', 'five', 'four', 'three', 'two']);
  });

  it('ignores an empty/whitespace-only query', () => {
    addRecentSearch('   ');

    expect(getRecentSearches()).toEqual([]);
  });

  it('removes a single entry by exact match', () => {
    addRecentSearch('cms');
    addRecentSearch('media');

    const result = removeRecentSearch('cms');

    expect(result).toEqual(['media']);
    expect(getRecentSearches()).toEqual(['media']);
  });

  it('returns an empty array for corrupted storage instead of throwing', () => {
    window.localStorage.setItem(STORAGE_KEY, 'not valid json');

    expect(getRecentSearches()).toEqual([]);
  });
});
