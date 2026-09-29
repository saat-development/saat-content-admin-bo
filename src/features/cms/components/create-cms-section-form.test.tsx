import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaAsset, MediaListApiResponse } from '@/features/media/types';

import { CreateCmsSectionForm } from './create-cms-section-form';

const { createCmsSectionWithTranslationsMock, fetchCmsSectionsMock, fetchMediaListMock, pushMock } =
  vi.hoisted(() => ({
    createCmsSectionWithTranslationsMock: vi.fn(),
    fetchCmsSectionsMock: vi.fn(),
    fetchMediaListMock: vi.fn(),
    pushMock: vi.fn(),
  }));

vi.mock('../api/cms-api', () => ({
  createCmsSectionWithTranslations: createCmsSectionWithTranslationsMock,
  fetchCmsSections: fetchCmsSectionsMock,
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
    project: 'WASH',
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

function renderForm(slug: 'wash' | 'water' = 'wash') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CreateCmsSectionForm slug={slug} />
    </QueryClientProvider>,
  );
}

async function selectSection(user: ReturnType<typeof userEvent.setup>, name: string) {
  const comboboxes = screen.getAllByRole('combobox');
  await user.click(comboboxes[1]); // [0] is Page, [1] is Section
  // The option list renders into a portal asynchronously — getByRole here
  // raced it and was flaky under CI's slower/loaded environment even
  // though it usually passed locally. findByRole actually waits.
  await user.click(await screen.findByRole('option', { name }));
}

async function selectPageAndSection(
  user: ReturnType<typeof userEvent.setup>,
  pageName: string,
  sectionName: string,
) {
  const comboboxes = screen.getAllByRole('combobox');
  await user.click(comboboxes[0]);
  await user.click(await screen.findByRole('option', { name: pageName }));
  await selectSection(user, sectionName);
}

beforeEach(() => {
  createCmsSectionWithTranslationsMock.mockReset();
  fetchCmsSectionsMock.mockReset();
  fetchMediaListMock.mockReset();
  pushMock.mockReset();

  fetchCmsSectionsMock.mockResolvedValue({
    data: [],
    meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
  });
  fetchMediaListMock.mockResolvedValue(mediaListResponse);
  createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-1' });
});

describe('CreateCmsSectionForm', () => {
  it('renders with sensible defaults and requires a Section to be chosen', async () => {
    const user = userEvent.setup();
    renderForm();

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    expect(await screen.findByText('Section type is required')).toBeInTheDocument();
    expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
  });

  it('derives sectionKey and sectionType from the selected Page + Section', async () => {
    const user = userEvent.setup();
    renderForm();

    await selectSection(user, 'Hero');

    expect(screen.getByText('Section Key: home-hero')).toBeInTheDocument();
    expect(screen.getByText('Section Type: Hero')).toBeInTheDocument();
  });

  it('creates the section and its EN translation in one combined call, then navigates to preview', async () => {
    const user = userEvent.setup();
    createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-1' });
    renderForm();

    await selectSection(user, 'Hero');
    await user.type(screen.getByLabelText('Title'), 'My Hero Title');

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
        expect.objectContaining({
          project: 'WASH',
          pageKey: 'Home',
          sectionKey: 'home-hero',
          sectionType: 'Hero',
          displayOrder: 1,
          translations: {
            EN: expect.objectContaining({ title: 'My Hero Title' }),
          },
        }),
      );
    });
    expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/admin/wash/cms/section-1/preview');
    });
  });

  it('includes the guided FAQ content as parsed JSON in the translation payload', async () => {
    const user = userEvent.setup();
    createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-2' });
    renderForm();

    await selectSection(user, 'FAQ');
    await user.type(screen.getByLabelText('Title'), 'FAQ Section');
    await user.click(screen.getByRole('button', { name: /add question/i }));
    await user.type(screen.getByLabelText('Question'), 'Is it safe?');
    await user.type(screen.getByLabelText('Answer'), 'Yes, completely.');

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
        expect.objectContaining({
          translations: expect.objectContaining({
            EN: expect.objectContaining({
              contentJson: { faqs: [{ question: 'Is it safe?', answer: 'Yes, completely.' }] },
            }),
          }),
        }),
      );
    });
  });

  it('lets the admin pick a primary media asset and includes it on create', async () => {
    const user = userEvent.setup();
    createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-3' });
    renderForm();

    await selectSection(user, 'Hero');
    await user.type(screen.getByLabelText('Title'), 'Has Media');

    await user.click(screen.getByRole('button', { name: 'Choose Media' }));
    const item = await screen.findByTitle('media-1.png');
    await user.click(item);

    expect(await screen.findByText('media-1.png')).toBeInTheDocument();

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
        expect.objectContaining({ primaryMediaId: 'media-1' }),
      );
    });
  });

  it('shows a server error banner when section creation fails', async () => {
    const user = userEvent.setup();
    createCmsSectionWithTranslationsMock.mockRejectedValue(new Error('boom'));
    renderForm();

    await selectSection(user, 'Hero');

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('blocks creating a duplicate sectionKey already used on this page', async () => {
    const user = userEvent.setup();
    fetchCmsSectionsMock.mockResolvedValue({
      data: [
        {
          id: 'existing-1',
          project: 'WASH',
          pageKey: 'Home',
          sectionKey: 'home-hero',
          sectionType: 'Hero',
          status: 'DRAFT',
          displayOrder: 1,
          primaryMediaId: null,
          publishAt: null,
          unpublishAt: null,
          createdAt: '2026-08-01T00:00:00.000Z',
          updatedAt: '2026-08-01T00:00:00.000Z',
        },
      ],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
    renderForm();

    const comboboxes = screen.getAllByRole('combobox');
    await user.click(comboboxes[1]);
    expect(
      await screen.findByRole('option', { name: /Hero \(already exists\)/ }),
    ).toBeInTheDocument();
  });

  it('keeps the EN and KM guided Cards content independent for a standard-cards section', async () => {
    const user = userEvent.setup();
    renderForm();

    await selectSection(user, 'Benefits');

    // EN tab is active by default.
    await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));
    await user.type(screen.getByPlaceholderText(/fast installation/i), 'EN Benefit');

    await user.click(screen.getByRole('tab', { name: /khmer/i }));
    expect(screen.queryByDisplayValue('EN Benefit')).not.toBeInTheDocument();
    expect(screen.getByText(/no benefits yet/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));
    await user.type(screen.getByPlaceholderText(/fast installation/i), 'KM Benefit');

    await user.click(screen.getByRole('tab', { name: /english/i }));
    expect(screen.getByDisplayValue('EN Benefit')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('KM Benefit')).not.toBeInTheDocument();
  });

  it('blocks saving home-about with 0 or 1 features and allows saving with 2+', async () => {
    const user = userEvent.setup();
    createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-about' });
    renderForm();

    await selectSection(user, 'About');
    await user.type(screen.getByLabelText('Title'), 'About Teaser');

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });

    // 0 features.
    await user.click(saveButton);
    expect(await screen.findByText('Add at least 2 features.')).toBeInTheDocument();
    expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();

    // 1 feature.
    await user.click(screen.getByRole('button', { name: '+ Add Feature' }));
    await user.click(saveButton);
    expect(await screen.findByText('Add at least 2 features.')).toBeInTheDocument();
    expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();

    // 2 features - now allowed, once both are actually filled in.
    await user.click(screen.getByRole('button', { name: '+ Add Feature' }));
    const titleInputs = screen.getAllByPlaceholderText(/fast installation/i);
    const descriptionInputs = screen.getAllByPlaceholderText(/set up in under 30 minutes/i);
    await user.type(titleInputs[0], 'Reliable Uptime');
    await user.type(descriptionInputs[0], '99% uptime with proactive monitoring.');
    await user.type(titleInputs[1], 'Local Support');
    await user.type(descriptionInputs[1], 'Cambodia-based technicians on call.');
    await user.click(saveButton);

    await waitFor(() => {
      expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
        expect.objectContaining({ sectionKey: 'home-about', sectionType: 'Cards' }),
      );
    });
    expect(screen.queryByText('Add at least 2 features.')).not.toBeInTheDocument();
    expect(screen.queryByText('Each item needs a title and description.')).not.toBeInTheDocument();
  });

  it('blocks saving home-about when 2 features exist but are blank/incomplete', async () => {
    const user = userEvent.setup();
    renderForm();

    await selectSection(user, 'About');
    await user.type(screen.getByLabelText('Title'), 'About Teaser');

    await user.click(screen.getByRole('button', { name: '+ Add Feature' }));
    await user.click(screen.getByRole('button', { name: '+ Add Feature' }));

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    expect(await screen.findByText('Each item needs a title and description.')).toBeInTheDocument();
    expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
  });

  it('blocks saving home-faq when a question row is incomplete', async () => {
    const user = userEvent.setup();
    renderForm();

    await selectSection(user, 'FAQ');
    await user.type(screen.getByLabelText('Title'), 'FAQ Section');
    await user.click(screen.getByRole('button', { name: /add question/i }));
    await user.type(screen.getByLabelText('Question'), 'Question only, no answer');

    const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
    await user.click(saveButton);

    expect(
      await screen.findByText('Each question needs both a question and an answer.'),
    ).toBeInTheDocument();
    expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
  });

  it('keeps EN and KM FAQ content independent for home-faq', async () => {
    const user = userEvent.setup();
    renderForm();

    await selectSection(user, 'FAQ');

    // EN tab is active by default.
    await user.click(screen.getByRole('button', { name: /add question/i }));
    await user.type(screen.getByLabelText('Question'), 'EN Question');

    await user.click(screen.getByRole('tab', { name: /khmer/i }));
    expect(screen.queryByDisplayValue('EN Question')).not.toBeInTheDocument();
    expect(screen.getByText(/no questions yet/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add question/i }));
    await user.type(screen.getByLabelText('Question'), 'KM Question');

    await user.click(screen.getByRole('tab', { name: /english/i }));
    expect(screen.getByDisplayValue('EN Question')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('KM Question')).not.toBeInTheDocument();
  });

  describe('home-cta secondary button', () => {
    it('leaves the primary button behavior unchanged and blocks a half-filled secondary pair', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'CTA');
      await user.type(screen.getByLabelText('Title'), 'CTA Section');

      const buttonTextInputs = screen.getAllByLabelText('Button Text');
      await user.type(buttonTextInputs[0], 'Get Started');

      // Secondary text without a URL should block save.
      await user.type(buttonTextInputs[1], 'Contact Us');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Secondary button needs both text and a URL, or leave both blank.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('blocks a secondary URL provided without secondary text', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'CTA');
      await user.type(screen.getByLabelText('Title'), 'CTA Section');

      const comboboxes = screen.getAllByRole('combobox');
      // [0] Page, [1] Section, [2] primary Button URL, [3] secondary Button URL.
      await user.click(comboboxes[3]);
      await user.click(await screen.findByRole('option', { name: /custom link/i }));
      await user.type(screen.getByLabelText('Custom button link'), '/contact');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Secondary button needs both text and a URL, or leave both blank.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('allows saving with both secondary fields blank, and with both filled', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-cta' });
      renderForm();

      await selectSection(user, 'CTA');
      await user.type(screen.getByLabelText('Title'), 'CTA Section');

      const buttonTextInputs = screen.getAllByLabelText('Button Text');
      await user.type(buttonTextInputs[0], 'Get Started');

      // Both secondary fields blank - valid, saves successfully.
      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({ sectionKey: 'home-cta', sectionType: 'CTA' }),
        );
      });
      expect(
        screen.queryByText('Secondary button needs both text and a URL, or leave both blank.'),
      ).not.toBeInTheDocument();
    });

    it('saves both secondary fields together under contentJson, preserving the primary button contract', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-cta-2' });
      renderForm();

      await selectSection(user, 'CTA');
      await user.type(screen.getByLabelText('Title'), 'CTA Section');

      const buttonTextInputs = screen.getAllByLabelText('Button Text');
      await user.type(buttonTextInputs[0], 'Get Started');
      await user.type(buttonTextInputs[1], 'Contact Us');

      const comboboxes = screen.getAllByRole('combobox');
      await user.click(comboboxes[3]);
      await user.click(await screen.findByRole('option', { name: /custom link/i }));
      await user.type(screen.getByLabelText('Custom button link'), '/contact');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            translations: expect.objectContaining({
              EN: expect.objectContaining({
                buttonText: 'Get Started',
                contentJson: { secondaryButtonText: 'Contact Us', secondaryButtonUrl: '/contact' },
              }),
            }),
          }),
        );
      });
    });

    it('keeps EN and KM secondary button content independent', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'CTA');

      const enSecondaryText = screen.getAllByLabelText('Button Text')[1];
      await user.type(enSecondaryText, 'EN Secondary');

      await user.click(screen.getByRole('tab', { name: /khmer/i }));
      expect(screen.queryByDisplayValue('EN Secondary')).not.toBeInTheDocument();

      const kmSecondaryText = screen.getAllByLabelText('Button Text')[1];
      await user.type(kmSecondaryText, 'KM Secondary');

      await user.click(screen.getByRole('tab', { name: /english/i }));
      expect(screen.getByDisplayValue('EN Secondary')).toBeInTheDocument();
      expect(screen.queryByDisplayValue('KM Secondary')).not.toBeInTheDocument();
    });
  });

  describe('home-hero guided editor', () => {
    it('blocks saving a blank hero image entry', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'Hero');
      await user.type(screen.getByLabelText('Title'), 'Hero Section');
      await user.click(screen.getByRole('button', { name: '+ Add Image' }));

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Remove blank hero images, or fill them in.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('blocks saving a blank trust item entry', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'Hero');
      await user.type(screen.getByLabelText('Title'), 'Hero Section');
      await user.click(screen.getByRole('button', { name: '+ Add Trust Item' }));

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Remove blank trust items, or fill them in.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('blocks a half-filled hero secondary button, matching home-cta behavior', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'Hero');
      await user.type(screen.getByLabelText('Title'), 'Hero Section');

      const buttonTextInputs = screen.getAllByLabelText('Button Text');
      await user.type(buttonTextInputs[1], 'Learn More');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Secondary button needs both text and a URL, or leave both blank.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('saves valid images, trust items, and secondary button together; Primary Media stays separate', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-hero' });
      renderForm();

      await selectSection(user, 'Hero');
      await user.type(screen.getByLabelText('Title'), 'Hero Section');

      await user.click(screen.getByRole('button', { name: '+ Add Image' }));
      await user.type(screen.getByPlaceholderText(/choose from library/i), '/img/a.png');

      await user.click(screen.getByRole('button', { name: '+ Add Trust Item' }));
      await user.type(
        screen.getByPlaceholderText(/industrial-grade machines/i),
        'Industrial-grade machines',
      );

      // Choose Primary Media too, to confirm it's independent of images[].
      await user.click(screen.getByRole('button', { name: 'Choose Media' }));
      const mediaItem = await screen.findByTitle('media-1.png');
      await user.click(mediaItem);

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            sectionKey: 'home-hero',
            sectionType: 'Hero',
            primaryMediaId: 'media-1',
          }),
        );
      });

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            translations: expect.objectContaining({
              EN: expect.objectContaining({
                contentJson: {
                  images: ['/img/a.png'],
                  trustItems: ['Industrial-grade machines'],
                  secondaryButtonText: '',
                  secondaryButtonUrl: '',
                },
              }),
            }),
          }),
        );
      });
    });

    it('keeps EN and KM hero content (images, trust items) independent', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'Hero');

      await user.click(screen.getByRole('button', { name: '+ Add Image' }));
      await user.type(screen.getByPlaceholderText(/choose from library/i), 'EN Image');

      await user.click(screen.getByRole('tab', { name: /khmer/i }));
      expect(screen.queryByDisplayValue('EN Image')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '+ Add Image' }));
      await user.type(screen.getByPlaceholderText(/choose from library/i), 'KM Image');

      await user.click(screen.getByRole('tab', { name: /english/i }));
      expect(screen.getByDisplayValue('EN Image')).toBeInTheDocument();
      expect(screen.queryByDisplayValue('KM Image')).not.toBeInTheDocument();
    });
  });

  describe('contact-info guided editor', () => {
    it('blocks saving an incomplete contact item (missing value/description)', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectPageAndSection(user, 'Contact', 'Contact Info');
      await user.click(screen.getByRole('button', { name: '+ Add Contact Item' }));
      await user.type(screen.getByPlaceholderText(/e\.g\. call us/i), 'Call Us');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Each contact item needs a title, value, and description.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('saves a complete contact item successfully', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-contact-info' });
      renderForm();

      await selectPageAndSection(user, 'Contact', 'Contact Info');
      await user.click(screen.getByRole('button', { name: '+ Add Contact Item' }));
      await user.type(screen.getByPlaceholderText(/e\.g\. call us/i), 'Call Us');
      await user.type(screen.getByLabelText('Value'), '+855 12 345 678');
      await user.type(screen.getByPlaceholderText(/mon-sat/i), 'Mon-Sat, 8am-6pm');
      await user.click(screen.getByLabelText('Icon'));
      await user.click(await screen.findByRole('option', { name: 'Phone' }));

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            translations: expect.objectContaining({
              EN: expect.objectContaining({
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
              }),
            }),
          }),
        );
      });
    });

    it('keeps EN and KM contact-info content independent', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectPageAndSection(user, 'Contact', 'Contact Info');

      await user.click(screen.getByRole('button', { name: '+ Add Contact Item' }));
      await user.type(screen.getByPlaceholderText(/e\.g\. call us/i), 'EN Title');

      await user.click(screen.getByRole('tab', { name: /khmer/i }));
      expect(screen.queryByDisplayValue('EN Title')).not.toBeInTheDocument();
      expect(screen.getByText(/no contact items yet/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '+ Add Contact Item' }));
      await user.type(screen.getByPlaceholderText(/e\.g\. call us/i), 'KM Title');

      await user.click(screen.getByRole('tab', { name: /english/i }));
      expect(screen.getByDisplayValue('EN Title')).toBeInTheDocument();
      expect(screen.queryByDisplayValue('KM Title')).not.toBeInTheDocument();
    });
  });

  describe('contact-office guided editor', () => {
    it('blocks saving an office detail missing a line', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectPageAndSection(user, 'Contact', 'Office Details');
      await user.click(screen.getByRole('button', { name: '+ Add Office Detail' }));
      await user.type(screen.getByPlaceholderText(/main office/i), 'Main Office');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText(
          'Each office detail needs a title and at least one non-blank line.',
        ),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('saves complete office details and mapQuery successfully', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-contact-office' });
      renderForm();

      await selectPageAndSection(user, 'Contact', 'Office Details');
      await user.click(screen.getByRole('button', { name: '+ Add Office Detail' }));
      await user.type(screen.getByPlaceholderText(/main office/i), 'Main Office');
      await user.click(screen.getByRole('button', { name: '+ Add Line' }));
      await user.type(screen.getByPlaceholderText(/123 example street/i), '123 Example Street');
      await user.type(screen.getByLabelText('Map Query'), 'SAAT Wash Phnom Penh');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            translations: expect.objectContaining({
              EN: expect.objectContaining({
                contentJson: {
                  details: [{ icon: '', title: 'Main Office', lines: ['123 Example Street'] }],
                  mapQuery: 'SAAT Wash Phnom Penh',
                },
              }),
            }),
          }),
        );
      });
    });

    it('keeps EN and KM office-detail content independent', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectPageAndSection(user, 'Contact', 'Office Details');

      await user.click(screen.getByRole('button', { name: '+ Add Office Detail' }));
      await user.type(screen.getByPlaceholderText(/main office/i), 'EN Office');

      await user.click(screen.getByRole('tab', { name: /khmer/i }));
      expect(screen.queryByDisplayValue('EN Office')).not.toBeInTheDocument();
      expect(screen.getByText(/no office details yet/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '+ Add Office Detail' }));
      await user.type(screen.getByPlaceholderText(/main office/i), 'KM Office');

      await user.click(screen.getByRole('tab', { name: /english/i }));
      expect(screen.getByDisplayValue('EN Office')).toBeInTheDocument();
      expect(screen.queryByDisplayValue('KM Office')).not.toBeInTheDocument();
    });
  });

  describe('project scoping: WASH guided flow must not leak into WATER', () => {
    it('slug="wash" shows the Page -> Section guided selector', () => {
      renderForm('wash');

      expect(screen.getByText('Section')).toBeInTheDocument();
      expect(
        screen.getByText(
          'Section Key and Section Type are derived automatically from your choice.',
        ),
      ).toBeInTheDocument();
    });

    it('slug="wash" derives sectionKey/sectionType from the selected Section', async () => {
      const user = userEvent.setup();
      renderForm('wash');

      await selectSection(user, 'Hero');

      expect(screen.getByText('Section Key: home-hero')).toBeInTheDocument();
      expect(screen.getByText('Section Type: Hero')).toBeInTheDocument();
    });

    it('slug="water" on Home shows its OWN guided Section selector (not WASH\'s)', async () => {
      const user = userEvent.setup();
      renderForm('water');

      expect(screen.getByText('Section')).toBeInTheDocument();
      expect(
        screen.getByText(
          'Section Key and Section Type are derived automatically from your choice.',
        ),
      ).toBeInTheDocument();

      const comboboxes = screen.getAllByRole('combobox');
      await user.click(comboboxes[1]);
      // WATER's own Home sections are offered...
      expect(await screen.findByRole('option', { name: 'Hero' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'How It Works' })).toBeInTheDocument();
      // ...but WASH-only Home labels ("Services") must never leak in.
      expect(screen.queryByRole('option', { name: 'Services' })).not.toBeInTheDocument();
    });

    it('slug="water" derives WATER\'s own sectionType (not WASH\'s) from the selected Home section, even though the sectionKey string is now shared', async () => {
      const user = userEvent.setup();
      renderForm('water');

      await selectSection(user, 'Hero');

      // WATER's Home "Hero" now deliberately shares its sectionKey string
      // ("home-hero") with WASH's, to match saatwater-fe's own hardcoded
      // lookup — but sectionType stays WATER's own uppercase "HERO",
      // distinct from WASH's lowercase "Hero".
      expect(screen.getByText('Section Key: home-hero')).toBeInTheDocument();
      expect(screen.getByText('Section Type: HERO')).toBeInTheDocument();
      expect(screen.queryByText('Section Type: Hero')).not.toBeInTheDocument();
    });

    it('slug="water" now also has a guided Section selector for About (curated, not free text)', async () => {
      const user = userEvent.setup();
      renderForm('water');

      const comboboxes = screen.getAllByRole('combobox');
      await user.click(comboboxes[0]);
      await user.click(await screen.findByRole('option', { name: 'About' }));

      expect(
        screen.getByText(
          'Section Key and Section Type are derived automatically from your choice.',
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText('Section Type')).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/section key/i)).not.toBeInTheDocument();

      const sectionComboboxes = screen.getAllByRole('combobox');
      await user.click(sectionComboboxes[1]);
      expect(await screen.findByRole('option', { name: 'Who We Are' })).toBeInTheDocument();
      // WASH-only About labels ("Eco / Sustainability") must never leak in.
      expect(
        screen.queryByRole('option', { name: 'Eco / Sustainability' }),
      ).not.toBeInTheDocument();
    });

    it('slug="water" blocks creating "Hero" (home-hero) as a duplicate when a row already exists under that exact key', async () => {
      const user = userEvent.setup();
      fetchCmsSectionsMock.mockResolvedValue({
        data: [
          {
            id: 'existing-hero',
            project: 'WATER',
            pageKey: 'Home',
            sectionKey: 'home-hero',
            sectionType: 'HERO',
            status: 'PUBLISHED',
            displayOrder: 0,
            primaryMediaId: null,
            publishAt: null,
            unpublishAt: null,
            createdAt: '2026-08-01T00:00:00.000Z',
            updatedAt: '2026-08-01T00:00:00.000Z',
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });
      renderForm('water');

      const comboboxes = screen.getAllByRole('combobox');
      await user.click(comboboxes[1]);
      expect(
        await screen.findByRole('option', { name: /Hero \(already exists\)/ }),
      ).toBeInTheDocument();
    });

    it('slug="water" blocks creating "Featured Products" (home-featured-products) as a duplicate when a row still sits under the pre-migration legacy key "FEATURED_PRODUCTS" (regression: Codex finding — duplicate prevention comparing exact keys only)', async () => {
      const user = userEvent.setup();
      fetchCmsSectionsMock.mockResolvedValue({
        data: [
          {
            id: 'legacy-featured-products',
            project: 'WATER',
            pageKey: 'Home',
            sectionKey: 'FEATURED_PRODUCTS',
            sectionType: 'CARDS',
            status: 'PUBLISHED',
            displayOrder: 0,
            primaryMediaId: null,
            publishAt: null,
            unpublishAt: null,
            createdAt: '2026-08-01T00:00:00.000Z',
            updatedAt: '2026-08-01T00:00:00.000Z',
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });
      renderForm('water');

      const comboboxes = screen.getAllByRole('combobox');
      await user.click(comboboxes[1]);
      expect(
        await screen.findByRole('option', { name: /Featured Products \(already exists\)/ }),
      ).toBeInTheDocument();
    });

    it('slug="water" can create a curated About section end-to-end', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({
        id: 'section-about-mission-vision',
      });
      renderForm('water');

      await selectPageAndSection(user, 'About', 'Mission & Vision');
      await user.type(screen.getByLabelText('Title'), 'Our Mission & Vision');
      await user.type(screen.getByLabelText('Mission Label'), 'MISSION');
      await user.type(screen.getByLabelText('Mission Title'), 'Eliminating Water Insecurity');
      await user.type(screen.getByLabelText('Mission Body'), 'Eliminate water insecurity.');
      await user.type(screen.getByLabelText('Vision Label'), 'VISION');
      await user.type(screen.getByLabelText('Vision Title'), 'Clean Water For Every Household');
      await user.type(screen.getByLabelText('Vision Body'), 'Clean water for every household.');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            project: 'WATER',
            pageKey: 'About',
            sectionKey: 'about-mission-vision',
            sectionType: 'CUSTOM',
          }),
        );
      });
    });

    it('slug="water" can create a curated Contact section reusing the shared Contact Info editor', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-contact-info' });
      renderForm('water');

      await selectPageAndSection(user, 'Contact', 'Information');
      await user.type(screen.getByLabelText('Title'), 'Get in Touch');
      // Reuses the exact same ContactInfoEditor as WASH's contact-info, plus
      // Water's extra Link/Action Label fields.
      await user.click(screen.getByRole('button', { name: '+ Add Contact Item' }));
      // Water now validates guided content just like WASH — fill the item
      // completely so this "can create" test isn't blocked by that.
      await user.type(screen.getByPlaceholderText(/call us/i), 'Call Us');
      await user.type(screen.getByLabelText('Value'), '+855 12 345 678');
      await user.type(screen.getByPlaceholderText(/mon-sat/i), 'Mon–Sat, 8am–6pm');
      await user.type(screen.getByLabelText('Link'), 'tel:+85512345678');
      await user.type(screen.getByLabelText('Action Label'), 'Call Now');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            project: 'WATER',
            pageKey: 'Contact',
            sectionKey: 'contact-info',
            sectionType: 'CONTACT',
          }),
        );
      });
    });

    it('slug="water" can create a curated Solutions section using the shared Standard Cards editor', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-solutions-vending' });
      renderForm('water');

      await selectPageAndSection(user, 'Water Solutions', 'Water Vending');
      await user.type(screen.getByLabelText('Title'), 'Water Vending Solutions');
      await user.click(screen.getByRole('button', { name: '+ Add Solution' }));
      await user.type(screen.getByPlaceholderText(/fast installation/i), 'Smart Vending Machine');
      await user.type(
        screen.getByPlaceholderText(/set up in under 30 minutes/i),
        'Coin and card payments, remote monitoring.',
      );

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            project: 'WATER',
            pageKey: 'Solutions',
            sectionKey: 'solutions-vending',
            sectionType: 'CARDS',
          }),
        );
      });
    });
  });

  describe('standard-card item completeness validation', () => {
    it('blocks saving home-benefits with a blank title', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'Benefits');
      await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));
      await user.type(
        screen.getByPlaceholderText(/set up in under 30 minutes/i),
        'Cuts water usage.',
      );

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Each item needs a title and description.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('blocks saving home-benefits with a blank description', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'Benefits');
      await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));
      await user.type(screen.getByPlaceholderText(/fast installation/i), 'Save Water');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Each item needs a title and description.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('blocks saving home-benefits when title/description are whitespace-only', async () => {
      const user = userEvent.setup();
      renderForm();

      await selectSection(user, 'Benefits');
      await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));
      await user.type(screen.getByPlaceholderText(/fast installation/i), '   ');
      await user.type(screen.getByPlaceholderText(/set up in under 30 minutes/i), '\t');

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Each item needs a title and description.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('allows saving home-benefits with a complete card', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-benefits' });
      renderForm();

      await selectSection(user, 'Benefits');
      await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));
      await user.type(screen.getByPlaceholderText(/fast installation/i), 'Save Water');
      await user.type(
        screen.getByPlaceholderText(/set up in under 30 minutes/i),
        'Cuts water usage by 30%.',
      );

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({ sectionKey: 'home-benefits' }),
        );
      });
      expect(
        screen.queryByText('Each item needs a title and description.'),
      ).not.toBeInTheDocument();
    });

    it('a completely untouched language is not required to have any cards', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-benefits-2' });
      renderForm();

      await selectSection(user, 'Benefits');
      await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));
      await user.type(screen.getByPlaceholderText(/fast installation/i), 'Save Water');
      await user.type(
        screen.getByPlaceholderText(/set up in under 30 minutes/i),
        'Cuts water usage by 30%.',
      );
      // KM tab is left completely untouched (no cards, no title, nothing).

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({ sectionKey: 'home-benefits' }),
        );
      });
      expect(
        screen.queryByText('Each item needs a title and description.'),
      ).not.toBeInTheDocument();
    });

    it('slug="water" now enforces the same item-completeness rule as WASH, on a curated cards sectionKey', async () => {
      const user = userEvent.setup();
      renderForm('water');

      // A curated WATER cards section (Solutions -> Business Solutions) —
      // WATER now has its own guided-content superRefine, matching WASH's.
      await selectPageAndSection(user, 'Water Solutions', 'Business Solutions');
      await user.click(screen.getByRole('button', { name: '+ Add Solution' }));
      // Blank title/description left as-is — must block the save.

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      expect(
        await screen.findByText('Each item needs a title and description.'),
      ).toBeInTheDocument();
      expect(createCmsSectionWithTranslationsMock).not.toHaveBeenCalled();
    });

    it('slug="water" allows saving a curated cards section once the item is complete', async () => {
      const user = userEvent.setup();
      createCmsSectionWithTranslationsMock.mockResolvedValue({ id: 'section-water-cards' });
      renderForm('water');

      await selectPageAndSection(user, 'Water Solutions', 'Business Solutions');
      await user.click(screen.getByRole('button', { name: '+ Add Solution' }));
      await user.type(screen.getByPlaceholderText(/fast installation/i), 'Office Water Stations');
      await user.type(
        screen.getByPlaceholderText(/set up in under 30 minutes/i),
        'Keep your team hydrated with bulk supply plans.',
      );

      const [saveButton] = screen.getAllByRole('button', { name: /save draft/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(createCmsSectionWithTranslationsMock).toHaveBeenCalledWith(
          expect.objectContaining({ sectionKey: 'solutions-business', project: 'WATER' }),
        );
      });
      expect(
        screen.queryByText('Each item needs a title and description.'),
      ).not.toBeInTheDocument();
    });
  });
});
