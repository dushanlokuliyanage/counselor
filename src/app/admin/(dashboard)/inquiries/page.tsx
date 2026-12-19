import { InquiriesManager } from '@/components/admin/InquiriesManager';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Client Inquiries',
};

export default function AdminInquiriesPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#355245]">
          Confidential Inbox
        </p>
        <h1 className="font-heading mt-1 text-3xl font-semibold text-[#242B28]">
          Client Inquiries
        </h1>
        <p className="mt-1 text-sm text-[#5A6560]">
          Review confidential messages submitted from your practice contact form.
        </p>
      </div>

      <InquiriesManager />
    </div>
  );
}
