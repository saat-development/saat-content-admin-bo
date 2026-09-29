import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CmsSectionDetail } from '../types';
import { EditCmsSectionForm } from './edit-cms-section-form';

const { fetchCmsSectionByIdMock, saveCmsSectionMock, updateCmsSectionStatusMock, pushMock } =
  vi.hoisted(() => ({
    fetchCmsSectionByIdMock: vi.fn(),
    saveCmsSectionMock: vi.fn(),
    updateCmsSectionStatusMock: vi.fn(),
    pushMock: vi.fn(),
  }));

const { toastErrorMock, toastSuccessMock, toastWarningMock } = vi.hoisted(() => ({
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
  toastWarningMock: vi.fn(),
}));

vi.mock('../api/cms-api', () => ({
  fetchCmsSectionById: fetchCmsSectionByIdMock,
  saveCmsSection: saveCmsSectionMock,
  updateCmsSectionStatus: updateCmsSectionStatusMock,
}));

vi.mock('./cms-section-version-history', () => ({
  CmsSectionVersionHistory: () => null,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('sonner', () => ({
  toast: {
    error: toastErrorMock,
    success: toastSuccessMock,
    warning: toastWarningMock,
  },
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

function renderForm(slug: 'wash' | 'water' = 'wash', sectionId = 'section-1') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <EditCmsSectionForm slug={slug} sectionId={sectionId} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  fetchCmsSectionByIdMock.mockReset();
  saveCmsSectionMock.mockReset();
  updateCmsSectionStatusMock.mockReset();
  pushMock.mockReset();

  fetchCmsSectionByIdMock.mockResolvedValue(baseSection);
  saveCmsSectionMock.mockResolvedValue(baseSection);
  updateCmsSectionStatusMock.mockResolvedValue({ ...baseSection, status: 'PUBLISHED' });
});

describe('EditCmsSectionForm', () => {
  it('blocks opening version history while the form has unsaved changes', async () => {
    const user = userEvent.setup();
    renderForm();

    await screen.findByDisplayValue('Existing Title');
    await user.type(screen.getByDisplayValue('Existing Title'), ' changed');
    await user.click(screen.getByRole('button', { name: 'History' }));

    expect(toastWarningMock).toHaveBeenCalledWith(
      'Save your changes before opening version history.',
    );
  });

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

  it('canonicalizes a WATER row still saved under its old (pre-rename) sectionKey on load, so the recognized guided editor still dispatches (regression: Codex finding — edit loading retained the old key unchanged)', async () => {
    fetchCmsSectionByIdMock.mockResolvedValue({
      ...baseSection,
      project: 'WATER',
      pageKey: 'Home',
      sectionKey: 'FEATURED_PRODUCTS',
      sectionType: 'CARDS',
    });
    renderForm('water');

    // Recognized as a real WATER section (not the free-text "legacy/unknown"
    // fallback), with the canonical key displayed and its guided editor
    // (FeaturedProductsEditor) actually dispatched.
    expect(await screen.findByText('Section Key: home-featured-products')).toBeInTheDocument();
    expect(screen.queryByText(/legacy\/custom section/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Add Product' })).toBeInTheDocument();
  });

  it('shows an error instead of the form when the section belongs to a different project', async () => {
    fetchCmsSectionByIdMock.mockResolvedValue({ ...baseSection, project: 'WATER' });
    renderForm();

    expect(
      await screen.findByText('This section does not belong to this project.'),
    ).toBeInTheDocument();
  });

  it('saves section metadata and both language translations in exactly one combined call', async () => {
    const user = userEvent.setup();
    renderForm();

    await screen.findByDisplayValue('Existing Title');

    const [saveButton] = screen.getAllByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(saveCmsSectionMock).toHaveBeenCalledWith(
        'section-1',
        expect.objectContaining({
          section: expect.objectContaining({
            pageKey: 'Home',
            sectionKey: 'home-hero',
            sectionType: 'Hero',
            displayOrder: 1,
            primaryMediaId: 'media-1',
          }),
          translations: {
            EN: expect.objectContaining({ title: 'Existing Title' }),
            KM: expect.objectContaining({ title: null, contentJson: {} }),
          },
        }),
      );
    });
    expect(saveCmsSectionMock).toHaveBeenCalledTimes(1);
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
      expect(saveCmsSectionMock).toHaveBeenCalledWith(
        'section-1',
        expect.objectContaining({
          section: expect.objectContaining({ primaryMediaId: null }),
        }),
      );
    });
  });

  it('shows a server error banner when saving fails', async () => {
    const user = userEvent.setup();
    saveCmsSectionMock.mockRejectedValue(new Error('boom'));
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

    it('slug="water" does NOT lock a section for a sectionKey that only exists in WASH\'s registry', async () => {
      // "home-services" is a real WASH-only key (wash-standard-card-sections.ts,
      // itemLabel "Service") that WATER's own registry has no entry for at
      // all — unlike "home-hero"/"home-benefits"/etc., which both projects
      // now legitimately share. For WATER, this key must stay a free,
      // editable field rather than being recognized/locked as a curated section.
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        project: 'WATER',
        sectionKey: 'home-services',
      });
      renderForm('water');

      expect(await screen.findByDisplayValue('Existing Title')).toBeInTheDocument();
      expect(screen.getByDisplayValue('home-services')).toBeInTheDocument();
      expect(screen.queryByText('Section Key: home-services')).not.toBeInTheDocument();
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
        expect(saveCmsSectionMock).toHaveBeenCalled();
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
        sectionKey: 'contact-info',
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
        await screen.findByText(
          'Each contact item needs a title, value, description, link, and action label.',
        ),
      ).toBeInTheDocument();
      expect(saveCmsSectionMock).not.toHaveBeenCalled();
    });

    it('allows Save Changes for CONTACT_INFO once the item is complete', async () => {
      const user = userEvent.setup();
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        project: 'WATER',
        pageKey: 'Contact',
        sectionKey: 'contact-info',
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
                  href: 'tel:+85512345678',
                  action: 'Call Now',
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
        expect(saveCmsSectionMock).toHaveBeenCalled();
      });
      expect(
        screen.queryByText(
          'Each contact item needs a title, value, description, link, and action label.',
        ),
      ).not.toBeInTheDocument();
    });

    it('blocks Save Changes for a half-filled primary Button Text/URL pair on any WATER section', async () => {
      const user = userEvent.setup();
      fetchCmsSectionByIdMock.mockResolvedValue({
        ...baseSection,
        project: 'WATER',
        pageKey: 'Contact',
        sectionKey: 'contact-hero',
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
      expect(saveCmsSectionMock).not.toHaveBeenCalled();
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
      expect(saveCmsSectionMock).not.toHaveBeenCalled();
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
        expect(saveCmsSectionMock).toHaveBeenCalled();
      });
      expect(
        screen.queryByText('Each item needs a title and description.'),
      ).not.toBeInTheDocument();
    });
  });
});
