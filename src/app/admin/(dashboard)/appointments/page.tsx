import { AppointmentsManager } from '@/components/admin/AppointmentsManager';
import { getPracticeConfig } from '@/lib/config';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Manage Appointments',
};

export default async function AdminAppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const config = getPracticeConfig();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#355245]">
          Scheduling &amp; Invitations
        </p>
        <h1 className="font-heading mt-1 text-3xl font-semibold text-[#242B28]">
          Appointments
        </h1>
        <p className="mt-1 text-sm text-[#5A6560]">
          Review client bookings, customize telehealth links, dispatch .ics calendar
          invites, and maintain private session notes.
        </p>
      </div>

      <AppointmentsManager
        initialStatusFilter={params.status ?? ''}
        defaultTelehealthUrl={config.defaultTelehealthUrl}
      />
    </div>
  );
}
