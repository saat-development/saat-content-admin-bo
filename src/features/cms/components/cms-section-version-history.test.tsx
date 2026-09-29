import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CmsSectionVersionDetail, CmsSectionVersionsApiResponse } from '../types';
import { CmsSectionVersionHistory } from './cms-section-version-history';

const {
  fetchCmsSectionVersionsMock,
  fetchCmsSectionVersionMock,
  rollbackCmsSectionVersionMock,
  deleteCmsSectionVersionMock,
  toastSuccessMock,
  toastInfoMock,
  toastWarningMock,
  toastErrorMock,
} = vi.hoisted(() => ({
  fetchCmsSectionVersionsMock: vi.fn(),
  fetchCmsSectionVersionMock: vi.fn(),
  rollbackCmsSectionVersionMock: vi.fn(),
  deleteCmsSectionVersionMock: vi.fn(),
  toastSuccessMock: vi.fn(),
  toastInfoMock: vi.fn(),
  toastWarningMock: vi.fn(),
  toastErrorMock: vi.fn(),
}));

vi.mock('../api/cms-versions-api', () => ({
  fetchCmsSectionVersions: fetchCmsSectionVersionsMock,
  fetchCmsSectionVersion: fetchCmsSectionVersionMock,
  rollbackCmsSectionVersion: rollbackCmsSectionVersionMock,
  deleteCmsSectionVersion: deleteCmsSectionVersionMock,
}));

vi.mock('sonner', () => ({
  toast: {
    success: toastSuccessMock,
    info: toastInfoMock,
    warning: toastWarningMock,
    error: toastErrorMock,
  },
}));

const listResponse: CmsSectionVersionsApiResponse = {
  data: [
    {
      id: 'version-2',
      versionNumber: 2,
      creator: { id: 'user-1', fullName: 'Jane Admin', email: 'jane@example.com' },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'version-1',
      versionNumber: 1,
      creator: null,
      createdAt: new Date(Date.now() - 86_400_000).toISOString(),
    },
  ],
  meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
};

const heroVersionDetail: CmsSectionVersionDetail = {
  id: 'version-2',
  versionNumber: 2,
  creator: { id: 'user-1', fullName: 'Jane Admin', email: 'jane@example.com' },
  createdAt: new Date().toISOString(),
  snapshot: {
    section: {
      sectionType: 'Hero',
      displayOrder: 0,
      status: 'PUBLISHED',
      primaryMediaId: null,
      primaryMedia: null,
    },
    translations: [
      {
        language: 'EN',
        title: 'Smart Laundry, Simplified',
        subtitle: null,
        description: null,
        contentJson: { trustItems: ['Fast setup'] },
        buttonText: null,
        buttonUrl: null,
      },
    ],
  },
};

const heroVersionDetailWithMedia: CmsSectionVersionDetail = {
  ...heroVersionDetail,
  id: 'version-3',
  versionNumber: 3,
  snapshot: {
    ...heroVersionDetail.snapshot,
    section: {
      ...heroVersionDetail.snapshot.section,
      primaryMediaId: 'media-1',
      primaryMedia: {
        id: 'media-1',
        publicUrl: '/public/media/media-1/file',
        originalFilename: 'hero.png',
      },
    },
  },
};

const cardsVersionDetail: CmsSectionVersionDetail = {
  id: 'version-1',
  versionNumber: 1,
  creator: null,
  createdAt: new Date(Date.now() - 86_400_000).toISOString(),
  snapshot: {
    section: {
      sectionType: 'CARDS',
      displayOrder: 0,
      status: 'DRAFT',
      primaryMediaId: null,
      primaryMedia: null,
    },
    translations: [
      {
        language: 'EN',
        title: 'Our Benefits',
        subtitle: null,
        description: null,
        contentJson: { items: [{ title: 'Card One', description: 'Desc one' }] },
        buttonText: null,
        buttonUrl: null,
      },
    ],
  },
};

