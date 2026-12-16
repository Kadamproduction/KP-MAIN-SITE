// src/app/admin/page.tsx
// Route entry only — the dashboard implementation lives in features/admin.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminDashboard } from '@/features/admin/AdminDashboard';
import { ADMIN_COOKIE } from '@/lib/adminToken';
import { requireAdminToken } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const session = await requireAdminToken(token);
  if (!session) redirect('/admin/login');
  return <AdminDashboard />;
}
