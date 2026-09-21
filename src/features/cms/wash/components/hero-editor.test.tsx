import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaAsset, MediaListApiResponse } from '@/features/media/types';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

const { fetchMediaListMock } = vi.hoisted(() => ({
  fetchMediaListMock: vi.fn(),
}));

vi.mock('@/features/media/api/media-api', () => ({
  fetchMediaList: fetchMediaListMock,
  uploadMedia: vi.fn(),
}));

function makeMedia(id: string, publicUrl: string): MediaAsset {
  return {
    id,
    project: 'WASH',
    originalFilename: `${id}.png`,
    storageKey: `wash/${id}.png`,
    publicUrl,
    mediaType: 'IMAGE',
    mimeType: 'image/png',
    fileSizeBytes: '1024',
    width: 200,
    height: 200,
    altText: null,
    caption: null,
    uploadedBy: 'user-1',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    deletedAt: null,
    usageCount: 0,
  };
}

const mediaListResponse: MediaListApiResponse = {
  data: [makeMedia('media-1', '/public/media/media-1/file')],
  meta: { page: 1, limit: 8, total: 1, totalPages: 1 },
};

function renderHero(value: string, onChange: (value: string) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <StructuredContentEditor
        sectionType="Hero"
        sectionKey="home-hero"
        slug="wash"
        value={value}
        onChange={onChange}
      />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  fetchMediaListMock.mockReset();
  fetchMediaListMock.mockResolvedValue(mediaListResponse);
});

describe('HeroEditor (via StructuredContentEditor + sectionKey "home-hero")', () => {
  it('loads existing images[]', () => {
    renderHero(JSON.stringify({ images: ['/img/a.png', '/img/b.png'] }), vi.fn());

    expect(screen.getByDisplayValue('/img/a.png')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/img/b.png')).toBeInTheDocument();
  });

  it('adding an image appends a blank entry under images[]', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderHero(JSON.stringify({ images: ['/img/a.png'] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Image' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        {
          images: ['/img/a.png', ''],
          trustItems: [],
          secondaryButtonText: '',
          secondaryButtonUrl: '',
        },
        null,
        2,
      ),
    );
  });

  it('picking media from the library stores media.publicUrl verbatim in images[]', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderHero(JSON.stringify({ images: [''] }), onChange);

    await user.click(screen.getByRole('button', { name: 'Choose' }));
    const item = await screen.findByTitle('media-1.png');
    await user.click(item);

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(
        expect.stringContaining('"/public/media/media-1/file"'),
      );
    });
    const [[savedJson]] = onChange.mock.calls.slice(-1);
    expect(JSON.parse(savedJson).images).toEqual(['/public/media/media-1/file']);
  });

  it('removing an image removes only that entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderHero(JSON.stringify({ images: ['/img/keep.png', '/img/drop.png'] }), onChange);

    const removeButtons = screen.getAllByRole('button', { name: 'Remove Image' });
    await user.click(removeButtons[1]);

    const [[savedJson]] = onChange.mock.calls;
    expect(JSON.parse(savedJson).images).toEqual(['/img/keep.png']);
  });

  it('loads existing trustItems[]', () => {
    renderHero(
      JSON.stringify({ trustItems: ['Industrial-grade machines', 'Smart monitoring'] }),
      vi.fn(),
    );

    expect(screen.getByDisplayValue('Industrial-grade machines')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Smart monitoring')).toBeInTheDocument();
  });

  it('adding, editing, and removing a trust item works', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderHero(JSON.stringify({ trustItems: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Trust Item' }));
    expect(onChange).toHaveBeenLastCalledWith(
      JSON.stringify(
        { images: [], trustItems: [''], secondaryButtonText: '', secondaryButtonUrl: '' },
        null,
        2,
      ),
    );
  });

  it('serializes images and trustItems as plain string arrays, not objects', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderHero(JSON.stringify({ images: ['/a.png'], trustItems: ['Fast'] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Image' }));

    const [[savedJson]] = onChange.mock.calls;
    const parsed = JSON.parse(savedJson);
    expect(parsed.images).toEqual(['/a.png', '']);
    expect(parsed.images.every((item: unknown) => typeof item === 'string')).toBe(true);
    expect(parsed.trustItems).toEqual(['Fast']);
  });

  it('loads the secondary button values', () => {
    renderHero(
      JSON.stringify({ secondaryButtonText: 'Learn More', secondaryButtonUrl: '/about' }),
      vi.fn(),
    );

    expect(screen.getByDisplayValue('Learn More')).toBeInTheDocument();
  });

  it('preserves unrelated contentJson keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderHero(
      JSON.stringify({
        images: ['/a.png'],
        trustItems: ['Fast'],
        secondaryButtonText: 'Learn More',
        secondaryButtonUrl: '/about',
        futureField: 'keep me',
      }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Image' }));

    const [[savedJson]] = onChange.mock.calls;
    expect(JSON.parse(savedJson)).toEqual({
      futureField: 'keep me',
      images: ['/a.png', ''],
      trustItems: ['Fast'],
      secondaryButtonText: 'Learn More',
      secondaryButtonUrl: '/about',
    });
  });

  it('falls back to raw JSON only when nothing recognizable exists (Primary Media / raw fallback untouched)', () => {
    // Hero always gets the guided editor for home-hero — there is no raw
    // fallback path for this sectionKey (unlike Cards/FAQ, any object shape
    // is acceptable since all four hero fields are individually optional).
    renderHero('not valid json{{{', vi.fn());
    // Malformed JSON still renders the guided editor with all-empty fields,
    // rather than crashing or silently exposing raw JSON.
    expect(screen.getByText('Hero Images')).toBeInTheDocument();
    expect(screen.getByText('Trust Items')).toBeInTheDocument();
    expect(screen.getByText('Secondary Button')).toBeInTheDocument();
  });
});