function renderHistory(overrides?: { onRolledBack?: () => void }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CmsSectionVersionHistory
        slug="wash"
        sectionId="section-1"
        sectionKey="home-hero"
        open
        onOpenChange={() => {}}
        onRolledBack={overrides?.onRolledBack ?? (() => {})}
      />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  fetchCmsSectionVersionsMock.mockResolvedValue(listResponse);
  fetchCmsSectionVersionMock.mockImplementation((_sectionId: string, versionId: string) =>
    Promise.resolve(versionId === 'version-2' ? heroVersionDetail : cardsVersionDetail),
  );
});

describe('CmsSectionVersionHistory — list', () => {
  it('renders the version list with versionNumber, date, and creator', async () => {
    renderHistory();

    expect(await screen.findByText('Version 2')).toBeInTheDocument();
    expect(screen.getByText('Version 1')).toBeInTheDocument();
    expect(screen.getByText(/Jane Admin/)).toBeInTheDocument();
    expect(screen.getByText(/System/)).toBeInTheDocument();
  });

  it('shows an empty state when the section has no version history', async () => {
    fetchCmsSectionVersionsMock.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });

    renderHistory();

    expect(await screen.findByText(/No version history yet/)).toBeInTheDocument();
  });

  it('paginates: Next/Previous call the API with the right page, and are disabled at the boundaries', async () => {
    const user = userEvent.setup();
    fetchCmsSectionVersionsMock.mockImplementation(
      (_sectionId: string, params: { page?: number }) =>
        Promise.resolve({
          ...listResponse,
          meta: { page: params.page ?? 1, limit: 20, total: 40, totalPages: 2 },
        }),
    );

    renderHistory();
    await screen.findByText('Version 2');

    const prevButton = screen.getByRole('button', { name: 'Previous page' });
    const nextButton = screen.getByRole('button', { name: 'Next page' });
    expect(prevButton).toBeDisabled();
    expect(nextButton).not.toBeDisabled();

    await user.click(nextButton);

    await waitFor(() => {
      expect(fetchCmsSectionVersionsMock).toHaveBeenCalledWith('section-1', { page: 2 });
    });
  });
});

describe('CmsSectionVersionHistory — read-only version detail', () => {
  it('renders a Hero-type version through SectionTypePreview (trustItems only render for a real Hero section)', async () => {
    const user = userEvent.setup();
    renderHistory();

    await user.click(await screen.findByText('Version 2'));

    expect(await screen.findByText('Smart Laundry, Simplified')).toBeInTheDocument();
    expect(screen.getByText('Fast setup')).toBeInTheDocument();
  });

  it('renders a non-Hero (CARDS) version through SectionTypePreview', async () => {
    const user = userEvent.setup();
    renderHistory();

    await user.click(await screen.findByText('Version 1'));

    expect(await screen.findByText('Card One')).toBeInTheDocument();
    expect(screen.getByText('Desc one')).toBeInTheDocument();
  });

  it('renders the hero thumbnail from snapshot.section.primaryMedia when the version has one', async () => {
    fetchCmsSectionVersionsMock.mockResolvedValue({
      data: [
        { id: 'version-3', versionNumber: 3, creator: null, createdAt: new Date().toISOString() },
        ...listResponse.data,
      ],
      meta: { page: 1, limit: 20, total: 3, totalPages: 1 },
    });
    fetchCmsSectionVersionMock.mockImplementation((_sectionId: string, versionId: string) =>
      Promise.resolve(versionId === 'version-3' ? heroVersionDetailWithMedia : heroVersionDetail),
    );

    const user = userEvent.setup();
    renderHistory();

    await user.click(await screen.findByText('Version 3'));

    const img = (await screen.findByAltText('Smart Laundry, Simplified')) as HTMLImageElement;
    expect(img.src).toBe('http://localhost:3001/public/media/media-1/file');
  });
});

