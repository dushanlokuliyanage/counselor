'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, MapPin, Plus, Save, Trash2, Video } from 'lucide-react';
import type { Service } from '@/db/schema';
import { createBrowserRpcClient } from '@/lib/rpc';

export function ServicesManager() {
  const rpc = useMemo(() => createBrowserRpcClient(), []);
  const [servicesList, setServicesList] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | 'create' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDuration, setNewDuration] = useState(50);
  const [newPrice, setNewPrice] = useState(165);
  const [newInPerson, setNewInPerson] = useState(true);
  const [newTelehealth, setNewTelehealth] = useState(true);

  // Editable drafts by service ID
  const [drafts, setDrafts] = useState<Record<number, Service>>({});

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await rpc.api.admin.services.$get();
      if (!res.ok) {
        setFeedback({ type: 'err', text: 'Failed to load services.' });
        return;
      }
      const data = await res.json();
      setServicesList(data.services);
      const map: Record<number, Service> = {};
      for (const s of data.services) {
        map[s.id] = s;
      }
      setDrafts(map);
    } catch {
      setFeedback({ type: 'err', text: 'Network error loading services.' });
    } finally {
      setLoading(false);
    }
  }, [rpc]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  function updateDraft(id: number, patch: Partial<Service>) {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  }

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    setBusyId('create');
    setFeedback(null);

    try {
      const res = await rpc.api.admin.services.$post({
        json: {
          title: newTitle,
          description: newDescription,
          durationMinutes: Number(newDuration),
          price: Number(newPrice),
          allowsInPerson: newInPerson,
          allowsTelehealth: newTelehealth,
          isActive: true,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Unable to create service.';
        setFeedback({ type: 'err', text: msg });
        return;
      }

      setNewTitle('');
      setNewDescription('');
      setNewDuration(50);
      setNewPrice(165);
      setNewInPerson(true);
      setNewTelehealth(true);
      setFeedback({ type: 'ok', text: 'Created new counseling service.' });
      await loadServices();
    } catch {
      setFeedback({ type: 'err', text: 'Network error creating service.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveService(id: number) {
    const draft = drafts[id];
    if (!draft) return;

    setBusyId(id);
    setFeedback(null);

    try {
      const res = await rpc.api.admin.services[':id'].$patch({
        param: { id: String(id) },
        json: {
          title: draft.title,
          description: draft.description,
          durationMinutes: Number(draft.durationMinutes),
          price: Number(draft.price),
          allowsInPerson: draft.allowsInPerson,
          allowsTelehealth: draft.allowsTelehealth,
          isActive: draft.isActive,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Unable to update service.';
        setFeedback({ type: 'err', text: msg });
        return;
      }
      setFeedback({ type: 'ok', text: `Saved "${draft.title}".` });
      await loadServices();
    } catch {
      setFeedback({ type: 'err', text: 'Network error saving service.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteService(id: number, title: string) {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await rpc.api.admin.services[':id'].$delete({
        param: { id: String(id) },
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Cannot delete service.';
        setFeedback({ type: 'err', text: msg });
        return;
      }
      setFeedback({ type: 'ok', text: `Deleted "${title}".` });
      await loadServices();
    } catch {
      setFeedback({ type: 'err', text: 'Network error deleting service.' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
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

      {/* Create New Service */}
      <form
        onSubmit={handleCreateService}
        className="rounded-3xl border border-[#E6E0D4] bg-white p-6 shadow-2xs"
      >
        <h2 className="font-heading text-xl font-semibold text-[#242B28]">
          Add Counseling Service
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Service Title
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Trauma-Informed EMDR - 60 min"
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Duration (min)
            </label>
            <input
              type="number"
              required
              min={10}
              max={240}
              value={newDuration}
              onChange={(e) => setNewDuration(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Fee (USD)
            </label>
            <input
              type="number"
              required
              min={0}
              max={10000}
              value={newPrice}
              onChange={(e) => setNewPrice(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Description
            </label>
            <textarea
              required
              rows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Describe who this service helps and what clients can expect..."
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="inline-flex items-center gap-2 font-medium text-[#242B28]">
              <input
                type="checkbox"
                checked={newInPerson}
                onChange={(e) => setNewInPerson(e.target.checked)}
                className="h-4 w-4 accent-[#355245]"
              />
              <MapPin className="h-4 w-4 text-[#355245]" /> Allow In-Person
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-[#242B28]">
              <input
                type="checkbox"
                checked={newTelehealth}
                onChange={(e) => setNewTelehealth(e.target.checked)}
                className="h-4 w-4 accent-[#355245]"
              />
              <Video className="h-4 w-4 text-[#8C5638]" /> Allow Telehealth
            </label>
          </div>

          <button
            type="submit"
            disabled={busyId === 'create'}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2D2338]/30 bg-transparent px-5 py-2.5 text-sm font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5 disabled:opacity-60"
          >
            {busyId === 'create' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Create Service
          </button>
        </div>
      </form>

      {/* Existing Services List */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E6E0D4] bg-white p-12 text-sm text-[#5A6560]">
          <Loader2 className="h-5 w-5 animate-spin text-[#355245]" />
          Loading services...
        </div>
      ) : (
        <div className="space-y-4">
          {servicesList.map((service) => {
            const draft = drafts[service.id] ?? service;
            const isBusy = busyId === service.id;

            return (
              <div
                key={service.id}
                className="rounded-2xl border border-[#E6E0D4] bg-white p-6 shadow-2xs"
              >
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                      Title
                    </label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) =>
                        updateDraft(service.id, { title: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2 text-sm font-medium text-[#242B28]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                      Minutes
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={240}
                      value={draft.durationMinutes}
                      onChange={(e) =>
                        updateDraft(service.id, {
                          durationMinutes: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#242B28]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                      Fee (USD)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={draft.price}
                      onChange={(e) =>
                        updateDraft(service.id, { price: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#242B28]"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={draft.description}
                      onChange={(e) =>
                        updateDraft(service.id, { description: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#242B28]"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0ECE3] pt-4">
                  <div className="flex flex-wrap gap-5 text-sm">
                    <label className="inline-flex items-center gap-2 font-medium text-[#242B28]">
                      <input
                        type="checkbox"
                        checked={draft.isActive}
                        onChange={(e) =>
                          updateDraft(service.id, { isActive: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#355245]"
                      />
                      Active (Visible on Public Site)
                    </label>
                    <label className="inline-flex items-center gap-2 font-medium text-[#242B28]">
                      <input
                        type="checkbox"
                        checked={draft.allowsInPerson}
                        onChange={(e) =>
                          updateDraft(service.id, { allowsInPerson: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#355245]"
                      />
                      In-Person
                    </label>
                    <label className="inline-flex items-center gap-2 font-medium text-[#242B28]">
                      <input
                        type="checkbox"
                        checked={draft.allowsTelehealth}
                        onChange={(e) =>
                          updateDraft(service.id, {
                            allowsTelehealth: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-[#355245]"
                      />
                      Telehealth
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteService(service.id, service.title)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-transparent px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50/40 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSaveService(service.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2D2338]/30 bg-transparent px-4 py-2 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5 disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
