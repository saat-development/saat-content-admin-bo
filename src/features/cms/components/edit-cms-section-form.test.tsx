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
  project: 'WASH',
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

function renderForm(slug: 'wash' | 'water' = 'wash') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <EditCmsSectionForm slug={slug} sectionId="section-1" />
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
    // home-hero is a recognized WASH section, so it renders as a read-only
    // "Page > Section" summary plus Key/Type badges rather than a free text input.
    expect(screen.getByText('Section Key: home-hero')).toBeInTheDocument();
    expect(screen.getByText('Section Type: Hero')).toBeInTheDocument();
    expect(screen.getByText('hero.png')).toBeInTheDocument();
  });

  it('keeps a legacy/unknown sectionKey freely editable and unchanged', async () => {
    fetchCmsSectionByIdMock.mockResolvedValue({
      ...baseSection,
      pageKey: 'Home',
      sectionKey: 'legacy-custom-block',
      sectionType: 'Impact',
    });
    renderForm();

    expect(await screen.findByDisplayValue('Existing Title')).toBeInTheDocument();
    expect(screen.getByDisplayValue('legacy-custom-block')).toBeInTheDocument();
    expect(screen.getByText(/legacy\/custom section/i)).toBeInTheDocument();
  });

  it('shows an error instead of the form when the section belongs to a different project', async () => {
    fetchCmsSectionByIdMock.mockResolvedValue({ ...baseSection, project: 'WATER' });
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

  describe('project scoping: WASH-only locking must not apply to WATER', () => {
    it('slug="wash" keeps a known home-hero section locked/read-only', async () => {
      renderForm('wash');

      expect(await screen.findByDisplayValue('Existing Title')).toBeInTheDocument();
      expect(screen.getByText('Section Key: home-hero')).toBeInTheDocument();
      expect(screen.getByText('Section Type: Hero')).toBeInTheDocument();
      // No free-text Section Key input in the locked state.
      expect(screen.queryByLabelText(/section key/i)).not.toBeInTheDocument();
    });

    it('slug="water" does NOT lock a section just because its sectionKey matches a WASH one', async () => {
      fetchCmsSectionByIdMock.mockResolvedValue({ ...baseSection, project: 'WATER' });
      renderForm('water');

      expect(await screen.findByDisplayValue('Existing Title')).toBeInTheDocument();
      // sectionKey is still "home-hero", but for WATER it must stay a free,
      // editable field rather than being recognized/locked as a WASH section.
      expect(screen.getByDisplayValue('home-hero')).toBeInTheDocument();
      expect(screen.queryByText('Section Key: home-hero')).not.toBeInTheDocument();
    });

    it('slug="water" never applies WASH guided validation even if sectionKey matches one', async () => {
      const user = userEvent.setup();
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        project: 'WATER',
        sectionKey: 'home-faq',
        sectionType: 'FAQ',
        translations: [
          {
            ...baseSection.translations![0],
            contentJson: { faqs: [{ question: 'Q only, no answer', answer: '' }] },
          },
        ],
      });
      renderForm('water');

      await screen.findByDisplayValue('Existing Title');

      const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
      await user.click(saveButton);

      // WASH's FAQ guided validation ("Each question needs both a question
      // and an answer.") must not fire for a WATER section, even though its
      // sectionKey/sectionType coincidentally match home-faq/FAQ.
      await waitFor(() => {
        expect(updateCmsSectionMock).toHaveBeenCalled();
      });
      expect(
        screen.queryByText('Each question needs both a question and an answer.'),
      ).not.toBeInTheDocument();
    });
  });

  describe('WATER guided validation on Edit (fix: incomplete guided content could be saved)', () => {
    it('blocks Save Changes for CONTACT_INFO with an incomplete item', async () => {
      const user = userEvent.setup();
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        project: 'WATER',
        pageKey: 'Contact',
        sectionKey: 'CONTACT_INFO',
        sectionType: 'CONTACT',
        translations: [
          {
            ...baseSection.translations![0],
            contentJson: {
              items: [{ icon: 'Phone', title: 'Call Us', value: '', description: '' }],
            },
          },
        ],
      });
      renderForm('water');

      await screen.findByDisplayValue('Existing Title');

      const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Each contact item needs a title, value, and description.'),
      ).toBeInTheDocument();
      expect(updateCmsSectionMock).not.toHaveBeenCalled();
    });

    it('allows Save Changes for CONTACT_INFO once the item is complete', async () => {
      const user = userEvent.setup();
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        project: 'WATER',
        pageKey: 'Contact',
        sectionKey: 'CONTACT_INFO',
        sectionType: 'CONTACT',
        translations: [
          {
            ...baseSection.translations![0],
            contentJson: {
              items: [
                {
                  icon: 'Phone',
                  title: 'Call Us',
                  value: '+855 12 345 678',
                  description: 'Mon-Sat, 8am-6pm',
                },
              ],
            },
          },
        ],
      });
      renderForm('water');

      await screen.findByDisplayValue('Existing Title');

      const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(updateCmsSectionMock).toHaveBeenCalled();
      });
      expect(
        screen.queryByText('Each contact item needs a title, value, and description.'),
      ).not.toBeInTheDocument();
    });

    it('blocks Save Changes for a half-filled primary Button Text/URL pair on any WATER section', async () => {
      const user = userEvent.setup();
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        project: 'WATER',
        pageKey: 'Contact',
        sectionKey: 'CONTACT_HERO',
        sectionType: 'HERO',
        translations: [
          {
            ...baseSection.translations![0],
            buttonText: 'Chat With Us',
            buttonUrl: null,
          },
        ],
      });
      renderForm('water');

      await screen.findByDisplayValue('Existing Title');

      const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Button needs both text and a URL, or leave both blank.'),
      ).toBeInTheDocument();
      expect(updateCmsSectionMock).not.toHaveBeenCalled();
    });
  });

  describe('standard-card item completeness validation on Edit', () => {
    it('blocks Save Changes for home-benefits with a blank-title card', async () => {
      const user = userEvent.setup();
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        sectionKey: 'home-benefits',
        sectionType: 'Cards',
        translations: [
          {
            ...baseSection.translations![0],
            contentJson: { items: [{ title: '', description: 'Cuts water usage.' }] },
          },
        ],
      });
      renderForm('wash');

      await screen.findByDisplayValue('Existing Title');

      const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Each item needs a title and description.'),
      ).toBeInTheDocument();
      expect(updateCmsSectionMock).not.toHaveBeenCalled();
    });

    it('allows Save Changes for home-benefits once the card is complete', async () => {
      const user = userEvent.setup();
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        sectionKey: 'home-benefits',
        sectionType: 'Cards',
        translations: [
          {
            ...baseSection.translations![0],
            contentJson: { items: [{ title: 'Save Water', description: 'Cuts water usage.' }] },
          },
        ],
      });
      renderForm('wash');

      await screen.findByDisplayValue('Existing Title');

      const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(updateCmsSectionMock).toHaveBeenCalled();
      });
      expect(
        screen.queryByText('Each item needs a title and description.'),
      ).not.toBeInTheDocument();
    });
  });
});
