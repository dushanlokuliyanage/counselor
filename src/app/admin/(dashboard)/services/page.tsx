import { ServicesManager } from '@/components/admin/ServicesManager';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Manage Services',
};

export default function AdminServicesPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#355245]">
          Practice Catalog
        </p>
        <h1 className="font-heading mt-1 text-3xl font-semibold text-[#242B28]">
          Services &amp; Session Formats
        </h1>
        <p className="mt-1 text-sm text-[#5A6560]">
          Create counseling services, adjust session durations and pricing, and control
          whether each service supports in-person or telehealth appointments.
        </p>
      </div>

      <ServicesManager />
    </div>
  );
}