describe('CmsSectionVersionHistory — restore confirmation', () => {
  async function openVersionTwoDetail(user: ReturnType<typeof userEvent.setup>) {
    renderHistory();
    await user.click(await screen.findByText('Version 2'));
    await screen.findByText('Smart Laundry, Simplified');
    await user.click(screen.getByRole('button', { name: /restore this version/i }));
  }

  it('reason is optional: the confirm dialog opens without requiring one', async () => {
    const user = userEvent.setup();
    await openVersionTwoDetail(user);

    expect(screen.getByText('Restore version 2?')).toBeInTheDocument();
    expect(screen.getByLabelText('Reason (optional)')).toHaveValue('');
  });

  it('Cancel does not call the rollback API', async () => {
    const user = userEvent.setup();
    await openVersionTwoDetail(user);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(rollbackCmsSectionVersionMock).not.toHaveBeenCalled();
  });

  it('Confirm calls rollback without a reason when the textarea is left blank', async () => {
    rollbackCmsSectionVersionMock.mockResolvedValue({
      rolledBack: true,
      preRollbackVersionNumber: 3,
      preRollbackVersionReused: false,
      warnings: [],
    });
    const user = userEvent.setup();
    await openVersionTwoDetail(user);

    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(rollbackCmsSectionVersionMock).toHaveBeenCalledWith('section-1', 'version-2', {});
    });
  });

  it('Confirm calls rollback with the trimmed reason when one is provided', async () => {
    rollbackCmsSectionVersionMock.mockResolvedValue({
      rolledBack: true,
      preRollbackVersionNumber: 3,
      preRollbackVersionReused: false,
      warnings: [],
    });
    const user = userEvent.setup();
    await openVersionTwoDetail(user);

    await user.type(screen.getByLabelText('Reason (optional)'), '  Reverting a typo  ');
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(rollbackCmsSectionVersionMock).toHaveBeenCalledWith('section-1', 'version-2', {
        reason: 'Reverting a typo',
      });
    });
  });

  it('on success: toasts success, invokes onRolledBack, and closes the dialog', async () => {
    rollbackCmsSectionVersionMock.mockResolvedValue({
      rolledBack: true,
      preRollbackVersionNumber: 3,
      preRollbackVersionReused: false,
      warnings: [],
    });
    const onRolledBack = vi.fn();
    const user = userEvent.setup();
    renderHistory({ onRolledBack });
    await user.click(await screen.findByText('Version 2'));
    await screen.findByText('Smart Laundry, Simplified');
    await user.click(screen.getByRole('button', { name: /restore this version/i }));

    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(toastSuccessMock).toHaveBeenCalled();
    });
    expect(onRolledBack).toHaveBeenCalled();
    expect(screen.queryByText('Restore version 2?')).not.toBeInTheDocument();
  });

  it('on no-change: shows a distinct toast, skips refetching, and does not report a rollback', async () => {
    rollbackCmsSectionVersionMock.mockResolvedValue({
      rolledBack: false,
      reason: 'no-change',
      warnings: [],
    });
    const onRolledBack = vi.fn();
    const user = userEvent.setup();
    renderHistory({ onRolledBack });
    await user.click(await screen.findByText('Version 2'));
    await screen.findByText('Smart Laundry, Simplified');
    await user.click(screen.getByRole('button', { name: /restore this version/i }));

    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(toastInfoMock).toHaveBeenCalledWith(
        'This is already the current version - nothing to restore.',
      );
    });
    expect(toastSuccessMock).not.toHaveBeenCalled();
    expect(onRolledBack).not.toHaveBeenCalled();
    expect(screen.queryByText('Restore version 2?')).not.toBeInTheDocument();
  });

  it('surfaces warnings distinctly (toast.warning) instead of silently dropping them', async () => {
    rollbackCmsSectionVersionMock.mockResolvedValue({
      rolledBack: true,
      preRollbackVersionNumber: 3,
      preRollbackVersionReused: false,
      warnings: ['primaryMediaId no longer resolves to an active media asset'],
    });
    const user = userEvent.setup();
    await openVersionTwoDetail(user);

    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(toastWarningMock).toHaveBeenCalledWith(
        'primaryMediaId no longer resolves to an active media asset',
      );
    });
  });

  it('on failure: toasts the API error message and keeps the dialog open', async () => {
    rollbackCmsSectionVersionMock.mockRejectedValue(new Error('Version not found'));
    const user = userEvent.setup();
    await openVersionTwoDetail(user);

    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith('Version not found');
    });
    expect(screen.getByText('Restore version 2?')).toBeInTheDocument();
  });
});

