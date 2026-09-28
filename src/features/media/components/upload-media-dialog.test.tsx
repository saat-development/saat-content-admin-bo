import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UploadMediaDialog } from './upload-media-dialog';
import { uploadMedia } from '../api/media-api';

vi.mock('../api/media-api', () => ({
  uploadMedia: vi.fn(),
}));

const toastSuccessMock = vi.fn();
const toastErrorMock = vi.fn();

vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}));

function renderDialog(overrides: Partial<Parameters<typeof UploadMediaDialog>[0]> = {}) {
  const onClose = vi.fn();
  const onUploaded = vi.fn();

  const utils = render(
    <UploadMediaDialog
      open
      defaultProject="WATER"
      onClose={onClose}
      onUploaded={onUploaded}
      {...overrides}
    />,
  );

  return { ...utils, onClose, onUploaded };
}

async function selectFile(user: ReturnType<typeof userEvent.setup>) {
  const file = new File(['content'], 'photo.png', { type: 'image/png' });
  const input = screen.getByTestId('upload-input');
  await user.upload(input, file);
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('UploadMediaDialog success feedback', () => {
  it('shows a success toast, invalidates the list, and closes on a successful upload', async () => {
    vi.mocked(uploadMedia).mockResolvedValue({
      id: 'media-1',
    } as Awaited<ReturnType<typeof uploadMedia>>);

    const user = userEvent.setup();
    const { onClose, onUploaded } = renderDialog();

    await selectFile(user);
    await user.click(screen.getByRole('button', { name: /upload media/i }));

    await waitFor(() => expect(onUploaded).toHaveBeenCalledTimes(1));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(toastSuccessMock).toHaveBeenCalledWith('Media uploaded successfully.');
    expect(toastErrorMock).not.toHaveBeenCalled();
  });

  it('does not show a success toast when the upload fails', async () => {
    vi.mocked(uploadMedia).mockRejectedValue(new Error('network error'));

    const user = userEvent.setup();
    const { onClose, onUploaded } = renderDialog();

    await selectFile(user);
    await user.click(screen.getByRole('button', { name: /upload media/i }));

    await waitFor(() => expect(screen.getByText(/upload failed/i)).toBeInTheDocument());

    expect(toastSuccessMock).not.toHaveBeenCalled();
    expect(onUploaded).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
