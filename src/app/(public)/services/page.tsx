import Link from 'next/link';
import { CheckCircle2, ChevronRight, Clock, MapPin, ShieldCheck, Video } from 'lucide-react';
import { formatCurrency } from '@/lib/config';
import { getActiveServicesSafe } from '@/lib/queries';
import { getActionButtonStyle, getSiteSettingsSafe } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Services & Fees',
};

export default async function ServicesPage() {
  const [settings, servicesList] = await Promise.all([
    getSiteSettingsSafe(),
    getActiveServicesSafe(),
  ]);
  const btn = getActionButtonStyle(settings);

  return (
    <div className="bg-white" style={{ color: settings.primaryColor }}>
      <section className="mint-halo border-b border-[#EAE6EE] pt-24 pb-10 sm:pb-12">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 sm:gap-8 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
              Transparent Fees
            </p>
            <h1 className="font-heading mt-2 text-3xl font-normal sm:text-5xl">
              Services &amp; <em className="italic">pricing</em>
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#5C5466]">
              In-person sessions at {settings.practiceAddress} or online telehealth video.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-[#EAE6EE] shadow-md">
              <img
                src="/images/telehealth-calm.jpg"
                alt="Calm telehealth setup"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {servicesList.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 md:gap-6">
            {servicesList.map((service) => (
              <article
                key={service.id}
                className="flex flex-col justify-between rounded-2xl border border-[#EAE6EE] bg-white p-5 shadow-2xs transition-shadow hover:shadow-md sm:rounded-3xl sm:p-7"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 sm:gap-4">
                    <h2 className="font-heading text-xl font-normal sm:text-2xl">
                      {service.title}
                    </h2>
                    <span
                      style={{
                        backgroundColor: settings.mintGlowColor,
                        color: settings.primaryColor,
                      }}
                      className="shrink-0 rounded-full px-4 py-1 font-sans text-xs font-semibold tabular-nums"
                    >
                      {formatCurrency(service.price)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#5C5466]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F5FA] px-3 py-1">
                      <Clock className="h-3.5 w-3.5" />
                      {service.durationMinutes} min
                    </span>
                    {service.allowsInPerson && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F2F8] px-3 py-1">
                        <MapPin className="h-3.5 w-3.5" />
                        In-Person
                      </span>
                    )}
                    {service.allowsTelehealth && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F9EF] px-3 py-1 text-[#1E5643]">
                        <Video className="h-3.5 w-3.5" />
                        Telehealth
                      </span>
                    )}
                  </div>

                  <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-[#5C5466]">
                    {service.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-[#F0ECF3] pt-5">
                  <Link
                    href={`/contact?subject=${encodeURIComponent(`Consultation: ${service.title}`)}`}
                    style={btn.outerStyle}
                    className={`inline-flex w-full items-center justify-between py-2 pr-2 pl-5 text-xs font-semibold ${btn.outerClass}`}
                  >
                    <span>Book Session</span>
                    <span
                      style={btn.innerStyle}
                      className={`flex h-7 w-7 items-center justify-center ${btn.innerClass}`}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#EAE6EE] bg-[#FAF8FC] p-8 text-center text-sm text-[#5C5466]">
            Run <code>npm run db:seed</code> to load services.
          </div>
        )}

        <div className="mt-12 grid gap-6 border-t border-[#EAE6EE] pt-8 md:grid-cols-2">
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#EAE6EE] bg-transparent">
              <CheckCircle2 className="h-5 w-5" style={{ color: settings.accentColor }} />
            </span>
            <p className="text-sm text-[#5C5466]">
              <strong style={{ color: settings.primaryColor }}>Calendar Invites:</strong> .ics invites &amp; 24h reminders included.
            </p>
          </div>
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#EAE6EE] bg-transparent">
              <ShieldCheck className="h-5 w-5" style={{ color: settings.accentColor }} />
            </span>
            <p className="text-sm text-[#5C5466]">
              <strong style={{ color: settings.primaryColor }}>Superbills:</strong> Monthly receipts for HSA/FSA &amp; out-of-network claims.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
