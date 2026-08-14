import { AuthGuard } from '@/components/auth/auth-guard';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard mode="admin">{children}</AuthGuard>;
}
