import { ChevronRight, MessageCircle } from 'lucide-react';
import { ContactForm } from '@/components/public/ContactForm';
import {
  buildWhatsAppUrl,
  getButtonRadiusClasses,
  getSiteSettingsSafe,
} from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Contact',
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const [params, settings] = await Promise.all([
    searchParams,
    getSiteSettingsSafe(),
  ]);

  const radius = getButtonRadiusClasses(settings.buttonRadius);
  const whatsappGreeting = params.subject
    ? `Hello ${settings.counselorName}, I would like to inquire about: ${params.subject}`
    : `Hello ${settings.counselorName}, I would like to inquire about a counseling session.`;
  const whatsappUrl = buildWhatsAppUrl(settings.crisisPhone, whatsappGreeting);

  return (
    <div className="bg-white" style={{ color: settings.primaryColor }}>
      <section className="mint-halo border-b border-[#EAE6EE] pt-24 pb-10 text-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
            Get in Touch
          </p>
          <h1 className="font-heading mt-2 text-3xl font-normal sm:text-5xl">
            Confidential <em className="italic">contact</em>
          </h1>
          <p className="mt-2 text-sm text-[#5C5466]">
            Replies usually arrive within one business day.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        {/* Direct WhatsApp Chat Bar */}
        <div className="flex flex-col items-start justify-between gap-4 border border-[#EAE6EE] bg-[#FAF8FC]/70 p-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="text-sm font-semibold" style={{ color: settings.primaryColor }}>
              Prefer to message directly?
            </p>
            <p className="mt-0.5 text-xs text-[#5C5466]">
              Open a direct WhatsApp chat right now ({settings.crisisPhone}).
            </p>
          </div>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex w-full shrink-0 items-center justify-between gap-3 border border-[#1EA952] bg-[#25D366] py-1.5 pr-1.5 pl-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1EBE5D] sm:w-auto sm:justify-start ${radius.outer}`}
          >
            <span className="inline-flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-white" />
              Chat on WhatsApp
            </span>
            <span
              className={`flex h-7 w-7 items-center justify-center bg-[#128C7E]/30 text-white ${radius.inner}`}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </a>
        </div>

        <ContactForm
          initialSubject={params.subject ?? ''}
          crisisPhone={settings.crisisPhone}
          primaryColor={settings.primaryColor}
          accentColor={settings.accentColor}
          buttonVariant={settings.buttonVariant}
          buttonRadius={settings.buttonRadius}
        />
      </div>
    </div>
  );
}
