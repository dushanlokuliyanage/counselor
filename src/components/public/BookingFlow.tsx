'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  User,
  Video,
} from 'lucide-react';
import type { Service } from '@/db/schema';
import { createBrowserRpcClient } from '@/lib/rpc';
import { formatDateDisplay, formatTime12Hour } from '@/lib/scheduling';

interface BookingFlowProps {
  initialServices: Service[];
  initialServiceId?: number;
  practiceAddress: string;
  counselorName: string;
  defaultDate: string;
}

type SessionType = 'in_person' | 'telehealth';

interface ConfirmedBookingSummary {
  id: number;
  clientName: string;
  clientEmail: string;
  serviceTitle: string;
  durationMinutes: number;
  sessionType: SessionType;
  appointmentDate: string;
  startTime: string;
  meetingLink: string | null;
}

function formatPrice(price: number): string {
  return price <= 0 ? 'Free' : `$${price}`;
}

export function BookingFlow({
  initialServices,
  initialServiceId,
  practiceAddress,
  counselorName,
  defaultDate,
}: BookingFlowProps) {
  const rpc = useMemo(() => createBrowserRpcClient(), []);
  const [servicesList, setServicesList] = useState<Service[]>(initialServices);

  const defaultSelectedService =
    servicesList.find((s) => s.id === initialServiceId) ?? servicesList[0] ?? null;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(defaultSelectedService && initialServiceId ? 2 : 1);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(
    defaultSelectedService?.id ?? null
  );
  const [sessionType, setSessionType] = useState<SessionType>(() => {
    if (defaultSelectedService) {
      if (defaultSelectedService.allowsTelehealth && !defaultSelectedService.allowsInPerson) {
        return 'telehealth';
      }
    }
    return 'in_person';
  });

  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState<boolean>(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<ConfirmedBookingSummary | null>(
    null
  );

  const selectedService = useMemo(
    () => servicesList.find((s) => s.id === selectedServiceId) ?? null,
    [servicesList, selectedServiceId]
  );

  // Sync services if initialServices was empty (e.g., client navigation)
  useEffect(() => {
    if (servicesList.length === 0) {
      rpc.api.services
        .$get()
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            setServicesList(data.services);
            if (data.services.length > 0 && !selectedServiceId) {
              setSelectedServiceId(data.services[0].id);
            }
          }
        })
        .catch(() => {});
    }
  }, [rpc, servicesList.length, selectedServiceId]);

  // Keep sessionType valid whenever selectedService changes
  useEffect(() => {
    if (!selectedService) return;
    if (sessionType === 'in_person' && !selectedService.allowsInPerson) {
      setSessionType('telehealth');
    } else if (sessionType === 'telehealth' && !selectedService.allowsTelehealth) {
      setSessionType('in_person');
    }
  }, [selectedService, sessionType]);

  // Fetch available slots whenever date or service changes on step 3+
  useEffect(() => {
    if (!selectedService || !selectedDate) return;

    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError(null);

    rpc.api.availability
      .$get({
        query: {
          date: selectedDate,
          serviceId: String(selectedService.id),
        },
      })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          const errData = (await res.json()) as { error?: string };
          setSlotsError(errData.error ?? 'Unable to load available slots.');
          setAvailableSlots([]);
          return;
        }
        const data = await res.json();
        setAvailableSlots(data.slots);
        if (!data.slots.includes(selectedTime)) {
          setSelectedTime('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSlotsError('Network error while checking availability.');
          setAvailableSlots([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSlotsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [rpc, selectedService, selectedDate, selectedTime]);

  async function handleBookingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !selectedDate || !selectedTime) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await rpc.api.appointments.$post({
        json: {
          clientName,
          clientEmail,
          clientPhone,
          serviceId: selectedService.id,
          sessionType,
          appointmentDate: selectedDate,
          startTime: selectedTime,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        const message =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Unable to complete booking. Please verify your details.';
        setSubmitError(message);
        return;
      }

      if ('appointment' in data) {
        setConfirmedBooking({
          id: data.appointment.id,
          clientName: data.appointment.clientName,
          clientEmail: data.appointment.clientEmail,
          serviceTitle: data.serviceTitle,
          durationMinutes: data.durationMinutes,
          sessionType: data.appointment.sessionType,
          appointmentDate: data.appointment.appointmentDate,
          startTime: data.appointment.startTime,
          meetingLink: data.appointment.meetingLink,
        });
      }
    } catch {
      setSubmitError('An unexpected error occurred while submitting your request.');
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedBooking) {
    const isTelehealth = confirmedBooking.sessionType === 'telehealth';
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#D4DED8] bg-white p-8 shadow-sm sm:p-10">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF0EC] text-[#355245]">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-[#355245]">
          Booking Request Received &bull; Ref #{confirmedBooking.id}
        </p>
        <h2 className="font-heading mt-2 text-3xl font-semibold text-[#242B28]">
          Thank you, {confirmedBooking.clientName}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5A6560]">
          Your appointment request has been submitted to {counselorName}. We have sent a
          tentative calendar hold (<code>session-invite.ics</code>) to{' '}
          <span className="font-semibold text-[#242B28]">
            {confirmedBooking.clientEmail}
          </span>
          . Once confirmed, you will receive your final confirmation email.
        </p>

        <div className="mt-7 space-y-3 rounded-2xl border border-[#E6E0D4] bg-[#F8F6F1] p-6 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-[#5A6560]">Service</span>
            <span className="font-semibold text-[#242B28]">
              {confirmedBooking.serviceTitle} ({confirmedBooking.durationMinutes} min)
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#5A6560]">Date &amp; Time</span>
            <span className="font-semibold text-[#242B28]">
              {formatDateDisplay(confirmedBooking.appointmentDate)} at{' '}
              {formatTime12Hour(confirmedBooking.startTime)}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#5A6560]">Session Format</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${
                isTelehealth
                  ? 'bg-[#F7EFE9] text-[#8C5638]'
                  : 'bg-[#EAF0EC] text-[#355245]'
              }`}
            >
              {isTelehealth ? (
                <>
                  <Video className="h-3.5 w-3.5" /> Online Telehealth Video
                </>
              ) : (
                <>
                  <MapPin className="h-3.5 w-3.5" /> In-Person at Clinic
                </>
              )}
            </span>
          </div>
          <div className="border-t border-[#E6E0D4] pt-3">
            {isTelehealth ? (
              <p className="text-xs text-[#5A6560]">
                <strong className="text-[#242B28]">Telehealth Video Room:</strong> Your
                private video session link will be included in your confirmation email
                and calendar invitation.
              </p>
            ) : (
              <p className="text-xs text-[#5A6560]">
                <strong className="text-[#242B28]">Clinic Location:</strong>{' '}
                {practiceAddress}
              </p>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-[#4B7366] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3E6155]"
          >
            Return to Home
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmedBooking(null);
              setStep(1);
              setSelectedTime('');
            }}
            className="inline-flex items-center justify-center rounded-md border border-[#D6CFC1] bg-white px-6 py-3 text-sm font-semibold text-[#242B28] transition-colors hover:bg-[#FAF8F4]"
          >
            Book Another Session
          </button>
        </div>
      </div>
    );
  }

  const stepsMeta = [
    { num: 1, label: 'Service' },
    { num: 2, label: 'Format' },
    { num: 3, label: 'Date & Time' },
    { num: 4, label: 'Your Details' },
  ] as const;

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Main Stepper Column */}
      <div className="lg:col-span-8">
        {/* Progress Indicator */}
        <ol className="mb-8 grid grid-cols-4 gap-2 sm:gap-3" aria-label="Booking progress">
          {stepsMeta.map((item) => {
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <li
                key={item.num}
                className={`rounded-2xl border px-3 py-2.5 text-center transition-colors ${
                  active
                    ? 'border-[#4B7366] bg-[#4B7366] text-white shadow-xs'
                    : completed
                      ? 'border-[#C8ECD6] bg-[#DFF7E8] text-[#2D2338]'
                      : 'border-[#EAE6EE] bg-white text-[#5C5466]'
                }`}
              >
                <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">
                  Step {item.num}
                </span>
                <span className="block truncate text-xs font-semibold sm:text-sm">
                  {item.label}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="rounded-3xl border border-[#E6E0D4] bg-white p-6 shadow-2xs sm:p-8">
          {/* STEP 1: Select Service */}
          {step === 1 && (
            <div>
              <h2 className="font-heading text-2xl font-semibold text-[#242B28]">
                1. Choose a service
              </h2>
              <p className="mt-1 text-sm text-[#5A6560]">
                Select the session type you need.
              </p>

              <div className="mt-6 space-y-4">
                {servicesList.map((service) => {
                  const isSelected = service.id === selectedServiceId;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => setSelectedServiceId(service.id)}
                      className={`w-full rounded-2xl border p-5 text-left transition-all ${
                        isSelected
                          ? 'border-[#2E2438] bg-[#FAF8FC] ring-2 ring-[#2E2438]/15'
                          : 'border-[#EAE6EE] bg-white hover:border-[#C9C1D1]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-heading text-lg font-semibold text-[#242B28]">
                            {service.title}
                          </h3>
                          <p className="mt-1 text-xs font-medium text-[#5A6560]">
                            {service.durationMinutes} minutes
                          </p>
                        </div>
                        <span className="rounded-lg bg-[#EAF0EC] px-3 py-1 font-heading text-base font-semibold text-[#355245]">
                          {formatPrice(service.price)}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-[#5A6560]">
                        {service.description}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {service.allowsInPerson && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF0EC] px-2.5 py-0.5 text-xs font-medium text-[#355245]">
                            <MapPin className="h-3 w-3" /> In-Person
                          </span>
                        )}
                        {service.allowsTelehealth && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F7EFE9] px-2.5 py-0.5 text-xs font-medium text-[#8C5638]">
                            <Video className="h-3 w-3" /> Telehealth
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  disabled={!selectedService}
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-md bg-[#4B7366] px-6 py-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#3E6155] disabled:opacity-50"
                >
                  Continue to Session Format
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Choose Session Format */}
          {step === 2 && selectedService && (
            <div>
              <h2 className="font-heading text-2xl font-semibold text-[#242B28]">
                2. Session format
              </h2>
              <p className="mt-1 text-sm text-[#5A6560]">
                Meet at our clinic or via secure video.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={!selectedService.allowsInPerson}
                  onClick={() => setSessionType('in_person')}
                  className={`flex flex-col rounded-2xl border p-6 text-left transition-all ${
                    !selectedService.allowsInPerson
                      ? 'cursor-not-allowed border-[#EFEAE0] bg-[#FAF8F4] opacity-50'
                      : sessionType === 'in_person'
                        ? 'border-[#355245] bg-[#FAFBF9] ring-2 ring-[#355245]/20'
                        : 'border-[#E6E0D4] bg-white hover:border-[#C5BEB0]'
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF0EC] text-[#355245]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading mt-4 text-lg font-semibold text-[#242B28]">
                    In-Person at Clinic
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A6560]">
                    Meet face-to-face in a calm, private counseling suite.
                  </p>
                  <p className="mt-3 text-xs font-medium text-[#355245]">
                    {practiceAddress}
                  </p>
                  {!selectedService.allowsInPerson && (
                    <span className="mt-3 text-xs font-medium text-[#8C5638]">
                      Unavailable for this service
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!selectedService.allowsTelehealth}
                  onClick={() => setSessionType('telehealth')}
                  className={`flex flex-col rounded-2xl border p-6 text-left transition-all ${
                    !selectedService.allowsTelehealth
                      ? 'cursor-not-allowed border-[#EFEAE0] bg-[#FAF8F4] opacity-50'
                      : sessionType === 'telehealth'
                        ? 'border-[#355245] bg-[#FAFBF9] ring-2 ring-[#355245]/20'
                        : 'border-[#E6E0D4] bg-white hover:border-[#C5BEB0]'
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F7EFE9] text-[#8C5638]">
                    <Video className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading mt-4 text-lg font-semibold text-[#242B28]">
                    Online Telehealth Video
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A6560]">
                    Join from the comfort and privacy of your home via a secure video
                    link.
                  </p>
                  <p className="mt-3 text-xs font-medium text-[#8C5638]">
                    Private link emailed &amp; embedded in your calendar invite
                  </p>
                  {!selectedService.allowsTelehealth && (
                    <span className="mt-3 text-xs font-medium text-[#8C5638]">
                      Unavailable for this service
                    </span>
                  )}
                </button>
              </div>

              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 rounded-md border border-[#D6CFC1] px-5 py-2.5 text-sm font-semibold text-[#242B28] hover:bg-[#FAF8F4]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 rounded-md bg-[#4B7366] px-6 py-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#3E6155]"
                >
                  Pick Date &amp; Time
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Pick Date & Time Slot */}
          {step === 3 && selectedService && (
            <div>
              <h2 className="font-heading text-2xl font-semibold text-[#242B28]">
                3. Date &amp; time
              </h2>
              <p className="mt-1 text-sm text-[#5A6560]">
                Pick an available slot.
              </p>

              <div className="mt-6 grid gap-6 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="booking-date"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]"
                  >
                    Preferred Date
                  </label>
                  <div className="relative mt-2">
                    <input
                      id="booking-date"
                      type="date"
                      min={defaultDate}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-4 py-3 text-sm font-medium text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#6E7772]">
                    Selected: <span className="font-medium">{formatDateDisplay(selectedDate)}</span>
                  </p>
                </div>

                <div className="sm:col-span-7">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                    Available Start Times
                  </span>

                  {slotsLoading ? (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-6 text-sm text-[#5A6560]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#355245]" />
                      Checking open times...
                    </div>
                  ) : slotsError ? (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      {slotsError}
                    </div>
                  ) : availableSlots.length === 0 ? (
                    <div className="mt-3 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-5 text-sm text-[#5A6560]">
                      No open slots are available on this date (practice hours are
                      typically Monday&ndash;Friday). Please select another weekday.
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {availableSlots.map((slot) => {
                        const isSelected = slot === selectedTime;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedTime(slot)}
                            className={`rounded-md border px-3 py-2.5 text-xs font-semibold transition-colors ${
                              isSelected
                                ? 'border-[#4B7366] bg-[#4B7366] text-white'
                                : 'border-[#EAE6EE] bg-[#FAF9FC] text-[#2D2338] hover:border-[#4B7366]/50 hover:bg-white'
                            }`}
                          >
                            {formatTime12Hour(slot)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-md border border-[#D6CFC1] px-5 py-2.5 text-sm font-semibold text-[#242B28] hover:bg-[#FAF8F4]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="button"
                  disabled={!selectedTime}
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-2 rounded-md bg-[#4B7366] px-6 py-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#3E6155] disabled:opacity-50"
                >
                  Continue to Details
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Contact Details */}
          {step === 4 && selectedService && (
            <form onSubmit={handleBookingSubmit}>
              <h2 className="font-heading text-2xl font-semibold text-[#242B28]">
                4. Your details
              </h2>
              <p className="mt-1 text-sm text-[#5A6560]">
                Kept strictly confidential.
              </p>

              {submitError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {submitError}
                </div>
              )}

              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="client-name"
                    className="block text-sm font-medium text-[#242B28]"
                  >
                    Full Name
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6E7772]" />
                    <input
                      id="client-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Jordan Taylor"
                      className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] py-3 pr-4 pl-10 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="client-email"
                      className="block text-sm font-medium text-[#242B28]"
                    >
                      Email Address
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6E7772]" />
                      <input
                        id="client-email"
                        type="email"
                        required
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="jordan@example.com"
                        className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] py-3 pr-4 pl-10 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="client-phone"
                      className="block text-sm font-medium text-[#242B28]"
                    >
                      Phone Number
                    </label>
                    <div className="relative mt-1.5">
                      <Phone className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6E7772]" />
                      <input
                        id="client-phone"
                        type="tel"
                        required
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="(503) 555-0194"
                        className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] py-3 pr-4 pl-10 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 rounded-md border border-[#D6CFC1] px-5 py-2.5 text-sm font-semibold text-[#242B28] hover:bg-[#FAF8F4]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-md bg-[#4B7366] px-6 py-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#3E6155] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting Request...
                    </>
                  ) : (
                    <>
                      Request Appointment
                      <CheckCircle2 className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Live Summary Sidebar */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 overflow-hidden rounded-3xl border border-[#EAE6EE] bg-white shadow-sm">
          <div className="flex items-center gap-3.5 bg-[#2E2438] p-5 text-white">
            <img
              src="/images/counselor-portrait.jpg"
              alt={counselorName}
              className="h-14 w-14 rounded-full border-2 border-[#DFF7E8]/70 object-cover"
            />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#DFF7E8]">
                Session Summary
              </p>
              <h3 className="font-heading text-xl font-normal text-white">
                {counselorName}
              </h3>
            </div>
          </div>

          <div className="p-6">
            <div className="space-y-4 text-sm">
              <div>
                <span className="block text-xs text-[#5C5466]">Selected Service</span>
                <span className="font-semibold text-[#2D2338]">
                  {selectedService ? selectedService.title : 'Not selected yet'}
                </span>
                {selectedService && (
                  <div className="mt-1 flex items-center gap-3 text-xs text-[#5C5466]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#2E2438]" />
                      {selectedService.durationMinutes} min
                    </span>
                    <span className="rounded-full bg-[#DFF7E8] px-2.5 py-0.5 font-semibold text-[#2D2338]">
                      {formatPrice(selectedService.price)}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <span className="block text-xs text-[#5C5466]">Session Format</span>
                <span className="mt-1 inline-flex items-center gap-1.5 font-medium text-[#2D2338]">
                  {sessionType === 'telehealth' ? (
                    <>
                      <Video className="h-4 w-4 text-[#1E5643]" /> Online Telehealth Video
                    </>
                  ) : (
                    <>
                      <MapPin className="h-4 w-4 text-[#2E2438]" /> In-Person at Clinic
                    </>
                  )}
                </span>
              </div>

              <div>
                <span className="block text-xs text-[#5C5466]">Date &amp; Time</span>
                {selectedDate && selectedTime ? (
                  <span className="mt-1 inline-flex items-center gap-1.5 font-medium text-[#2D2338]">
                    <Calendar className="h-4 w-4 text-[#2E2438]" />
                    {formatDateDisplay(selectedDate)} at {formatTime12Hour(selectedTime)}
                  </span>
                ) : (
                  <span className="text-xs text-[#5C5466]">Pending selection</span>
                )}
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-[#DFF7E8]/60 p-4 text-xs leading-relaxed text-[#2D2338]">
              No upfront payment required. A tentative calendar hold (.ics) is emailed
              immediately.
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
