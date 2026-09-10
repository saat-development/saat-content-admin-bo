'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import {
  Camera,
  Check,
  Clock,
  ImageOff,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { logout as logoutRequest } from '@/features/auth/api/auth-api';
import { ChangePasswordForm } from '@/features/auth/components/change-password-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clearTokens, getRefreshToken } from '@/lib/auth/token-storage';
import { cn } from '@/lib/utils';

import { useAvatarUrl } from '../hooks/use-avatar-url';
import {
  useProfile,
  useRemoveAvatar,
  useUpdateProfile,
  useUploadAvatar,
} from '../hooks/use-profile';
import type { AdminAccountStatus, AdminProfile } from '../types';

type FormValues = {
  fullName: string;
  phone: string;
};

const formSchema = z.object({
  fullName: z.string().trim().min(1, 'Display name is required').max(255),
  phone: z.string().trim().max(100, 'Must be 100 characters or fewer'),
});

const MAX_AVATAR_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ROLE_LABELS: Record<AdminProfile['role'], string> = {
  ADMIN: 'Administrator',
};

const STATUS_LABELS: Record<AdminAccountStatus, string> = {
  ACTIVE: 'Active',
  INVITED: 'Invited',
  DISABLED: 'Disabled',
};

const STATUS_DOT_CLASSES: Record<AdminAccountStatus, string> = {
  ACTIVE: 'bg-[#23A36D]',
  INVITED: 'bg-[#B5890A]',
  DISABLED: 'bg-[#C9372C]',
};

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function shortAccountId(id: string): string {
  return `ADM-${id.slice(0, 8).toUpperCase()}`;
}

function formatLastLogin(isoDate: string | null): string {
  if (!isoDate) return 'Never';

  const date = new Date(isoDate);
  const isToday = date.toDateString() === new Date().toDateString();
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return isToday ? `Today, ${time}` : `${date.toLocaleDateString()}, ${time}`;
}

function ContentError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <TriangleAlert className="size-5" />
        </div>
        <h2 className="text-saat-ink text-lg font-semibold">Couldn&apos;t load your profile</h2>
        <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw className="size-4" />
          Retry
        </Button>
      </div>
    </div>
  );
}

