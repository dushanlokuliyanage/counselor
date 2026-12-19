import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth';
import { getPracticeConfig } from '@/lib/config';

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    redirect('/admin/login');
  }

  const config = getPracticeConfig();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F6F1] lg:flex-row">
      <AdminSidebar adminEmail={session.email} practiceName={config.practiceName} />
      <main className="flex-1 px-4 py-8 sm:px-8 lg:px-10">{children}</main>
    </div>
  );
}
