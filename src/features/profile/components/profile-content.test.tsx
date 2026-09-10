import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAvatarUrl } from '../hooks/use-avatar-url';
import { useProfile } from '../hooks/use-profile';
import type { AdminProfile } from '../types';
import { ProfileContent } from './profile-content';

function OtherAvatarConsumer() {
  const { data: profile } = useProfile();
  const avatarUrl = useAvatarUrl(profile?.hasAvatar ?? false);
  // eslint-disable-next-line @next/next/no-img-element -- test double for the real AdminShell avatar consumer.
  return <img src={avatarUrl ?? undefined} alt="sidebar avatar" data-testid="sidebar-avatar" />;
}

const {
  fetchProfileMock,
  updateProfileMock,
  uploadAvatarMock,
  removeAvatarMock,
  fetchAvatarBlobMock,
  logoutMock,
  changePasswordMock,
  getAccessTokenMock,
  getAccessTokenClaimsMock,
  getRefreshTokenMock,
  clearTokensMock,
  subscribeToAuthStorageMock,
  replaceMock,
} = vi.hoisted(() => ({
  fetchProfileMock: vi.fn(),
  updateProfileMock: vi.fn(),
  uploadAvatarMock: vi.fn(),
  removeAvatarMock: vi.fn(),
  fetchAvatarBlobMock: vi.fn(),
  logoutMock: vi.fn(),
  changePasswordMock: vi.fn(),
  getAccessTokenMock: vi.fn(),
  getAccessTokenClaimsMock: vi.fn(),
  getRefreshTokenMock: vi.fn(),
  clearTokensMock: vi.fn(),
  subscribeToAuthStorageMock: vi.fn(() => () => undefined),
  replaceMock: vi.fn(),
}));

vi.mock('../api/profile-api', () => ({
  fetchProfile: fetchProfileMock,
  updateProfile: updateProfileMock,
  uploadAvatar: uploadAvatarMock,
  removeAvatar: removeAvatarMock,
  fetchAvatarBlob: fetchAvatarBlobMock,
}));

vi.mock('@/features/auth/api/auth-api', () => ({
  logout: logoutMock,
  changePassword: changePasswordMock,
}));

vi.mock('@/lib/auth/token-storage', () => ({
  getAccessToken: getAccessTokenMock,
  getAccessTokenClaims: getAccessTokenClaimsMock,
  getRefreshToken: getRefreshTokenMock,
  clearTokens: clearTokensMock,
  subscribeToAuthStorage: subscribeToAuthStorageMock,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

const baseProfile: AdminProfile = {
  id: 'f8a719a4-1a26-49f0-9b85-3cc3ecd0b8c3',
  email: 'admin@saat.com',
  fullName: 'Admin Rasy',
  phone: null,
  role: 'ADMIN',
  status: 'ACTIVE',
  lastLoginAt: '2026-09-09T09:21:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  hasAvatar: false,
};

function renderContent({
  withOtherConsumer = false,
  queryClient: providedClient,
}: { withOtherConsumer?: boolean; queryClient?: QueryClient } = {}) {
  const queryClient =
    providedClient ??
    new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

  const utils = render(
    <QueryClientProvider client={queryClient}>
      {withOtherConsumer && <OtherAvatarConsumer />}
      <ProfileContent />
    </QueryClientProvider>,
  );

  return { ...utils, queryClient };
}

beforeEach(() => {
  fetchProfileMock.mockReset();
  updateProfileMock.mockReset();
  uploadAvatarMock.mockReset();
  removeAvatarMock.mockReset();
  fetchAvatarBlobMock.mockReset();
  logoutMock.mockReset();
  changePasswordMock.mockReset();
  getAccessTokenMock.mockReset();
  getAccessTokenClaimsMock.mockReset();
  getRefreshTokenMock.mockReset();
  clearTokensMock.mockReset();
  replaceMock.mockReset();

  fetchProfileMock.mockResolvedValue(baseProfile);
  getAccessTokenMock.mockReturnValue('fake-access-token');
  getAccessTokenClaimsMock.mockReturnValue({
    sub: 'user-1',
    email: 'admin@saat.com',
    role: 'ADMIN',
    mustChangePassword: false,
    exp: 9999999999,
  });
  getRefreshTokenMock.mockReturnValue('refresh-token-1');
  logoutMock.mockResolvedValue({ message: 'Logout successful' });

  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => 'blob:avatar-url'),
    revokeObjectURL: vi.fn(),
  });
});

