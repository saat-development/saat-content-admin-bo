import Image from 'next/image';

import { ChangePasswordForm } from '@/features/auth/components/change-password-form';

export default function ChangePasswordPage() {
  return (
    <section className="w-full max-w-[400px] rounded-lg border border-slate-200/80 bg-white px-8 py-10 shadow-sm">
      <div className="text-center">
        <Image
          src="/image/auth/saat-logo.png"
          alt="SAAT"
          width={58}
          height={58}
          priority
          className="mx-auto"
        />

        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
          Set new password
        </h1>

        <p className="mx-auto mt-2 max-w-[300px] text-sm leading-5 text-slate-500">
          Your new password must be different from your current password.
        </p>
      </div>

      <div className="mt-8">
        <ChangePasswordForm />
      </div>
    </section>
  );
}
