import Image from 'next/image';

import { LoginForm } from '@/features/auth/components/login-form';

export default function LoginPage() {
  return (
    <section className="w-full max-w-[446px] rounded-lg border border-slate-200 bg-white px-10 py-11 shadow-sm">
      <div className="text-center">
        <Image
          src="/image/auth/saat-logo.png"
          alt="SAAT"
          width={58}
          height={58}
          priority
          className="mx-auto"
        />

        <h1 className="mt-7 text-[26px] font-semibold tracking-tight text-slate-900">
          Welcome back
        </h1>

        <p className="mt-2 text-sm text-slate-600">Sign in to manage SAAT Water and SAAT Wash.</p>
      </div>

      <div className="mt-9">
        <LoginForm />
      </div>
    </section>
  );
}
