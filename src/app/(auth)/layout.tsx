import { AuthGuard } from '@/components/auth/auth-guard';

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGuard mode="auth">
      <div
        className="relative min-h-screen w-full overflow-hidden bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/image/auth/login-background.jpg')",
        }}
      >
        <div className="absolute inset-0 bg-white/20" />

        <main className="relative z-10 flex min-h-screen w-full items-center justify-center px-4">
          {children}
        </main>

        <footer className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 text-xs whitespace-nowrap text-slate-500">
          © 2026 SAAT International Ltd. All rights reserved.
        </footer>
      </div>
    </AuthGuard>
  );
}
