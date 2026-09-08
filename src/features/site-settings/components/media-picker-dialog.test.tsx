import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaAsset, MediaListApiResponse } from '@/features/media/types';

import { MediaPickerDialog } from './media-picker-dialog';

const { fetchMediaListMock, uploadMediaMock } = vi.hoisted(() => ({
  fetchMediaListMock: vi.fn(),
  uploadMediaMock: vi.fn(),
}));

vi.mock('@/features/media/api/media-api', () => ({
  fetchMediaList: fetchMediaListMock,
  uploadMedia: uploadMediaMock,
}));

function makeMedia(id: string): MediaAsset {
  return {
    id,
    project: 'GENERAL',
    originalFilename: `${id}.png`,
    storageKey: `general/${id}.png`,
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

const page1: MediaListApiResponse = {
  data: [makeMedia('media-1')],
  meta: { page: 1, limit: 8, total: 9, totalPages: 2 },
};

const page2: MediaListApiResponse = {
  data: [makeMedia('media-2')],
  meta: { page: 2, limit: 8, total: 9, totalPages: 2 },
};

function renderDialog(onSelect = vi.fn(), onClose = vi.fn()) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <MediaPickerDialog
        open
        title="Select Logo"
        defaultProject="WATER"
        onClose={onClose}
        onSelect={onSelect}
      />
    </QueryClientProvider>,
  );

  return { ...utils, onSelect, onClose };
}

beforeEach(() => {
  fetchMediaListMock.mockReset();
  uploadMediaMock.mockReset();
  fetchMediaListMock.mockImplementation((params: { page?: number }) =>
    Promise.resolve(params.page === 2 ? page2 : page1),
  );

  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => 'blob:preview-url'),
    revokeObjectURL: vi.fn(),
  });
});

describe('MediaPickerDialog', () => {
  it('paginates the browse tab and requests the next page', async () => {
    const user = userEvent.setup();
    renderDialog();

    await screen.findByTitle('media-1.png');
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    await waitFor(() => {
      expect(fetchMediaListMock).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
    });
  });

  it('rejects an image over the 5 MB size limit in the upload tab', async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole('tab', { name: 'Upload New' }));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const oversizedFile = new File(['data'], 'logo.png', { type: 'image/png' });
    Object.defineProperty(oversizedFile, 'size', { value: 6 * 1024 * 1024 });

    await user.upload(fileInput, oversizedFile);

    expect(await screen.findByText('File size must not exceed 5 MB.')).toBeInTheDocument();
  });

  it('uploads a valid image and selects it', async () => {
    const user = userEvent.setup();
    const uploaded = makeMedia('media-new');
    uploadMediaMock.mockResolvedValue(uploaded);

    const { onSelect, onClose } = renderDialog();

    await user.click(screen.getByRole('tab', { name: 'Upload New' }));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const goodFile = new File(['data'], 'logo.png', { type: 'image/png' });

    await user.upload(fileInput, goodFile);
    await screen.findByText('logo.png');

    await user.click(screen.getByRole('button', { name: /Upload & Use/i }));

    await waitFor(() => {
      expect(uploadMediaMock).toHaveBeenCalledWith({ file: goodFile, project: 'WATER' });
      expect(onSelect).toHaveBeenCalledWith(uploaded);
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('shows an error message when the upload request fails', async () => {
    const user = userEvent.setup();
    uploadMediaMock.mockRejectedValue(new Error('network down'));

    renderDialog();

    await user.click(screen.getByRole('tab', { name: 'Upload New' }));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const goodFile = new File(['data'], 'logo.png', { type: 'image/png' });

    await user.upload(fileInput, goodFile);
    await user.click(screen.getByRole('button', { name: /Upload & Use/i }));

    expect(
      await screen.findByText('Upload failed. Please check the file and try again.'),
    ).toBeInTheDocument();
  });

  it('defaults browsing to the settings project, not every project', async () => {
    renderDialog();

    await screen.findByTitle('media-1.png');

    expect(fetchMediaListMock).toHaveBeenCalledWith(expect.objectContaining({ project: 'WATER' }));
  });

  it('only offers this project and shared/general media, never the other brand', async () => {
    renderDialog();

    await screen.findByTitle('media-1.png');

    const select = screen.getByRole('combobox');
    const optionValues = Array.from(select.querySelectorAll('option')).map(
      (option) => (option as HTMLOptionElement).value,
    );

    expect(optionValues).toEqual(['WATER', 'GENERAL']);
    expect(optionValues).not.toContain('WASH');
  });

  it('lets the admin switch the browse filter to shared/general media', async () => {
    const user = userEvent.setup();
    renderDialog();

    await screen.findByTitle('media-1.png');

    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'GENERAL');

    await waitFor(() => {
      expect(fetchMediaListMock).toHaveBeenCalledWith(
        expect.objectContaining({ project: 'GENERAL' }),
      );
    });
  });

  it('never selects an asset belonging to a different project, even if the API returns one', async () => {
    const user = userEvent.setup();
    const wrongProjectMedia = { ...makeMedia('media-wash'), project: 'WASH' as const };
    fetchMediaListMock.mockResolvedValue({
      data: [wrongProjectMedia],
      meta: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });

    const { onSelect, onClose } = renderDialog();

    const item = await screen.findByTitle('media-wash.png');
    await user.click(item);

    expect(onSelect).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('blocks closing while an upload is in flight, then completes normally once it resolves', async () => {
    const user = userEvent.setup();
    let resolveUpload: (media: MediaAsset) => void = () => {};
    uploadMediaMock.mockImplementation(
      () =>
        new Promise<MediaAsset>((resolve) => {
          resolveUpload = resolve;
        }),
    );

    const { onSelect, onClose } = renderDialog();

    await user.click(screen.getByRole('tab', { name: 'Upload New' }));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const goodFile = new File(['data'], 'logo.png', { type: 'image/png' });
    await user.upload(fileInput, goodFile);

    await user.click(screen.getByRole('button', { name: /Upload & Use/i }));
    expect(await screen.findByText(/this dialog can't be closed yet/i)).toBeInTheDocument();

    // The close (X) button is hidden while uploading, and Escape/backdrop
    // close attempts must not tear the dialog down mid-request either.
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();

    resolveUpload(makeMedia('media-late'));
    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'media-late' }));
      expect(onClose).toHaveBeenCalled();
    });
  });
});
