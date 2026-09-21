import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaListApiResponse } from '@/features/media/types';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

const { fetchMediaListMock } = vi.hoisted(() => ({
  fetchMediaListMock: vi.fn(),
}));

vi.mock('@/features/media/api/media-api', () => ({
  fetchMediaList: fetchMediaListMock,
  uploadMedia: vi.fn(),
}));

const mediaListResponse: MediaListApiResponse = {
  data: [],
  meta: { page: 1, limit: 8, total: 0, totalPages: 0 },
};

function renderGallery(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="ABOUT_GALLERY"
        slug={slug}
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

describe('WATER About GALLERY (via StructuredContentEditor)', () => {
  it('dispatches the guided Gallery editor (bare ImageListEditor) for WATER + About + ABOUT_GALLERY', () => {
    renderGallery('', () => {});

    expect(screen.getByRole('button', { name: '+ Add Image' })).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderGallery('', () => {}, 'wash');

    expect(screen.queryByRole('button', { name: '+ Add Image' })).not.toBeInTheDocument();
  });

  it('renders only the image list — no stats, secondary button, or other Hero-only fields', () => {
    renderGallery('', () => {});

    expect(screen.queryByText('Stats')).not.toBeInTheDocument();
    expect(screen.queryByText('Secondary Button')).not.toBeInTheDocument();
    expect(screen.queryByText('Hero Images')).not.toBeInTheDocument();
  });

  it('allows freely adding/removing gallery images', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderGallery(JSON.stringify({ images: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Image' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).images).toEqual(['']);
  });

  it('hydrates images from stored contentJson', () => {
    renderGallery(JSON.stringify({ images: ['/gallery-1.png', '/gallery-2.png'] }), () => {});

    expect(screen.getByDisplayValue('/gallery-1.png')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/gallery-2.png')).toBeInTheDocument();
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderGallery('', () => {})).not.toThrow();
    expect(() => renderGallery('{}', () => {})).not.toThrow();
    expect(() => renderGallery('not json', () => {})).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderGallery(JSON.stringify({ images: [], legacyField: 'keep me' }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Image' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).legacyField).toBe('keep me');
  });

  it('other WATER sections (ABOUT_MISSION_VISION) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="ABOUT_MISSION_VISION"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByRole('button', { name: '+ Add Image' })).not.toBeInTheDocument();
  });
});
