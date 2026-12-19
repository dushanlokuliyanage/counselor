'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { createBrowserRpcClient } from '@/lib/rpc';
import { DAY_NAMES } from '@/lib/scheduling';

interface EditableSlot {
  localKey: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export function AvailabilityManager() {
  const rpc = useMemo(() => createBrowserRpcClient(), []);
  const [slots, setSlots] = useState<EditableSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const loadSlots = useCallback(async () => {
    setLoading(true);
    try {
      const res = await rpc.api.admin.availability.$get();
      if (!res.ok) {
        setFeedback({ type: 'err', text: 'Failed to load availability schedule.' });
        return;
      }
      const data = await res.json();
      setSlots(
        data.slots.map((s) => ({
          localKey: `slot-${s.id}`,
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
          isAvailable: s.isAvailable,
        }))
      );
    } catch {
      setFeedback({ type: 'err', text: 'Network error loading availability.' });
    } finally {
      setLoading(false);
    }
  }, [rpc]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  function addWindowForDay(dayOfWeek: number) {
    setSlots((prev) => [
      ...prev,
      {
        localKey: `new-${dayOfWeek}-${Date.now()}-${Math.random()}`,
        dayOfWeek,
        startTime: '09:00',
        endTime: '17:00',
        isAvailable: true,
      },
    ]);
  }

  function updateWindow(localKey: string, patch: Partial<EditableSlot>) {
    setSlots((prev) =>
      prev.map((item) => (item.localKey === localKey ? { ...item, ...patch } : item))
    );
  }

  function removeWindow(localKey: string) {
    setSlots((prev) => prev.filter((item) => item.localKey !== localKey));
  }

  async function handleSaveSchedule() {
    setFeedback(null);
    for (const s of slots) {
      if (s.startTime >= s.endTime) {
        setFeedback({
          type: 'err',
          text: `${DAY_NAMES[s.dayOfWeek]}: End time must be after start time.`,
        });
        return;
      }
    }

    setSaving(true);
    try {
      const res = await rpc.api.admin.availability.$put({
        json: {
          slots: slots.map((s) => ({
            dayOfWeek: s.dayOfWeek,
            startTime: s.startTime,
            endTime: s.endTime,
            isAvailable: s.isAvailable,
          })),
        },
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Unable to save weekly schedule.';
        setFeedback({ type: 'err', text: msg });
        return;
      }
      setFeedback({ type: 'ok', text: 'Weekly availability schedule saved.' });
      await loadSlots();
    } catch {
      setFeedback({ type: 'err', text: 'Network error while saving schedule.' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E6E0D4] bg-white p-12 text-sm text-[#5A6560]">
        <Loader2 className="h-5 w-5 animate-spin text-[#355245]" />
        Loading weekly schedule...
      </div>
    );
  }

  return (
    <div className="space-y-6">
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

      <div className="divide-y divide-[#F0ECE3] rounded-3xl border border-[#E6E0D4] bg-white shadow-2xs">
        {DAY_NAMES.map((dayName, dayIndex) => {
          const dayWindows = slots.filter((s) => s.dayOfWeek === dayIndex);

          return (
            <div
              key={dayName}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
            >
              <div className="w-36 shrink-0">
                <h2 className="font-heading text-lg font-semibold text-[#242B28]">
                  {dayName}
                </h2>
                <p className="text-xs text-[#6E7772]">
                  {dayWindows.some((w) => w.isAvailable)
                    ? `${dayWindows.filter((w) => w.isAvailable).length} active window(s)`
                    : 'Closed'}
                </p>
              </div>

              <div className="flex-1 space-y-3">
                {dayWindows.length === 0 ? (
                  <p className="text-sm text-[#6E7772]">No hours configured</p>
                ) : (
                  dayWindows.map((win) => (
                    <div
                      key={win.localKey}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3"
                    >
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#242B28]">
                        <input
                          type="checkbox"
                          checked={win.isAvailable}
                          onChange={(e) =>
                            updateWindow(win.localKey, {
                              isAvailable: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-[#355245]"
                        />
                        Open
                      </label>

                      <input
                        type="time"
                        aria-label={`${dayName} start time`}
                        value={win.startTime}
                        onChange={(e) =>
                          updateWindow(win.localKey, { startTime: e.target.value })
                        }
                        className="rounded-lg border border-[#D6CFC1] bg-white px-3 py-1.5 text-sm text-[#242B28]"
                      />
                      <span className="text-xs text-[#5A6560]">to</span>
                      <input
                        type="time"
                        aria-label={`${dayName} end time`}
                        value={win.endTime}
                        onChange={(e) =>
                          updateWindow(win.localKey, { endTime: e.target.value })
                        }
                        className="rounded-lg border border-[#D6CFC1] bg-white px-3 py-1.5 text-sm text-[#242B28]"
                      />

                      <button
                        type="button"
                        onClick={() => removeWindow(win.localKey)}
                        className="ml-auto inline-flex items-center gap-1 rounded-md border border-red-300/70 bg-transparent px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => addWindowForDay(dayIndex)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#2D2338]/30 bg-transparent px-3.5 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Window
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void handleSaveSchedule()}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md border border-[#2D2338]/30 bg-transparent px-6 py-3 text-sm font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5 disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving Schedule...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Weekly Schedule
            </>
          )}
        </button>
      </div>
    </div>
  );
}
