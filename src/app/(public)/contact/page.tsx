import { ContactForm } from '@/components/public/ContactForm';
import { getSiteSettingsSafe } from '@/lib/site-settings';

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

      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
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
