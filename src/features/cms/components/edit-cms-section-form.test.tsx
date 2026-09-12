import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CmsSectionDetail } from '../types';
import { EditCmsSectionForm } from './edit-cms-section-form';

const {
  fetchCmsSectionByIdMock,
  updateCmsSectionMock,
  updateCmsSectionStatusMock,
  upsertCmsSectionTranslationMock,
  pushMock,
} = vi.hoisted(() => ({
  fetchCmsSectionByIdMock: vi.fn(),
  updateCmsSectionMock: vi.fn(),
  updateCmsSectionStatusMock: vi.fn(),
  upsertCmsSectionTranslationMock: vi.fn(),
  pushMock: vi.fn(),
}));

vi.mock('../api/cms-api', () => ({
  fetchCmsSectionById: fetchCmsSectionByIdMock,
  updateCmsSection: updateCmsSectionMock,
  updateCmsSectionStatus: updateCmsSectionStatusMock,
  upsertCmsSectionTranslation: upsertCmsSectionTranslationMock,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

const baseSection: CmsSectionDetail = {
  id: 'section-1',
  project: 'WATER',
  pageKey: 'Home',
  sectionKey: 'home-hero',
  sectionType: 'Hero',
  status: 'DRAFT',
  displayOrder: 1,
  primaryMediaId: 'media-1',
  primaryMedia: {
    id: 'media-1',
    publicUrl: '/public/media/media-1/file',
    originalFilename: 'hero.png',
  },
  publishAt: null,
  unpublishAt: null,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
  translations: [
    {
      id: 't-en',
      sectionId: 'section-1',
      language: 'EN',
      title: 'Existing Title',
      subtitle: null,
      description: null,
      contentJson: null,
      buttonText: null,
      buttonUrl: null,
      createdAt: '2026-08-01T00:00:00.000Z',
      updatedAt: '2026-08-01T00:00:00.000Z',
    },
  ],
};

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <EditCmsSectionForm slug="water" sectionId="section-1" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  fetchCmsSectionByIdMock.mockReset();
  updateCmsSectionMock.mockReset();
  updateCmsSectionStatusMock.mockReset();
  upsertCmsSectionTranslationMock.mockReset();
  pushMock.mockReset();

  fetchCmsSectionByIdMock.mockResolvedValue(baseSection);
  updateCmsSectionMock.mockResolvedValue(baseSection);
  updateCmsSectionStatusMock.mockResolvedValue({ ...baseSection, status: 'PUBLISHED' });
  upsertCmsSectionTranslationMock.mockResolvedValue({});
});

describe('EditCmsSectionForm', () => {
  it('loads the existing section into the form', async () => {
    renderForm();

    expect(await screen.findByDisplayValue('Existing Title')).toBeInTheDocument();
    expect(screen.getByDisplayValue('home-hero')).toBeInTheDocument();
    expect(screen.getByText('hero.png')).toBeInTheDocument();
  });

  it('shows an error instead of the form when the section belongs to a different project', async () => {
    fetchCmsSectionByIdMock.mockResolvedValue({ ...baseSection, project: 'WASH' });
    renderForm();

    expect(
      await screen.findByText('This section does not belong to this project.'),
    ).toBeInTheDocument();
  });

  it('saves section metadata and both language translations on Save Changes', async () => {
    const user = userEvent.setup();
    renderForm();

    await screen.findByDisplayValue('Existing Title');

    const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(updateCmsSectionMock).toHaveBeenCalledWith(
        'section-1',
        expect.objectContaining({
          pageKey: 'Home',
          sectionKey: 'home-hero',
          sectionType: 'Hero',
          displayOrder: 1,
          primaryMediaId: 'media-1',
        }),
      );
    });

    await waitFor(() => {
      expect(upsertCmsSectionTranslationMock).toHaveBeenCalledWith(
        'section-1',
        'EN',
        expect.objectContaining({ title: 'Existing Title' }),
      );
      expect(upsertCmsSectionTranslationMock).toHaveBeenCalledWith(
        'section-1',
        'KM',
        expect.objectContaining({ title: null, contentJson: {} }),
      );
    });
  });

  it('publishes the section via the status action', async () => {
    const user = userEvent.setup();
    renderForm();

    await screen.findByDisplayValue('Existing Title');

    await user.click(screen.getByRole('button', { name: 'Publish Changes' }));

    await waitFor(() => {
      expect(updateCmsSectionStatusMock).toHaveBeenCalledWith('section-1', 'PUBLISHED');
    });
  });

  it('lets the admin remove the selected primary media and saves it as cleared', async () => {
    const user = userEvent.setup();
    renderForm();

    await screen.findByDisplayValue('Existing Title');
    await user.click(screen.getByRole('button', { name: 'Remove' }));

    expect(screen.getByText('No media selected')).toBeInTheDocument();

    const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(updateCmsSectionMock).toHaveBeenCalledWith(
        'section-1',
        expect.objectContaining({ primaryMediaId: null }),
      );
    });
  });

  it('shows a server error banner when saving fails', async () => {
    const user = userEvent.setup();
    updateCmsSectionMock.mockRejectedValue(new Error('boom'));
    renderForm();

    await screen.findByDisplayValue('Existing Title');

    const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
  });
});