describe('ProfileContent', () => {
  it('loads and displays the real profile, not mockup placeholder data', async () => {
    renderContent();

    expect(await screen.findByDisplayValue('Admin Rasy')).toBeInTheDocument();
    expect(screen.getByDisplayValue('admin@saat.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Administrator')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Active')).toBeInTheDocument();
    expect(screen.getByText('ADM-F8A719A4')).toBeInTheDocument();

    const saveButtons = screen.getAllByRole('button', { name: 'Save Profile' });
    saveButtons.forEach((button) => expect(button).toBeDisabled());
  });

  it('associates every profile field with its label for screen readers (regression)', async () => {
    renderContent();
    await screen.findByDisplayValue('Admin Rasy');

    // getByLabelText throws if the label isn't programmatically
    // associated with its input (no matching htmlFor/id) — this would
    // have failed before the fix, when Label and Input were unassociated
    // siblings.
    expect(screen.getByLabelText('Display Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone Number')).toBeInTheDocument();
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
    expect(screen.getByLabelText('Role')).toBeInTheDocument();
    expect(screen.getByLabelText('Account Status')).toBeInTheDocument();
  });

  it('shows "Never" for last login when the account has no recorded login', async () => {
    fetchProfileMock.mockResolvedValue({ ...baseProfile, lastLoginAt: null });

    renderContent();

    await screen.findByDisplayValue('Admin Rasy');
    expect(screen.getByText('Never')).toBeInTheDocument();
  });

  it('saves the edited display name and phone number together', async () => {
    const user = userEvent.setup();
    updateProfileMock.mockResolvedValue({ ...baseProfile, fullName: 'Rasy D.' });

    renderContent();

    const nameInput = await screen.findByDisplayValue('Admin Rasy');
    await user.clear(nameInput);
    await user.type(nameInput, 'Rasy D.');

    const [saveButton] = screen.getAllByRole('button', { name: 'Save Profile' });
    expect(saveButton).toBeEnabled();
    await user.click(saveButton);

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith({ fullName: 'Rasy D.', phone: '' });
    });
  });

  it('shows initials, not a broken image, when the admin has no avatar', async () => {
    renderContent();

    await screen.findByDisplayValue('Admin Rasy');

    expect(screen.getByText('AR')).toBeInTheDocument();
    expect(fetchAvatarBlobMock).not.toHaveBeenCalled();
    expect(screen.getByText('No profile picture yet')).toBeInTheDocument();
  });

  it('fetches and displays the avatar as an object URL when one is set', async () => {
    fetchProfileMock.mockResolvedValue({ ...baseProfile, hasAvatar: true });
    fetchAvatarBlobMock.mockResolvedValue(new Blob(['fake-image']));

    renderContent();

    await screen.findByDisplayValue('Admin Rasy');

    await waitFor(() => {
      expect(fetchAvatarBlobMock).toHaveBeenCalled();
    });
    const avatarImg = await screen.findByAltText('Admin Rasy');
    expect(avatarImg).toHaveAttribute('src', 'blob:avatar-url');
    expect(screen.getByRole('button', { name: 'Remove photo' })).toBeInTheDocument();
  });

  it('rejects an oversized avatar file client-side without calling the upload API', async () => {
    const user = userEvent.setup();
    renderContent();
    await screen.findByDisplayValue('Admin Rasy');

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const oversizedFile = new File(['x'.repeat(10)], 'huge.png', { type: 'image/png' });
    Object.defineProperty(oversizedFile, 'size', { value: 6 * 1024 * 1024 });

    await user.upload(input, oversizedFile);

    expect(uploadAvatarMock).not.toHaveBeenCalled();
  });

  it('uploads a valid avatar file and refreshes the displayed image', async () => {
    const user = userEvent.setup();
    uploadAvatarMock.mockResolvedValue({ ...baseProfile, hasAvatar: true });
    fetchAvatarBlobMock.mockResolvedValue(new Blob(['fake-image']));

    renderContent();
    await screen.findByDisplayValue('Admin Rasy');

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['image-bytes'], 'avatar.png', { type: 'image/png' });

    await user.upload(input, file);

    await waitFor(() => {
      expect(uploadAvatarMock).toHaveBeenCalledWith(file);
    });
  });

  it('propagates a replaced photo to other places showing the avatar (e.g. the admin shell), not just this page', async () => {
    const user = userEvent.setup();
    fetchProfileMock.mockResolvedValue({ ...baseProfile, hasAvatar: true });
    fetchAvatarBlobMock
      .mockResolvedValueOnce(new Blob(['old-photo']))
      .mockResolvedValueOnce(new Blob(['old-photo']))
      .mockResolvedValueOnce(new Blob(['new-photo']))
      .mockResolvedValueOnce(new Blob(['new-photo']));
    // hasAvatar stays true across the replace — only the underlying photo
    // changes, which is exactly the case a naive per-component "did
    // hasAvatar change" check would miss.
    uploadAvatarMock.mockResolvedValue({ ...baseProfile, hasAvatar: true });

    renderContent({ withOtherConsumer: true });

    await screen.findByAltText('Admin Rasy');
    await screen.findByTestId('sidebar-avatar');

    const callsBeforeReplace = fetchAvatarBlobMock.mock.calls.length;

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const newFile = new File(['new-image-bytes'], 'new-avatar.png', { type: 'image/png' });
    await user.upload(input, newFile);

    await waitFor(() => {
      expect(fetchAvatarBlobMock.mock.calls.length).toBeGreaterThanOrEqual(callsBeforeReplace + 2);
    });
  });

  it('removes the avatar when "Remove photo" is clicked', async () => {
    const user = userEvent.setup();
    fetchProfileMock.mockResolvedValue({ ...baseProfile, hasAvatar: true });
    fetchAvatarBlobMock.mockResolvedValue(new Blob(['fake-image']));
    removeAvatarMock.mockResolvedValue({ ...baseProfile, hasAvatar: false });

    renderContent();
    await screen.findByAltText('Admin Rasy');

    await user.click(screen.getByRole('button', { name: 'Remove photo' }));

    await waitFor(() => {
      expect(removeAvatarMock).toHaveBeenCalled();
    });
  });

  it('opens the change password form in a dialog on this page, without navigating away', async () => {
    const user = userEvent.setup();
    renderContent();
    await screen.findByDisplayValue('Admin Rasy');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Change Password' }));

    const dialog = await screen.findByRole('dialog', { name: 'Change Password' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Update Password' })).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('closes the change password dialog without submitting when dismissed', async () => {
    const user = userEvent.setup();
    renderContent();
    await screen.findByDisplayValue('Admin Rasy');

    await user.click(screen.getByRole('button', { name: 'Change Password' }));
    await screen.findByRole('dialog', { name: 'Change Password' });

    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(changePasswordMock).not.toHaveBeenCalled();
  });

  it('does not submit a profile save when the password dialog is submitted (regression)', async () => {
    const user = userEvent.setup();
    renderContent();
    await screen.findByDisplayValue('Admin Rasy');

    // Make the outer profile form dirty first — this is exactly the
    // reproduction: an unsaved profile edit sitting alongside an open,
    // failing password submission.
    const nameInput = screen.getByLabelText('Display Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Changed Name');

    await user.click(screen.getByRole('button', { name: 'Change Password' }));
    await screen.findByRole('dialog', { name: 'Change Password' });

    // Submitting with empty password fields fails the dialog's own
    // validation. Before the fix, the submit event still bubbled through
    // React's synthetic event system (portals don't stop this) into the
    // outer form's handleSubmit(onSubmit) and called updateProfile.
    await user.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(changePasswordMock).not.toHaveBeenCalled();
    });
    expect(updateProfileMock).not.toHaveBeenCalled();
  });

  it('never shows or lets a save overwrite a previous account’s cached profile after switching accounts (regression)', async () => {
    fetchProfileMock.mockResolvedValueOnce({
      ...baseProfile,
      id: 'user-1',
      fullName: 'Admin One',
      email: 'one@saat.com',
    });

    const { queryClient, unmount } = renderContent();
    await screen.findByDisplayValue('Admin One');
    expect(fetchProfileMock).toHaveBeenCalledTimes(1);

    unmount();

    // Switch accounts in the same tab, on the same QueryClient instance —
    // logout only clears tokens and does a client-side navigation, so the
    // cache would otherwise survive this transition.
    getAccessTokenClaimsMock.mockReturnValue({
      sub: 'user-2',
      email: 'two@saat.com',
      role: 'ADMIN',
      mustChangePassword: false,
      exp: 9999999999,
    });
    fetchProfileMock.mockResolvedValueOnce({
      ...baseProfile,
      id: 'user-2',
      fullName: 'Admin Two',
      email: 'two@saat.com',
    });

    renderContent({ queryClient });

    await screen.findByDisplayValue('Admin Two');
    expect(screen.queryByDisplayValue('Admin One')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('one@saat.com')).not.toBeInTheDocument();
    expect(fetchProfileMock).toHaveBeenCalledTimes(2);
  });

  it('clears the cached profile from the query client on logout', async () => {
    const user = userEvent.setup();
    const { queryClient } = renderContent();
    await screen.findByDisplayValue('Admin Rasy');

    expect(queryClient.getQueryData(['profile', 'user-1'])).toBeDefined();

    const [logoutButton] = screen.getAllByRole('button', { name: /logout/i });
    await user.click(logoutButton);

    await waitFor(() => {
      expect(queryClient.getQueryData(['profile', 'user-1'])).toBeUndefined();
    });
  });

  it('logs out, revoking the refresh token and clearing the local session', async () => {
    const user = userEvent.setup();
    renderContent();

    await screen.findByDisplayValue('Admin Rasy');

    const [logoutButton] = screen.getAllByRole('button', { name: /logout/i });
    await user.click(logoutButton);

    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalledWith('refresh-token-1');
    });
    expect(clearTokensMock).toHaveBeenCalled();
    expect(replaceMock).toHaveBeenCalledWith('/login');
  });

  it('still clears the local session and redirects even when the server-side logout call fails', async () => {
    const user = userEvent.setup();
    logoutMock.mockRejectedValue(new Error('network down'));

    renderContent();
    await screen.findByDisplayValue('Admin Rasy');

    const [logoutButton] = screen.getAllByRole('button', { name: /logout/i });
    await user.click(logoutButton);

    await waitFor(() => {
      expect(clearTokensMock).toHaveBeenCalled();
    });
    expect(replaceMock).toHaveBeenCalledWith('/login');
  });
});
