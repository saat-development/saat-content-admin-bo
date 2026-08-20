'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { CheckCircle2, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clearTokens } from '@/lib/auth/token-storage';
import { changePassword } from '../api/auth-api';
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '../schemas/change-password-schema';

export function ChangePasswordForm() {
  const router = useRouter();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,

    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),

    defaultValues: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values: ChangePasswordFormValues) {
    setServerError(null);

    try {
      await changePassword({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });

      // Backend revokes refresh
      // sessions after password change.
      clearTokens();

      router.replace('/login?reason=password-changed');
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        if (message === 'Old password incorrect') {
          setError('oldPassword', {
            message: 'Current password is incorrect',
          });
          return;
        }

        if (message === 'New password must be different from current password') {
          setError('newPassword', {
            message: 'New password must be different from your current password',
          });
          return;
        }

        // Axios interceptor already
        // handles invalid session.
        if (error.response?.status === 401) {
          return;
        }
      }

      setServerError('Unable to update your password. Please try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {serverError ? (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {serverError}
        </div>
      ) : null}

      <PasswordField
        id="oldPassword"
        label="Current Password"
        placeholder="Enter current password"
        autoComplete="current-password"
        visible={showCurrentPassword}
        onToggle={() => setShowCurrentPassword((current) => !current)}
        disabled={isSubmitting}
        error={errors.oldPassword?.message}
        registration={register('oldPassword')}
      />

      <PasswordField
        id="newPassword"
        label="New Password"
        placeholder="Enter new password"
        autoComplete="new-password"
        visible={showNewPassword}
        onToggle={() => setShowNewPassword((current) => !current)}
        disabled={isSubmitting}
        error={errors.newPassword?.message}
        registration={register('newPassword')}
      />

      <PasswordField
        id="confirmPassword"
        label="Confirm New Password"
        placeholder="Confirm new password"
        autoComplete="new-password"
        visible={showConfirmPassword}
        onToggle={() => setShowConfirmPassword((current) => !current)}
        disabled={isSubmitting}
        error={errors.confirmPassword?.message}
        registration={register('confirmPassword')}
      />

      <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-semibold text-slate-700">Password requirements:</p>

        <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
          <CheckCircle2 className="size-4 text-slate-400" />
          At least 8 characters
        </div>

        <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
          <CheckCircle2 className="size-4 text-slate-400" />
          Different from current password
        </div>
      </div>

      <div className="pt-1">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-11 w-full bg-[#0052CC] font-medium text-white hover:bg-[#003D99]"
        >
          {isSubmitting ? 'Updating Password...' : 'Update Password'}
        </Button>
      </div>
    </form>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  autoComplete: 'current-password' | 'new-password';
  visible: boolean;
  onToggle: () => void;
  disabled: boolean;
  error?: string;
  registration: UseFormRegisterReturn;
};

function PasswordField({
  id,
  label,
  placeholder,
  autoComplete,
  visible,
  onToggle,
  disabled,
  error,
  registration,
}: PasswordFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </Label>

      <div className="relative">
        <LockKeyhole className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />

        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="h-11 border-slate-300 bg-slate-50/70 pr-10 pl-10"
          {...registration}
        />

        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500 hover:text-slate-700"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
