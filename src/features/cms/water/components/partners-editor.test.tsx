import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
    project: 'WATER',
    originalFilename: `${id}.png`,
    storageKey: `water/${id}.png`,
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
  data: [makeMedia('media-maff', '/public/media/media-maff/file')],
  meta: { page: 1, limit: 8, total: 1, totalPages: 1 },
};

const emptyMediaListResponse: MediaListApiResponse = {
  data: [],
  meta: { page: 1, limit: 8, total: 0, totalPages: 0 },
};

function renderPartners(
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
        sectionKey="home-partners"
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

describe('WATER Home PARTNERS_LOGOS (via StructuredContentEditor)', () => {
  it('dispatches the guided Partners editor for WATER + HOME + PARTNERS_LOGOS', () => {
    renderPartners('', () => {});

    expect(screen.getByText('Supported By')).toBeInTheDocument();
    expect(screen.getByText('Strategic Partners')).toBeInTheDocument();
    expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
    expect(screen.getByLabelText('Closing Text')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderPartners('', () => {}, 'wash');

    expect(screen.queryByText('Supported By')).not.toBeInTheDocument();
  });

  it("also dispatches for the About page's ABOUT_PARTNER section (same editor, reused as-is)", () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <StructuredContentEditor
          sectionType="CUSTOM"
          sectionKey="about-partner"
          slug="water"
          value=""
          onChange={() => {}}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Supported By')).toBeInTheDocument();
    expect(screen.getByText('Strategic Partners')).toBeInTheDocument();
  });

  it('shows independent empty states for each group', () => {
    renderPartners('', () => {});

    expect(screen.getAllByText(/no partners yet/i)).toHaveLength(2);
  });

  it('adding a partner to Supported By does not affect Strategic Partners', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderPartners(JSON.stringify({ supportedBy: [], strategicPartners: [] }), onChange);

    const [supportedByAddButton] = screen.getAllByRole('button', { name: '+ Add Partner' });
    await user.click(supportedByAddButton);

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall);
    expect(parsed.supportedBy).toHaveLength(1);
    expect(parsed.strategicPartners).toEqual([]);
  });

  it('removing a partner works', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderPartners(
      JSON.stringify({
        supportedBy: [
          { name: 'MAFF', description: 'Ministry', logoUrl: '/maff.webp' },
          { name: 'NTTI', description: 'Institute', logoUrl: '/ntti.webp' },
        ],
        strategicPartners: [],
      }),
      onChange,
    );

    const [firstRemove] = screen.getAllByRole('button', { name: 'Remove Partner' });
    await user.click(firstRemove);

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall);
    expect(parsed.supportedBy).toHaveLength(1);
    expect(parsed.supportedBy[0].name).toBe('NTTI');
  });

  it('hydrates both partner groups and the closing text from stored contentJson', () => {
    renderPartners(
      JSON.stringify({
        title2: 'Our Partners.',
        supportedBy: [
          { name: 'MAFF', description: 'Ministry of Agriculture', logoUrl: '/maff.webp' },
        ],
        strategicPartners: [{ name: 'MFP', description: 'Fund', logoUrl: '/mfp.webp' }],
        closingText: 'Together for a better future.',
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Our Partners.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('MAFF')).toBeInTheDocument();
    expect(screen.getByDisplayValue('MFP')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Together for a better future.')).toBeInTheDocument();
  });

  it('migrates a legacy titleHighlight into title2 on load, and stops persisting titleHighlight on save (regression: previously silently deleted the heading)', () => {
    const onChange = vi.fn();
    renderPartners(
      JSON.stringify({
        titleHighlight: 'Our Partners.',
        supportedBy: [],
        strategicPartners: [],
      }),
      onChange,
    );

    expect(screen.getByDisplayValue('Our Partners.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Closing Text'), { target: { value: 'New closing.' } });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.title2).toBe('Our Partners.');
    expect(lastCall.titleHighlight).toBeUndefined();
  });

  it('editing a partner name serializes into the correct group', () => {
    const onChange = vi.fn();
    renderPartners(
      JSON.stringify({
        supportedBy: [{ name: '', description: '', logoUrl: '' }],
        strategicPartners: [],
      }),
      onChange,
    );

    fireEvent.change(screen.getAllByLabelText('Name')[0], { target: { value: 'MAFF' } });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).supportedBy[0].name).toBe('MAFF');
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderPartners('', () => {})).not.toThrow();
    expect(() => renderPartners('{}', () => {})).not.toThrow();
    expect(() => renderPartners('not json', () => {})).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderPartners(
      JSON.stringify({ supportedBy: [], strategicPartners: [], legacyField: 'keep me' }),
      onChange,
    );

    const [supportedByAddButton] = screen.getAllByRole('button', { name: '+ Add Partner' });
    await user.click(supportedByAddButton);

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).legacyField).toBe('keep me');
  });

  it('does not use the shared Primary Media selector for per-logo images', () => {
    renderPartners(
      JSON.stringify({
        supportedBy: [{ name: 'MAFF', description: '', logoUrl: '/maff.webp' }],
        strategicPartners: [],
      }),
      () => {},
    );

    expect(screen.queryByText(/primary media/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Logo URL')).toBeInTheDocument();
  });

  it('other WATER sections (VENDING_LOCATOR) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="home-water-vending-map"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByText('Supported By')).not.toBeInTheDocument();
  });

  describe('Logo URL Media Library picker', () => {
    it('still allows typing a URL by hand, unchanged from before', () => {
      const onChange = vi.fn();
      renderPartners(
        JSON.stringify({
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [],
        }),
        onChange,
      );

      fireEvent.change(screen.getByLabelText('Logo URL'), {
        target: { value: '/hand-typed-logo.png' },
      });

      const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
      expect(JSON.parse(lastCall).supportedBy[0].logoUrl).toBe('/hand-typed-logo.png');
    });

    it('shows a "Choose" button next to each Logo URL field', () => {
      renderPartners(
        JSON.stringify({
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [{ name: 'MFP', description: '', logoUrl: '' }],
        }),
        () => {},
      );

      expect(screen.getAllByRole('button', { name: 'Choose' })).toHaveLength(2);
    });

    it('opens the Media Library picker when "Choose" is clicked', async () => {
      const user = userEvent.setup();
      renderPartners(
        JSON.stringify({
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [],
        }),
        () => {},
      );

      await user.click(screen.getByRole('button', { name: 'Choose' }));

      expect(await screen.findByText('Select Logo')).toBeInTheDocument();
      expect(screen.getByText('Browse Media Library')).toBeInTheDocument();
    });

    it("selecting a media asset writes its publicUrl into that partner's logoUrl", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderPartners(
        JSON.stringify({
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [],
        }),
        onChange,
      );

      await user.click(screen.getByRole('button', { name: 'Choose' }));
      const mediaButton = await screen.findByTitle('media-maff.png');
      await user.click(mediaButton);

      await waitFor(() => {
        const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
        expect(JSON.parse(lastCall).supportedBy[0].logoUrl).toBe('/public/media/media-maff/file');
      });
    });

    it('closes the picker after a selection', async () => {
      const user = userEvent.setup();
      renderPartners(
        JSON.stringify({
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [],
        }),
        () => {},
      );

      await user.click(screen.getByRole('button', { name: 'Choose' }));
      const mediaButton = await screen.findByTitle('media-maff.png');
      await user.click(mediaButton);

      await waitFor(() => {
        expect(screen.queryByText('Select Logo')).not.toBeInTheDocument();
      });
    });

    it('keeps Supported By and Strategic Partners pickers independent', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderPartners(
        JSON.stringify({
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [{ name: 'MFP', description: '', logoUrl: '' }],
        }),
        onChange,
      );

      const [, strategicChoose] = screen.getAllByRole('button', { name: 'Choose' });
      await user.click(strategicChoose);
      const mediaButton = await screen.findByTitle('media-maff.png');
      await user.click(mediaButton);

      await waitFor(() => {
        const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
        const parsed = JSON.parse(lastCall);
        expect(parsed.strategicPartners[0].logoUrl).toBe('/public/media/media-maff/file');
        expect(parsed.supportedBy[0].logoUrl).toBe('');
      });
    });

    it('shows "No images found" when the library has nothing yet, without crashing', async () => {
      fetchMediaListMock.mockResolvedValue(emptyMediaListResponse);
      const user = userEvent.setup();
      renderPartners(
        JSON.stringify({
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [],
        }),
        () => {},
      );

      await user.click(screen.getByRole('button', { name: 'Choose' }));

      expect(await screen.findByText('No images found.')).toBeInTheDocument();
    });
  });
});
