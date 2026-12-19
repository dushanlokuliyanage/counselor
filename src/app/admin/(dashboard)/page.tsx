import Link from 'next/link';
import { asc, count, eq } from 'drizzle-orm';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  ExternalLink,
  Inbox,
  MapPin,
  Video,
} from 'lucide-react';
import { getDb } from '@/db';
import { appointments, inquiries, services } from '@/db/schema';
import { getPracticeConfig } from '@/lib/config';
import { formatDateDisplay, formatTime12Hour, getTodayDateString } from '@/lib/scheduling';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin Overview',
};

export default async function AdminOverviewPage() {
  const config = getPracticeConfig();
  const todayStr = getTodayDateString(config.practiceTimezone);

  let todaysSessions: Array<{
    id: number;
    clientName: string;
    serviceTitle: string;
    durationMinutes: number;
    startTime: string;
    sessionType: 'in_person' | 'telehealth';
    meetingLink: string | null;
    status: string;
  }> = [];
  let pendingCount = 0;
  let unreadInquiriesCount = 0;
  let dbWarning: string | null = null;

  if (process.env.DATABASE_URL) {
    try {
      const db = getDb();

      todaysSessions = await db
        .select({
          id: appointments.id,
          clientName: appointments.clientName,
          serviceTitle: services.title,
          durationMinutes: services.durationMinutes,
          startTime: appointments.startTime,
          sessionType: appointments.sessionType,
          meetingLink: appointments.meetingLink,
          status: appointments.status,
        })
        .from(appointments)
        .innerJoin(services, eq(appointments.serviceId, services.id))
        .where(eq(appointments.appointmentDate, todayStr))
        .orderBy(asc(appointments.startTime));

      const [{ value: pending }] = await db
        .select({ value: count() })
        .from(appointments)
        .where(eq(appointments.status, 'pending'));
      pendingCount = pending;

      const [{ value: unread }] = await db
        .select({ value: count() })
        .from(inquiries)
        .where(eq(inquiries.isRead, false));
      unreadInquiriesCount = unread;
    } catch (err) {
      dbWarning =
        err instanceof Error ? err.message : 'Unable to query database.';
    }
  } else {
    dbWarning = 'DATABASE_URL is not configured.';
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#355245]">
            Counselor Dashboard
          </p>
          <h1 className="font-heading mt-1 text-3xl font-semibold text-[#242B28]">
            Practice Overview
          </h1>
          <p className="mt-1 text-sm text-[#5A6560]">
            {formatDateDisplay(todayStr)} &bull; {config.counselorName}
          </p>
        </div>
        <Link
          href="/admin/appointments"
          className="inline-flex items-center gap-2 rounded-md border border-[#2D2338]/30 bg-transparent px-4 py-2.5 text-sm font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
        >
          Manage Appointments
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {dbWarning && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Database notice: {dbWarning}
        </div>
      )}

      {/* Summary Metric Cards */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E6E0D4] bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Today&apos;s Sessions
            </span>
            <CalendarCheck className="h-5 w-5 text-[#355245]" />
          </div>
          <p className="font-heading mt-3 text-3xl font-semibold text-[#242B28]">
            {todaysSessions.filter((s) => s.status !== 'cancelled').length}
          </p>
          <p className="mt-1 text-xs text-[#6E7772]">Scheduled for {todayStr}</p>
        </div>

        <Link
          href="/admin/appointments?status=pending"
          className="rounded-2xl border border-[#E6E0D4] bg-white p-6 shadow-2xs transition-colors hover:border-[#355245]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Pending Approvals
            </span>
            <Clock className="h-5 w-5 text-[#B87D5B]" />
          </div>
          <p className="font-heading mt-3 text-3xl font-semibold text-[#242B28]">
            {pendingCount}
          </p>
          <p className="mt-1 text-xs font-medium text-[#355245]">
            Review booking requests &rarr;
          </p>
        </Link>

        <Link
          href="/admin/inquiries"
          className="rounded-2xl border border-[#E6E0D4] bg-white p-6 shadow-2xs transition-colors hover:border-[#355245]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Unread Inquiries
            </span>
            <Inbox className="h-5 w-5 text-[#355245]" />
          </div>
          <p className="font-heading mt-3 text-3xl font-semibold text-[#242B28]">
            {unreadInquiriesCount}
          </p>
          <p className="mt-1 text-xs font-medium text-[#355245]">
            Open confidential inbox &rarr;
          </p>
        </Link>
      </div>

      {/* Today's Schedule */}
      <section className="rounded-3xl border border-[#E6E0D4] bg-white p-6 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#F0ECE3] pb-4">
          <h2 className="font-heading text-xl font-semibold text-[#242B28]">
            Today&apos;s Sessions
          </h2>
          <Link
            href="/admin/appointments"
            className="text-xs font-semibold text-[#355245] hover:underline"
          >
            View All Appointments
          </Link>
        </div>

        {todaysSessions.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#5A6560]">
            No sessions scheduled for today.
          </p>
        ) : (
          <div className="divide-y divide-[#F0ECE3]">
            {todaysSessions.map((session) => {
              const isTelehealth = session.sessionType === 'telehealth';
              const joinUrl =
                session.meetingLink?.trim() || config.defaultTelehealthUrl;

              return (
                <div
                  key={session.id}
                  className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-semibold text-[#242B28]">
                        {formatTime12Hour(session.startTime)}
                      </span>
                      <span className="text-sm font-medium text-[#242B28]">
                        &bull; {session.clientName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          isTelehealth
                            ? 'bg-[#F7EFE9] text-[#8C5638]'
                            : 'bg-[#EAF0EC] text-[#355245]'
                        }`}
                      >
                        {isTelehealth ? (
                          <>
                            <Video className="h-3 w-3" /> Telehealth
                          </>
                        ) : (
                          <>
                            <MapPin className="h-3 w-3" /> In-Person
                          </>
                        )}
                      </span>
                      <span className="rounded-full bg-[#F8F6F1] px-2.5 py-0.5 text-xs font-medium capitalize text-[#5A6560]">
                        {session.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A6560]">
                      {session.serviceTitle} ({session.durationMinutes} min)
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isTelehealth && session.status !== 'cancelled' && (
                      <a
                        href={joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#2D2338]/30 bg-transparent px-3.5 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
                      >
                        Join Video
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <Link
                      href="/admin/appointments"
                      className="rounded-md border border-[#2D2338]/30 bg-transparent px-3.5 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