export function ProfileContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: profile, isLoading, isError, refetch } = useProfile();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const removeAvatar = useRemoveAvatar();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const avatarUrl = useAvatarUrl(profile?.hasAvatar ?? false);
  const isAvatarBusy = uploadAvatar.isPending || removeAvatar.isPending;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    values: profile ? { fullName: profile.fullName, phone: profile.phone ?? '' } : undefined,
  });

  async function onSubmit(values: FormValues) {
    try {
      await updateProfile.mutateAsync({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
      });
      toast.success('Profile saved');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save profile.';
      toast.error(message);
    }
  }

  async function handleAvatarSelected(file: File | null) {
    if (avatarInputRef.current) {
      avatarInputRef.current.value = '';
    }

    if (!file || isAvatarBusy) return;

    if (!ALLOWED_AVATAR_MIME_TYPES.includes(file.type)) {
      toast.error('Unsupported file type. Use JPEG, PNG or WebP.');
      return;
    }

    if (file.size > MAX_AVATAR_FILE_SIZE_BYTES) {
      toast.error('Avatar file exceeds the 5MB limit.');
      return;
    }

    try {
      await uploadAvatar.mutateAsync(file);
      toast.success('Profile picture updated');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload avatar.';
      toast.error(message);
    }
  }

  async function handleRemoveAvatar() {
    if (isAvatarBusy) return;

    try {
      await removeAvatar.mutateAsync();
      toast.success('Profile picture removed');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove avatar.';
      toast.error(message);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        await logoutRequest(refreshToken);
      }
    } catch {
      // Best-effort: still clear the local session and send the admin to
      // login even if the server-side revoke call failed.
    } finally {
      clearTokens();
      // The query cache would otherwise survive this client-side
      // navigation and could show (or let a save overwrite) this
      // account's data to whichever admin signs in next.
      queryClient.clear();
      router.replace('/login');
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="mb-1 h-8 w-40 animate-pulse rounded-md bg-slate-200/80" />
        <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="h-[320px] animate-pulse rounded-[11px] bg-slate-200/60" />
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-[200px] animate-pulse rounded-[11px] bg-slate-200/60" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return <ContentError onRetry={() => void refetch()} />;
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)}>
        <header className="mb-5">
          <h1 className="text-saat-ink text-[27px] leading-tight font-semibold">Profile</h1>
          <p className="text-saat-muted mt-1.5 text-xs">
            Manage your admin account information, password and session actions.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
          <aside className="space-y-4">
            <article className="border-saat-border rounded-[11px] border bg-white">
              <div className="px-[18px] pt-6 pb-4.5 text-center">
                <input
                  ref={avatarInputRef}
                  type="file"
                  className="hidden"
                  accept={ALLOWED_AVATAR_MIME_TYPES.join(',')}
                  disabled={isAvatarBusy}
                  onChange={(event) => void handleAvatarSelected(event.target.files?.[0] ?? null)}
                />

                <div className="relative mx-auto size-[86px]">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- private, auth-guarded image loaded as a blob object URL, not a static/remote asset next/image can optimize.
                    <img
                      src={avatarUrl}
                      alt={profile.fullName}
                      className="size-[86px] rounded-full object-cover shadow-[0_0_0_5px_#F4F7FB]"
                    />
                  ) : (
                    <span className="text-saat-blue grid size-[86px] place-items-center rounded-full bg-[#EAF2FF] text-[27px] font-extrabold shadow-[0_0_0_5px_#F4F7FB]">
                      {initialsFor(profile.fullName)}
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label={
                      profile.hasAvatar ? 'Change profile picture' : 'Upload profile picture'
                    }
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={isAvatarBusy}
                    className="border-saat-border absolute right-0 bottom-0 grid size-7 place-items-center rounded-full border bg-white text-[#5F6D82] shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    {isAvatarBusy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Camera className="size-3.5" />
                    )}
                  </button>
                </div>

                {profile.hasAvatar ? (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={isAvatarBusy}
                    className="mx-auto mt-2 flex items-center gap-1 text-[9px] font-semibold text-[#C9372C] hover:underline disabled:opacity-50"
                  >
                    <Trash2 className="size-3" />
                    Remove photo
                  </button>
                ) : (
                  <p className="text-saat-muted mt-2 flex items-center justify-center gap-1 text-[9px]">
                    <ImageOff className="size-3" />
                    No profile picture yet
                  </p>
                )}

                <h2 className="text-saat-ink mt-3 text-lg font-semibold tracking-tight">
                  {profile.fullName}
                </h2>
                <div className="text-saat-muted mt-1.5 text-[10px]">{profile.email}</div>
                <span className="text-saat-blue mt-2.5 inline-flex items-center rounded-full bg-[#EAF2FF] px-2 py-1.5 text-[9px] font-extrabold">
                  {ROLE_LABELS[profile.role].toUpperCase()}
                </span>

                <div className="mt-4.5 border-t border-[#EDF0F4] pt-4">
                  <div className="flex items-center justify-between gap-3 py-2.5 text-[10px]">
                    <span className="text-saat-muted">Account Status</span>
                    <strong className="flex items-center gap-1.5 text-[#16865C]">
                      <span
                        className={cn(
                          'size-[7px] rounded-full',
                          STATUS_DOT_CLASSES[profile.status],
                        )}
                      />
                      {STATUS_LABELS[profile.status]}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5 text-[10px]">
                    <span className="text-saat-muted">Last Login</span>
                    <strong className="text-[#344054]">
                      {formatLastLogin(profile.lastLoginAt)}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5 text-[10px]">
                    <span className="text-saat-muted">Account ID</span>
                    <strong className="text-[#344054]">{shortAccountId(profile.id)}</strong>
                  </div>
                </div>
              </div>
            </article>

            <article className="border-saat-border rounded-[11px] border bg-white">
              <div className="border-b border-[#EDF0F4] px-[18px] py-4">
                <h3 className="text-saat-ink text-sm font-semibold">Quick Actions</h3>
              </div>
              <div className="grid gap-2 p-[18px]">
                <Button
                  type="button"
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/admin/activity-logs" />}
                  className="w-full"
                >
                  View Activity Logs
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-[#F0C8C3] bg-[#FFF6F4] text-[#C9372C] hover:bg-[#FFEBE7]"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                >
                  <LogOut className="size-4" />
                  {isLoggingOut ? 'Logging out…' : 'Logout'}
                </Button>
              </div>
            </article>
          </aside>

          <section className="space-y-4">
            <article className="border-saat-border rounded-[11px] border bg-white">
              <div className="border-b border-[#EDF0F4] px-[18px] py-4">
                <h3 className="text-saat-ink text-sm font-semibold">Account Information</h3>
                <p className="text-saat-muted mt-1 text-[10px]">
                  Basic account details for the current administrator.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-[15px] p-[18px] sm:grid-cols-2">
                <div>
                  <Label htmlFor="fullName" className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                    Display Name
                  </Label>
                  <Input
                    id="fullName"
                    {...register('fullName')}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                    className="h-10 border-[#CAD2DE] text-[11px]"
                  />
                  {errors.fullName ? (
                    <p id="fullName-error" className="mt-1 text-[10px] font-medium text-red-600">
                      {errors.fullName.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <Label htmlFor="phone" className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    {...register('phone')}
                    placeholder="Not set"
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'phone-error' : undefined}
                    className="h-10 border-[#CAD2DE] text-[11px]"
                  />
                  {errors.phone ? (
                    <p id="phone-error" className="mt-1 text-[10px] font-medium text-red-600">
                      {errors.phone.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <Label htmlFor="email" className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    value={profile.email}
                    readOnly
                    disabled
                    aria-describedby="email-help"
                    className="h-10 border-[#CAD2DE] bg-[#F7F8FA] text-[11px] text-[#667085]"
                  />
                  <span
                    id="email-help"
                    className="text-saat-muted mt-1 block text-[9px] leading-relaxed"
                  >
                    Email is used for authentication and is read-only.
                  </span>
                </div>
                <div>
                  <Label htmlFor="role" className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                    Role
                  </Label>
                  <Input
                    id="role"
                    value={ROLE_LABELS[profile.role]}
                    readOnly
                    disabled
                    className="h-10 border-[#CAD2DE] bg-[#F7F8FA] text-[11px] text-[#667085]"
                  />
                </div>
                <div>
                  <Label
                    htmlFor="accountStatus"
                    className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                  >
                    Account Status
                  </Label>
                  <Input
                    id="accountStatus"
                    value={STATUS_LABELS[profile.status]}
                    readOnly
                    disabled
                    className="h-10 border-[#CAD2DE] bg-[#F7F8FA] text-[11px] text-[#667085]"
                  />
                </div>
              </div>
            </article>

            <article className="border-saat-border rounded-[11px] border bg-white">
              <div className="border-b border-[#EDF0F4] px-[18px] py-4">
                <h3 className="text-saat-ink text-sm font-semibold">Security</h3>
                <p className="text-saat-muted mt-1 text-[10px]">
                  Keep your administrator account secure.
                </p>
              </div>
              <div className="p-[18px]">
                <div className="flex items-center justify-between gap-3.5 border-b border-[#EDF0F4] py-3.5">
                  <div className="flex items-center gap-3.5">
                    <span className="grid size-[38px] shrink-0 place-items-center rounded-[9px] bg-[#F0F4F8] text-[#5F6D82]">
                      <KeyRound className="size-4.5" />
                    </span>
                    <div>
                      <strong className="block text-[10px] text-[#344054]">Password</strong>
                      <span className="text-saat-muted mt-1 block text-[9px] leading-relaxed">
                        Change your current password using the secure password-change flow.
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setChangePasswordOpen(true)}
                  >
                    Change Password
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-3.5 py-3.5">
                  <div className="flex items-center gap-3.5">
                    <span className="grid size-[38px] shrink-0 place-items-center rounded-[9px] bg-[#F0F4F8] text-[#5F6D82]">
                      <Clock className="size-4.5" />
                    </span>
                    <div>
                      <strong className="block text-[10px] text-[#344054]">Session</strong>
                      <span className="text-saat-muted mt-1 block text-[9px] leading-relaxed">
                        Your current admin session remains active until logout or token expiry.
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-[#F0C8C3] bg-[#FFF6F4] text-[#C9372C] hover:bg-[#FFEBE7]"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                  >
                    {isLoggingOut ? 'Logging out…' : 'Logout'}
                  </Button>
                </div>

                <div className="mt-3.5 flex gap-2.5 rounded-lg border border-[#DCE7F7] bg-[#F4F8FE] p-3 text-[9px] leading-relaxed text-[#526176]">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#5F7A9C]" />
                  <div>
                    <strong className="mb-1 block text-[10px] text-[#344054]">
                      Password-change behaviour
                    </strong>
                    After a successful password change, the secure production flow signs the admin
                    out and requires a new login because existing refresh sessions are revoked.
                  </div>
                </div>
              </div>
            </article>

            <div className="border-saat-border flex flex-col items-start justify-between gap-3 rounded-[10px] border bg-white p-3.5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-[10px] text-[#667085]">
                <span className="size-[7px] rounded-full bg-[#23A36D]" />
                {isDirty ? 'You have unsaved changes' : 'Account information is up to date'}
              </div>
              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => reset({ fullName: profile.fullName, phone: profile.phone ?? '' })}
                  disabled={!isDirty || isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={!isDirty || isSubmitting}>
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  Save Profile
                </Button>
              </div>
            </div>
          </section>
        </div>
      </form>

      <Dialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Your new password must be different from your current password.
            </DialogDescription>
          </DialogHeader>
          <ChangePasswordForm />
        </DialogContent>
      </Dialog>
    </>
  );
}
