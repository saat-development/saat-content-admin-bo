import { AuthGuard } from '@/components/auth/auth-guard';
import { AdminShell } from '@/components/layout/admin-shell';
import { Toaster } from '@/components/ui/sonner';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard mode="admin">
      <AdminShell>{children}</AdminShell>
      <Toaster />
    </AuthGuard>
  );
}
