import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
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

function renderHero(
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
        sectionType="HERO"
        sectionKey="HERO"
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

describe('WATER Home HERO (via StructuredContentEditor)', () => {
  it('dispatches the guided Water Hero editor for WATER + HOME + HERO', () => {
    renderHero('', () => {});

    expect(screen.getByText('Hero Images')).toBeInTheDocument();
    expect(screen.getByText('Stats')).toBeInTheDocument();
    expect(screen.getByText('Secondary Button')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH HERO, even with the same sectionKey', () => {
    renderHero('', () => {}, 'wash');

    expect(screen.queryByText('Hero Images')).not.toBeInTheDocument();
  });

  it('is isolated from WASH home-hero: WASH still uses its own Hero editor', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <StructuredContentEditor
          sectionType="Hero"
          sectionKey="home-hero"
          slug="wash"
          value=""
          onChange={() => {}}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Hero Images')).toBeInTheDocument();
    expect(screen.getByText('Trust Items')).toBeInTheDocument();
  });

  it('always renders exactly 3 fixed stat slots with no Add/Remove Stat controls', () => {
    renderHero('', () => {});

    expect(screen.getByText('Stat 1')).toBeInTheDocument();
    expect(screen.getByText('Stat 2')).toBeInTheDocument();
    expect(screen.getByText('Stat 3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add stat/i })).not.toBeInTheDocument();
  });

  it('allows freely adding/removing hero images', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderHero(JSON.stringify({ images: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Image' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).images).toEqual(['']);
  });

  it('hydrates images, stats, and the secondary button from stored contentJson', () => {
    renderHero(
      JSON.stringify({
        images: ['/hero-machine.png'],
        stats: [
          { title: 'Smart', description: 'Technology' },
          { title: 'Clean', description: 'Water' },
          { title: 'Sustainable', description: 'Future' },
        ],
        secondaryButtonText: 'Learn More',
        secondaryButtonUrl: '/about',
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('/hero-machine.png')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Smart')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Future')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Learn More')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/about')).toBeInTheDocument();
  });

  it('editing a stat serializes it into contentJson', () => {
    const onChange = vi.fn();
    renderHero(JSON.stringify({ stats: [{ title: '', description: '' }] }), onChange);

    fireEvent.change(screen.getAllByLabelText('Title')[0], { target: { value: 'Smart' } });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).stats[0].title).toBe('Smart');
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderHero('', () => {})).not.toThrow();
    expect(() => renderHero('{}', () => {})).not.toThrow();
    expect(() => renderHero('not json', () => {})).not.toThrow();
  });

  it('other WATER sections (BENEFITS) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="FEATURES"
        sectionKey="BENEFITS"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByText('Hero Images')).not.toBeInTheDocument();
  });
});
