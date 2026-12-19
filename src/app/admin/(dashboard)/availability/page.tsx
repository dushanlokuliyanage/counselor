import { AvailabilityManager } from '@/components/admin/AvailabilityManager';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Manage Availability',
};

export default function AdminAvailabilityPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#355245]">
          Weekly Office Hours
        </p>
        <h1 className="font-heading mt-1 text-3xl font-semibold text-[#242B28]">
          Availability Schedule
        </h1>
        <p className="mt-1 text-sm text-[#5A6560]">
          Configure recurring weekly hours. Open time slots on the public booking page
          are calculated automatically from these windows.
        </p>
      </div>

      <AvailabilityManager />
    </div>
  );
}