describe('CmsSectionVersionHistory — delete', () => {
  it('renders a delete button on every row in the list', async () => {
    renderHistory();

    await screen.findByText('Version 2');

    expect(screen.getByRole('button', { name: 'Delete version 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete version 1' })).toBeInTheDocument();
  });

  it('clicking delete opens a confirmation dialog without opening the detail view', async () => {
    const user = userEvent.setup();
    renderHistory();
    await screen.findByText('Version 2');

    await user.click(screen.getByRole('button', { name: 'Delete version 2' }));

    expect(screen.getByText('Delete version 2?')).toBeInTheDocument();
    expect(fetchCmsSectionVersionMock).not.toHaveBeenCalled();
  });

  it('Cancel does not call the delete API', async () => {
    const user = userEvent.setup();
    renderHistory();
    await screen.findByText('Version 2');
    await user.click(screen.getByRole('button', { name: 'Delete version 2' }));

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(deleteCmsSectionVersionMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Delete version 2?')).not.toBeInTheDocument();
  });

  it('Confirm calls delete with the section and version ids, toasts success, and refetches the list', async () => {
    deleteCmsSectionVersionMock.mockResolvedValue(undefined);
    fetchCmsSectionVersionsMock.mockResolvedValueOnce(listResponse).mockResolvedValueOnce({
      data: [listResponse.data[1]],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    const user = userEvent.setup();
    renderHistory();
    await screen.findByText('Version 2');
    await user.click(screen.getByRole('button', { name: 'Delete version 2' }));

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(deleteCmsSectionVersionMock).toHaveBeenCalledWith('section-1', 'version-2');
    });
    expect(toastSuccessMock).toHaveBeenCalledWith('Version 2 deleted.');
    await waitFor(() => {
      expect(fetchCmsSectionVersionsMock).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByText('Delete version 2?')).not.toBeInTheDocument();
  });

  it('returns to the previous page when deleting the only item on the final page', async () => {
    let deleted = false;
    deleteCmsSectionVersionMock.mockImplementation(async () => {
      deleted = true;
    });
    fetchCmsSectionVersionsMock.mockImplementation(
      (_sectionId: string, params: { page?: number }) =>
        Promise.resolve(
          params.page === 2
            ? deleted
              ? {
                  data: [],
                  meta: { page: 2, limit: 20, total: 20, totalPages: 1 },
                }
              : {
                  data: [listResponse.data[1]],
                  meta: { page: 2, limit: 20, total: 21, totalPages: 2 },
                }
            : {
                data: [listResponse.data[0]],
                meta: {
                  page: 1,
                  limit: 20,
                  total: deleted ? 20 : 21,
                  totalPages: deleted ? 1 : 2,
                },
              },
        ),
    );

    const user = userEvent.setup();
    renderHistory();
    await screen.findByText('Version 2');
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => {
      expect(fetchCmsSectionVersionsMock).toHaveBeenCalledWith('section-1', { page: 2 });
    });
    expect(await screen.findByText('Version 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete version 1' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(fetchCmsSectionVersionsMock).toHaveBeenCalledWith('section-1', { page: 1 });
    });
    expect(await screen.findByText('Version 2')).toBeInTheDocument();
    expect(screen.queryByText('No version history yet.')).not.toBeInTheDocument();
  });

  it('on failure: toasts the API error message and leaves the row in place', async () => {
    deleteCmsSectionVersionMock.mockRejectedValue(new Error('Version not found'));
    const user = userEvent.setup();
    renderHistory();
    await screen.findByText('Version 2');
    await user.click(screen.getByRole('button', { name: 'Delete version 2' }));

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith('Version not found');
    });
    expect(screen.getByText('Version 2')).toBeInTheDocument();
  });
});
