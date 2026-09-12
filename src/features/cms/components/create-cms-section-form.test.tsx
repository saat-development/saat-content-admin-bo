import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaAsset, MediaListApiResponse } from '@/features/media/types';

import { CreateCmsSectionForm } from './create-cms-section-form';

const { createCmsSectionMock, upsertCmsSectionTranslationMock, fetchMediaListMock, pushMock } =
  vi.hoisted(() => ({
    createCmsSectionMock: vi.fn(),
    upsertCmsSectionTranslationMock: vi.fn(),
    fetchMediaListMock: vi.fn(),
    pushMock: vi.fn(),
  }));

vi.mock('../api/cms-api', () => ({
  createCmsSection: createCmsSectionMock,
  upsertCmsSectionTranslation: upsertCmsSectionTranslationMock,
}));

vi.mock('@/features/media/api/media-api', () => ({
  fetchMediaList: fetchMediaListMock,
  uploadMedia: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

function makeMedia(id: string): MediaAsset {
  return {
    id,
    project: 'WATER',
    originalFilename: `${id}.png`,
    storageKey: `water/${id}.png`,
    publicUrl: `/public/media/${id}/file`,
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
  data: [makeMedia('media-1')],
  meta: { page: 1, limit: 8, total: 1, totalPages: 1 },
};

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CreateCmsSectionForm slug="water" />
    </QueryClientProvider>,
  );
}

async function selectSectionType(user: ReturnType<typeof userEvent.setup>, name: string) {
  const comboboxes = screen.getAllByRole('combobox');
  await user.click(comboboxes[1]); // [0] is Page, [1] is Section Type
  // The option list renders into a portal asynchronously — getByRole here
  // raced it and was flaky under CI's slower/loaded environment even
  // though it usually passed locally. findByRole actually waits.
  await user.click(await screen.findByRole('option', { name }));
}

beforeEach(() => {
  createCmsSectionMock.mockReset();
  upsertCmsSectionTranslationMock.mockReset();
  fetchMediaListMock.mockReset();
  pushMock.mockReset();

  fetchMediaListMock.mockResolvedValue(mediaListResponse);
  upsertCmsSectionTranslationMock.mockResolvedValue({});
});

describe('CreateCmsSectionForm', () => {
  it('renders with sensible defaults and a required Section Type', async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.getByDisplayValue('hero-home')).toBeInTheDocument();

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    expect(await screen.findByText('Section type is required')).toBeInTheDocument();
    expect(createCmsSectionMock).not.toHaveBeenCalled();
  });

  it('creates the section and its EN translation, then navigates to preview', async () => {
    const user = userEvent.setup();
    createCmsSectionMock.mockResolvedValue({ id: 'section-1' });
    renderForm();

    await selectSectionType(user, 'Hero');
    await user.type(screen.getByLabelText('Title'), 'My Hero Title');

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(createCmsSectionMock).toHaveBeenCalledWith(
        expect.objectContaining({
          project: 'WATER',
          pageKey: 'Home',
          sectionKey: 'hero-home',
          sectionType: 'Hero',
          displayOrder: 1,
        }),
      );
    });

    await waitFor(() => {
      expect(upsertCmsSectionTranslationMock).toHaveBeenCalledWith(
        'section-1',
        'EN',
        expect.objectContaining({ title: 'My Hero Title' }),
      );
    });

    // KM translation is entirely empty, so it must not be sent at all.
    expect(upsertCmsSectionTranslationMock).not.toHaveBeenCalledWith(
      'section-1',
      'KM',
      expect.anything(),
    );

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/admin/water/cms/section-1/preview');
    });
  });

  it('includes the guided FAQ content as parsed JSON in the translation payload', async () => {
    const user = userEvent.setup();
    createCmsSectionMock.mockResolvedValue({ id: 'section-2' });
    renderForm();

    await selectSectionType(user, 'FAQ');
    await user.type(screen.getByLabelText('Title'), 'FAQ Section');
    await user.click(screen.getByRole('button', { name: /add question/i }));
    await user.type(screen.getByLabelText('Question'), 'Is it safe?');

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(upsertCmsSectionTranslationMock).toHaveBeenCalledWith(
        'section-2',
        'EN',
        expect.objectContaining({
          contentJson: { faqs: [{ question: 'Is it safe?', answer: '' }] },
        }),
      );
    });
  });

  it('lets the admin pick a primary media asset and includes it on create', async () => {
    const user = userEvent.setup();
    createCmsSectionMock.mockResolvedValue({ id: 'section-3' });
    renderForm();

    await selectSectionType(user, 'Hero');
    await user.type(screen.getByLabelText('Title'), 'Has Media');

    await user.click(screen.getByRole('button', { name: 'Choose Media' }));
    const item = await screen.findByTitle('media-1.png');
    await user.click(item);

    expect(await screen.findByText('media-1.png')).toBeInTheDocument();

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(createCmsSectionMock).toHaveBeenCalledWith(
        expect.objectContaining({ primaryMediaId: 'media-1' }),
      );
    });
  });

  it('shows a server error banner when section creation fails', async () => {
    const user = userEvent.setup();
    createCmsSectionMock.mockRejectedValue(new Error('boom'));
    renderForm();

    await selectSectionType(user, 'Hero');

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
    expect(pushMock).not.toHaveBeenCalled();
  });
});
