import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaListApiResponse } from '@/features/media/types';

import { hasBlankGalleryImages } from './gallery-editor';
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
        sectionKey="about-gallery"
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

describe('WATER About GALLERY (via StructuredContentEditor) — unbounded repeatable list', () => {
  it('dispatches the guided Gallery editor for WATER + About + ABOUT_GALLERY', () => {
    renderGallery(
      JSON.stringify({ images: [{ image: '/a.png', alt: '', title: '', description: '' }] }),
      () => {},
    );

    expect(screen.getByText('Image 1')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderGallery('', () => {}, 'wash');

    expect(screen.queryByRole('button', { name: '+ Add Image' })).not.toBeInTheDocument();
  });

  it('shows an empty state with no images yet', () => {
    renderGallery('', () => {});

    expect(screen.getByText(/no images yet/i)).toBeInTheDocument();
  });

  it('adding an Image appends a blank {image, alt, title, description} entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderGallery(JSON.stringify({ images: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Image' }));

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.images).toEqual([{ image: '', alt: '', title: '', description: '' }]);
  });

  it('supports more than 4 images (unbounded list)', () => {
    renderGallery(
      JSON.stringify({
        images: Array.from({ length: 6 }, (_, i) => ({
          image: `/${i}.png`,
          alt: '',
          title: '',
          description: '',
        })),
      }),
      () => {},
    );

    expect(screen.getAllByLabelText('Image')).toHaveLength(6);
  });

  it('each image entry exposes Image, Alt Text, Overlay Title, and Overlay Description', () => {
    renderGallery(
      JSON.stringify({ images: [{ image: '', alt: '', title: '', description: '' }] }),
      () => {},
    );

    expect(screen.getAllByLabelText('Image')).toHaveLength(1);
    expect(screen.getAllByLabelText('Alt Text')).toHaveLength(1);
    expect(screen.getAllByLabelText('Overlay Title')).toHaveLength(1);
    expect(screen.getAllByLabelText('Overlay Description')).toHaveLength(1);
  });

  it('hydrates existing images from stored contentJson', () => {
    renderGallery(
      JSON.stringify({
        images: [
          { image: '/main.png', alt: 'Main', title: 'Our Story', description: 'D1' },
          { image: '/s1.png', alt: 'S1', title: 'Team', description: 'D2' },
        ],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('/main.png')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Our Story')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/s1.png')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Team')).toBeInTheDocument();
  });

  it('normalizes a legacy plain-string images array instead of dropping it (regression: previously wiped on save)', () => {
    const onChange = vi.fn();
    renderGallery(JSON.stringify({ images: ['/legacy-1.png', '/legacy-2.png'] }), onChange);

    expect(screen.getByDisplayValue('/legacy-1.png')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/legacy-2.png')).toBeInTheDocument();

    fireEvent.change(screen.getAllByLabelText('Alt Text')[0], { target: { value: 'A' } });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.images).toEqual([
      { image: '/legacy-1.png', alt: 'A', title: '', description: '' },
      { image: '/legacy-2.png', alt: '', title: '', description: '' },
    ]);
  });

  it('editing one image does not affect the others', () => {
    const onChange = vi.fn();
    renderGallery(
      JSON.stringify({
        images: [
          { image: '/main.png', alt: '', title: '', description: '' },
          { image: '/s1.png', alt: '', title: '', description: '' },
        ],
      }),
      onChange,
    );

    const titleInputs = screen.getAllByLabelText('Overlay Title');
    fireEvent.change(titleInputs[0], { target: { value: 'Main Title' } });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.images[0].title).toBe('Main Title');
    expect(lastCall.images[0].image).toBe('/main.png');
    expect(lastCall.images[1].image).toBe('/s1.png');
    expect(lastCall.images[1].title).toBe('');
  });

  it('removing an Image removes only that entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderGallery(
      JSON.stringify({
        images: [
          { image: '/keep.png', alt: 'Keep', title: '', description: '' },
          { image: '/drop.png', alt: 'Drop', title: '', description: '' },
        ],
      }),
      onChange,
    );

    const removeButtons = screen.getAllByRole('button', { name: 'Remove Image' });
    await user.click(removeButtons[1]);

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.images).toEqual([
      { image: '/keep.png', alt: 'Keep', title: '', description: '' },
    ]);
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderGallery('', () => {})).not.toThrow();
    expect(() => renderGallery('{}', () => {})).not.toThrow();
    expect(() => renderGallery('not json', () => {})).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys', () => {
    const onChange = vi.fn();
    renderGallery(
      JSON.stringify({
        images: [{ image: '/main.png', alt: '', title: '', description: '' }],
        legacyField: 'keep me',
      }),
      onChange,
    );

    fireEvent.change(screen.getAllByLabelText('Alt Text')[0], { target: { value: 'A' } });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.legacyField).toBe('keep me');
  });

  it('other WATER sections (ABOUT_MISSION_VISION) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="about-mission-vision"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByRole('button', { name: '+ Add Image' })).not.toBeInTheDocument();
  });
});

describe('hasBlankGalleryImages', () => {
  it('is false when images is empty (not yet filled in)', () => {
    expect(hasBlankGalleryImages('')).toBe(false);
    expect(hasBlankGalleryImages(JSON.stringify({ images: [] }))).toBe(false);
  });

  it('is false when every image is fully complete', () => {
    expect(
      hasBlankGalleryImages(
        JSON.stringify({
          images: [{ image: '/a.png', alt: 'A', title: 'T', description: 'D' }],
        }),
      ),
    ).toBe(false);
  });

  it('is true when an image is only partially filled', () => {
    expect(
      hasBlankGalleryImages(
        JSON.stringify({ images: [{ image: '/a.png', alt: '', title: '', description: '' }] }),
      ),
    ).toBe(true);
  });

  it('is true when an image entry is missing its image', () => {
    expect(
      hasBlankGalleryImages(
        JSON.stringify({ images: [{ image: '', alt: 'A', title: 'T', description: 'D' }] }),
      ),
    ).toBe(true);
  });

  it('is true when an image entry is entirely blank (added but never filled in)', () => {
    expect(
      hasBlankGalleryImages(
        JSON.stringify({ images: [{ image: '', alt: '', title: '', description: '' }] }),
      ),
    ).toBe(true);
  });

  it('is false with multiple complete images (unbounded list)', () => {
    expect(
      hasBlankGalleryImages(
        JSON.stringify({
          images: [
            { image: '/a.png', alt: 'A', title: 'T1', description: 'D1' },
            { image: '/b.png', alt: 'B', title: 'T2', description: 'D2' },
            { image: '/c.png', alt: 'C', title: 'T3', description: 'D3' },
            { image: '/d.png', alt: 'D', title: 'T4', description: 'D4' },
            { image: '/e.png', alt: 'E', title: 'T5', description: 'D5' },
          ],
        }),
      ),
    ).toBe(false);
  });
});
