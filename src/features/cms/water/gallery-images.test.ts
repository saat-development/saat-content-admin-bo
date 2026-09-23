import { describe, expect, it } from 'vitest';

import { normalizeGalleryImages } from './gallery-images';

describe('normalizeGalleryImages', () => {
  it('normalizes a legacy plain-string entry into the object shape instead of dropping it', () => {
    expect(normalizeGalleryImages(['/legacy.png'])).toEqual([
      { image: '/legacy.png', alt: '', title: '', description: '' },
    ]);
  });

  it('passes through an already-object entry, filling in missing fields', () => {
    expect(
      normalizeGalleryImages([{ image: '/a.png', alt: 'A', title: 'T', description: 'D' }]),
    ).toEqual([{ image: '/a.png', alt: 'A', title: 'T', description: 'D' }]);
  });

  it('handles a mix of legacy strings and objects in the same array', () => {
    expect(
      normalizeGalleryImages([
        '/legacy.png',
        { image: '/a.png', alt: 'A', title: '', description: '' },
      ]),
    ).toEqual([
      { image: '/legacy.png', alt: '', title: '', description: '' },
      { image: '/a.png', alt: 'A', title: '', description: '' },
    ]);
  });

  it('drops entries that are neither strings nor objects', () => {
    expect(normalizeGalleryImages([null, 42, undefined, '/ok.png'])).toEqual([
      { image: '/ok.png', alt: '', title: '', description: '' },
    ]);
  });

  it('returns an empty array for non-array input', () => {
    expect(normalizeGalleryImages(undefined)).toEqual([]);
    expect(normalizeGalleryImages(null)).toEqual([]);
    expect(normalizeGalleryImages('not an array')).toEqual([]);
  });
});
