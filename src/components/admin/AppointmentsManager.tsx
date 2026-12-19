'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Filter,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  Video,
  XCircle,
} from 'lucide-react';
import { createBrowserRpcClient } from '@/lib/rpc';
import { formatDateDisplay, formatTime12Hour } from '@/lib/scheduling';

export interface AdminAppointmentRow {
  id: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceId: number;
  serviceTitle: string;
  serviceDurationMinutes: number;
  servicePrice: number;
  sessionType: 'in_person' | 'telehealth';
  meetingLink: string | null;
  appointmentDate: string;
  startTime: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  reminderSent: boolean;
  privateNotes: string;
  createdAt: string;
}

const STATUS_BADGE: Record<AdminAppointmentRow['status'], string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  confirmed: 'bg-[#EAF0EC] text-[#355245] border-[#C8D6CE]',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function AppointmentsManager({
  initialStatusFilter = '',
  defaultTelehealthUrl,
}: {
  initialStatusFilter?: string;
  defaultTelehealthUrl: string;
}) {
  const rpc = useMemo(() => createBrowserRpcClient(), []);
  const [appointmentsList, setAppointmentsList] = useState<AdminAppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [formatFilter, setFormatFilter] = useState<string>('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Per-row local draft edits for meetingLink and privateNotes
  const [linkDrafts, setLinkDrafts] = useState<Record<number, string>>({});
  const [notesDrafts, setNotesDrafts] = useState<Record<number, string>>({});

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const query: {
        status?: 'pending' | 'confirmed' | 'cancelled' | 'completed';
        sessionType?: 'in_person' | 'telehealth';
      } = {};

      if (
        statusFilter === 'pending' ||
        statusFilter === 'confirmed' ||
        statusFilter === 'cancelled' ||
        statusFilter === 'completed'
      ) {
        query.status = statusFilter;
      }
      if (formatFilter === 'in_person' || formatFilter === 'telehealth') {
        query.sessionType = formatFilter;
      }

      const res = await rpc.api.admin.appointments.$get({ query });
      if (!res.ok) {
        setFeedback({ type: 'err', text: 'Failed to load appointments.' });
        return;
      }
      const data = await res.json();
      setAppointmentsList(data.appointments);

      const nextLinks: Record<number, string> = {};
      const nextNotes: Record<number, string> = {};
      for (const row of data.appointments) {
        nextLinks[row.id] = row.meetingLink ?? defaultTelehealthUrl;
        nextNotes[row.id] = row.privateNotes ?? '';
      }
      setLinkDrafts(nextLinks);
      setNotesDrafts(nextNotes);
    } catch {
      setFeedback({ type: 'err', text: 'Network error while loading appointments.' });
    } finally {
      setLoading(false);
    }
  }, [rpc, statusFilter, formatFilter, defaultTelehealthUrl]);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  async function updateAppointment(
    row: AdminAppointmentRow,
    payload: {
      status?: AdminAppointmentRow['status'];
      meetingLink?: string | null;
      privateNotes?: string;
    },
    successLabel: string
  ) {
    setBusyId(row.id);
    setFeedback(null);

    try {
      const res = await rpc.api.admin.appointments[':id'].$patch({
        param: { id: String(row.id) },
        json: payload,
      });

      const data = await res.json();
      if (!res.ok) {
        const msg =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Update failed.';
        setFeedback({ type: 'err', text: msg });
        return;
      }

      setFeedback({ type: 'ok', text: successLabel });
      await loadAppointments();
    } catch {
      setFeedback({ type: 'err', text: 'Network error while updating appointment.' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E0D4] bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
            <Filter className="h-3.5 w-3.5" />
            Filters
          </span>

          <select
            aria-label="Filter by appointment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3 py-2 text-sm text-[#242B28] focus:border-[#355245] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            aria-label="Filter by session format"
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3 py-2 text-sm text-[#242B28] focus:border-[#355245] focus:outline-none"
          >
            <option value="">All Formats</option>
            <option value="in_person">In-Person Only</option>
            <option value="telehealth">Telehealth Only</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void loadAppointments()}
          className="rounded-md border border-[#2D2338]/30 bg-transparent px-3.5 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
        >
          Refresh
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-[#C8D6CE] bg-[#EAF0EC] text-[#284035]'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E6E0D4] bg-white p-12 text-sm text-[#5A6560]">
          <Loader2 className="h-5 w-5 animate-spin text-[#355245]" />
          Loading appointments...
        </div>
      ) : appointmentsList.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E0D4] bg-white p-12 text-center text-sm text-[#5A6560]">
          No appointments match the selected filters.
        </div>
      ) : (
        <div className="space-y-4">
          {appointmentsList.map((row) => {
            const isTelehealth = row.sessionType === 'telehealth';
            const isBusy = busyId === row.id;
            const draftLink = linkDrafts[row.id] ?? '';
            const draftNotes = notesDrafts[row.id] ?? '';

            return (
              <article
                key={row.id}
                className="rounded-2xl border border-[#E6E0D4] bg-white p-6 shadow-2xs"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-[#F0ECE3] pb-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-heading text-xl font-semibold text-[#242B28]">
                        {row.clientName}
                      </h2>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          STATUS_BADGE[row.status]
                        }`}
                      >
                        {row.status}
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
                            <Video className="h-3 w-3" /> Telehealth Video
                          </>
                        ) : (
                          <>
                            <MapPin className="h-3 w-3" /> In-Person Clinic
                          </>
                        )}
                      </span>
                      {row.reminderSent && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          24h Reminder Sent
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-medium text-[#355245]">
                      {row.serviceTitle} ({row.serviceDurationMinutes} min)
                    </p>

                    <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#5A6560]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#355245]" />
                        {formatDateDisplay(row.appointmentDate)} at{' '}
                        {formatTime12Hour(row.startTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-[#355245]" />
                        {row.clientEmail}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-[#355245]" />
                        {row.clientPhone}
                      </span>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {row.status !== 'confirmed' && row.status !== 'completed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void updateAppointment(
                            row,
                            {
                              status: 'confirmed',
                              meetingLink: isTelehealth ? draftLink : null,
                              privateNotes: draftNotes,
                            },
                            `Session #${row.id} confirmed & calendar invite sent to ${row.clientEmail}.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#2D2338]/30 bg-transparent px-4 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Confirm &amp; Send .ICS
                      </button>
                    )}

                    {row.status === 'confirmed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void updateAppointment(
                            row,
                            { status: 'completed', privateNotes: draftNotes },
                            `Session #${row.id} marked as completed.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#2D2338]/30 bg-transparent px-3.5 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5 disabled:opacity-50"
                      >
                        Mark Completed
                      </button>
                    )}

                    {row.status !== 'cancelled' && row.status !== 'completed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void updateAppointment(
                            row,
                            { status: 'cancelled', privateNotes: draftNotes },
                            `Session #${row.id} cancelled & METHOD:CANCEL .ics sent to ${row.clientEmail}.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-transparent px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50/40 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Session
                      </button>
                    )}
                  </div>
                </div>

                {/* Meeting Link (Telehealth) + Private Notes Editor */}
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  {isTelehealth && (
                    <div>
                      <label
                        htmlFor={`meeting-link-${row.id}`}
                        className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]"
                      >
                        Telehealth Video Meeting Link
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          id={`meeting-link-${row.id}`}
                          type="url"
                          value={draftLink}
                          onChange={(e) =>
                            setLinkDrafts((prev) => ({
                              ...prev,
                              [row.id]: e.target.value,
                            }))
                          }
                          placeholder={defaultTelehealthUrl}
                          className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
                        />
                        {draftLink && (
                          <a
                            href={draftLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#2D2338]/30 bg-transparent px-3 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
                            title="Open video link"
                          >
                            Join <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#6E7772]">
                        Edit before confirming to include a custom room link in the .ics
                        invite.
                      </p>
                    </div>
                  )}

                  <div className={isTelehealth ? '' : 'lg:col-span-2'}>
                    <label
                      htmlFor={`private-notes-${row.id}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]"
                    >
                      Private Counselor Notes (Internal Only)
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <textarea
                        id={`private-notes-${row.id}`}
                        rows={2}
                        value={draftNotes}
                        onChange={(e) =>
                          setNotesDrafts((prev) => ({
                            ...prev,
                            [row.id]: e.target.value,
                          }))
                        }
                        placeholder="Add confidential session prep or clinical notes..."
                        className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void updateAppointment(
                            row,
                            {
                              meetingLink: isTelehealth ? draftLink : undefined,
                              privateNotes: draftNotes,
                            },
                            `Saved notes${isTelehealth ? ' & meeting link' : ''} for session #${row.id}.`
                          )
                        }
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-md border border-[#2D2338]/30 bg-transparent px-4 py-2.5 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5 disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save Details
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
