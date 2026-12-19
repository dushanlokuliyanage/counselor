'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2, Mail, MailOpen } from 'lucide-react';
import { createBrowserRpcClient } from '@/lib/rpc';

interface InquiryRow {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function InquiriesManager() {
  const rpc = useMemo(() => createBrowserRpcClient(), []);
  const [items, setItems] = useState<InquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterUnread, setFilterUnread] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rpc.api.admin.inquiries.$get();
      if (!res.ok) {
        setError('Unable to load inquiries.');
        return;
      }
      const data = await res.json();
      setItems(data.inquiries);
    } catch {
      setError('Network error while loading inquiries.');
    } finally {
      setLoading(false);
    }
  }, [rpc]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  async function toggleReadStatus(id: number, nextIsRead: boolean) {
    setBusyId(id);
    try {
      const res = await rpc.api.admin.inquiries[':id'].read.$patch({
        param: { id: String(id) },
        json: { isRead: nextIsRead },
      });
      if (res.ok) {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, isRead: nextIsRead } : item))
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  const visibleItems = filterUnread ? items.filter((i) => !i.isRead) : items;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E0D4] bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterUnread(false)}
            className={`rounded-md border px-4 py-2 text-xs font-semibold transition-colors ${
              !filterUnread
                ? 'border-[#2D2338] bg-transparent text-[#2D2338]'
                : 'border-transparent bg-transparent text-[#5A6560] hover:border-[#2D2338]/20 hover:text-[#242B28]'
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterUnread(true)}
            className={`rounded-md border px-4 py-2 text-xs font-semibold transition-colors ${
              filterUnread
                ? 'border-[#2D2338] bg-transparent text-[#2D2338]'
                : 'border-transparent bg-transparent text-[#5A6560] hover:border-[#2D2338]/20 hover:text-[#242B28]'
            }`}
          >
            Unread ({items.filter((i) => !i.isRead).length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadInquiries()}
          className="rounded-md border border-[#2D2338]/30 bg-transparent px-3.5 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E6E0D4] bg-white p-12 text-sm text-[#5A6560]">
          <Loader2 className="h-5 w-5 animate-spin text-[#355245]" />
          Loading inquiries...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E0D4] bg-white p-12 text-center text-sm text-[#5A6560]">
          {filterUnread ? 'All inquiries have been read.' : 'No inquiries received yet.'}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((inquiry) => (
            <article
              key={inquiry.id}
              className={`rounded-2xl border p-6 shadow-2xs ${
                inquiry.isRead
                  ? 'border-[#E6E0D4] bg-white'
                  : 'border-[#355245]/40 bg-[#FAFBF9]'
              }`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-heading text-lg font-semibold text-[#242B28]">
                      {inquiry.subject}
                    </h2>
                    {!inquiry.isRead && (
                      <span className="rounded-full bg-[#355245] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        Unread
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#5A6560]">
                    From <strong className="text-[#242B28]">{inquiry.name}</strong> (
                    <a
                      href={`mailto:${inquiry.email}`}
                      className="text-[#355245] hover:underline"
                    >
                      {inquiry.email}
                    </a>
                    ) &bull;{' '}
                    {new Date(inquiry.createdAt).toLocaleString('en-US', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === inquiry.id}
                  onClick={() => void toggleReadStatus(inquiry.id, !inquiry.isRead)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#2D2338]/30 bg-transparent px-3.5 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5 disabled:opacity-50"
                >
                  {inquiry.isRead ? (
                    <>
                      <Mail className="h-3.5 w-3.5" />
                      Mark Unread
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#355245]" />
                      Mark as Read
                    </>
                  )}
                </button>
              </div>

              <p className="mt-4 whitespace-pre-wrap rounded-xl border border-[#EFEAE0] bg-white p-4 text-sm leading-relaxed text-[#37413D]">
                {inquiry.message}
              </p>

              <div className="mt-3 flex items-center gap-2 text-xs text-[#6E7772]">
                <MailOpen className="h-3.5 w-3.5" />
                <a
                  href={`mailto:${inquiry.email}?subject=${encodeURIComponent(
                    `Re: ${inquiry.subject}`
                  )}`}
                  className="font-medium text-[#355245] hover:underline"
                >
                  Reply via Email Client
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
