import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { FaqAccordion, type FaqItem } from '@/components/public/FaqAccordion';
import {
  CareOrbitIllustration,
  GrowthStepsIllustration,
  SupportArchIllustration,
} from '@/components/public/TreatmentIllustrations';
import { getActionButtonStyle, getSiteSettingsSafe } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Can I switch between in-person and telehealth sessions?',
    answer: 'Yes. Choose clinic or video whenever you book an eligible service.',
  },
  {
    question: 'What happens during the free 15-minute consultation?',
    answer: 'A focused, confidential intro call to discuss goals and therapeutic fit.',
  },
  {
    question: 'How do I receive my video link or clinic arrival details?',
    answer:
      'Confirmed sessions arrive by email with an .ics calendar invite and join link or address.',
  },
  {
    question: 'Do you offer insurance superbills?',
    answer:
      'Yes—monthly out-of-network superbills are provided for HSA/FSA or insurance claims.',
  },
];

const FOCUS_CARDS = [
  {
    title: 'Individual Therapy',
    image: '/images/hero-glow.jpg',
  },
  {
    title: 'Couples Therapy',
    image: '/images/focus-couples.jpg',
  },
  {
    title: 'In-Person Clinic',
    image: '/images/counseling-office.jpg',
  },
  {
    title: 'Telehealth Therapy',
    image: '/images/telehealth-calm.jpg',
  },
];

const EXPERTISE_TOPICS = [
  'Anxiety & Worry',
  'Depression & Mood',
  'Burnout & Stress',
  'Relationships',
  'Life Transitions',
  'Self-Esteem',
];

export default async function HomePage() {
  const settings = await getSiteSettingsSafe();
  const btn = getActionButtonStyle(settings);

  return (
    <div className="bg-white" style={{ color: settings.primaryColor }}>
      {/* 1. Bright Warm Editorial Hero */}
      <section
        className="relative flex min-h-[560px] items-center overflow-hidden border-b border-[#EFE8E0] pt-24 pb-12 sm:min-h-[100svh] sm:pt-24 sm:pb-14"
        style={{ backgroundColor: settings.heroBgColor }}
      >
        {/* Background Photo Positioned Below Navbar With Full Headroom */}
        <div className="pointer-events-none absolute inset-x-0 top-14 bottom-0 sm:top-16">
          <img
            src="/images/hero-counseling-warm.jpg"
            alt="Client speaking comfortably in a warm counseling session"
            className="h-full w-full object-cover object-[74%_20%] sm:object-[right_35%]"
          />
          <div
            className="absolute inset-0 sm:hidden"
            style={{ backgroundColor: `${settings.heroBgColor}D6` }}
          />
          <div
            className="absolute inset-0 hidden sm:block"
            style={{
              background: `linear-gradient(to right, ${settings.heroBgColor} 0%, ${settings.heroBgColor}EB 44%, ${settings.heroBgColor}1A 100%)`,
            }}
          />
          <div
            className="absolute inset-x-0 top-0 h-16"
            style={{
              background: `linear-gradient(to bottom, ${settings.heroBgColor} 0%, transparent 100%)`,
            }}
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-md text-center lg:mx-0">
            <p className="font-heading text-2xl font-normal leading-[1.12] sm:text-4xl">
              {settings.heroEyebrow}
            </p>

            <div className="mx-auto my-4 hidden max-w-xs items-center gap-3 sm:my-5 sm:flex">
              <span className="h-px flex-1 bg-[#D8D0C8]" />
              <span className="text-[11px] font-medium text-[#5C5466]">
                Online and <strong className="font-semibold">in-person</strong> sessions.
              </span>
              <span className="h-px flex-1 bg-[#D8D0C8]" />
            </div>

            <h1 className="font-heading mt-3 text-4xl font-normal leading-[1.03] sm:mt-0 sm:text-5xl md:text-6xl">
              {settings.heroTitle}
            </h1>

            <p className="mt-4 hidden text-xs font-medium text-[#5C5466] sm:block sm:text-sm">
              {settings.heroSubtitle}
            </p>

            <div className="mt-6 flex justify-center sm:mt-7">
              <Link
                href="/contact"
                style={btn.outerStyle}
                className={`inline-flex items-center gap-3 py-1.5 pr-1.5 pl-5 text-xs font-semibold ${btn.outerClass}`}
              >
                <span>{settings.heroCtaLabel}</span>
                <span
                  style={btn.innerStyle}
                  className={`flex h-7 w-7 items-center justify-center ${btn.innerClass}`}
                >
                  <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Counselor Editorial Bio Split */}
      <section className="mint-halo mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
        <div className="grid items-center gap-8 sm:gap-12 lg:grid-cols-12">
          <div className="text-center lg:col-span-6 lg:text-left">
            <h2 className="font-heading text-3xl font-normal sm:text-4xl">
              {settings.counselorName}
            </h2>
            <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5C5466]">
              {settings.bioYearsLabel}
            </p>

            <p className="font-heading mx-auto mt-5 max-w-xl text-xl font-normal leading-[1.35] sm:mt-6 sm:text-2xl lg:mx-0 lg:text-[1.7rem]">
              {settings.bioStatement}
            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-3 sm:mt-8 lg:justify-start">
              <Link
                href="/contact"
                style={btn.outerStyle}
                className={`inline-flex items-center gap-3 py-1.5 pr-1.5 pl-5 text-xs font-semibold ${btn.outerClass}`}
              >
                <span>Schedule a Session</span>
                <span
                  style={btn.innerStyle}
                  className={`flex h-7 w-7 items-center justify-center ${btn.innerClass}`}
                >
                  <ChevronRight className="h-4 w-4" />
                </span>
              </Link>

              <Link
                href="/about"
                style={btn.outerStyle}
                className={`inline-flex items-center gap-3 py-1.5 pr-1.5 pl-5 text-xs font-semibold ${btn.outerClass}`}
              >
                <span>About Me</span>
                <span
                  style={btn.innerStyle}
                  className={`flex h-7 w-7 items-center justify-center ${btn.innerClass}`}
                >
                  <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 lg:pl-8">
            <div className="overflow-hidden rounded-3xl shadow-lg">
              <img
                src="/images/counselor-portrait.jpg"
                alt={settings.counselorName}
                className="aspect-[4/4.3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Areas of Focus */}
      {settings.showFocusSection && (
        <section
          id="focus"
          className="w-full py-12 text-white sm:py-16"
          style={{ backgroundColor: settings.focusBgColor }}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-heading text-3xl font-normal text-white sm:text-5xl">
                Areas of <em className="italic">focus</em>
              </h2>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/75 sm:text-[11px] sm:tracking-[0.2em]">
                Structured care tailored to your needs
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-4">
              {FOCUS_CARDS.map((card) => (
                <Link
                  key={card.title}
                  href={`/contact?subject=${encodeURIComponent(`Consultation: ${card.title}`)}`}
                  className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-xl bg-[#1E1726] p-3.5 text-center transition-transform hover:-translate-y-1 sm:rounded-2xl sm:p-5"
                >
                  <img
                    src={card.image}
                    alt={card.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1322] via-[#1A1322]/45 to-transparent" />
                  <div className="relative z-10 pb-0.5 sm:pb-1">
                    <h3 className="font-heading text-lg font-normal leading-tight text-white sm:text-2xl">
                      {card.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Effective Psychological Treatment */}
      {settings.showTreatmentSection && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-normal sm:text-5xl">
              Effective <em className="italic">psychological</em> treatment
            </h2>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
              Why choose us
            </p>
          </div>

          <div className="mt-10 grid divide-y divide-[#EAE6EE] sm:mt-14 md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="px-6 py-6 text-center">
              <CareOrbitIllustration />
              <h3 className="font-heading mt-5 text-2xl font-normal">
                Focused psychological <em className="italic">care</em>
              </h3>
              <p className="mx-auto mt-2.5 max-w-xs text-xs leading-relaxed text-[#5C5466]">
                Scientifically validated CBT, EFT, and mindfulness tailored for anxiety and
                relational growth.
              </p>
            </div>

            <div className="px-6 py-6 text-center">
              <GrowthStepsIllustration />
              <h3 className="font-heading mt-5 text-2xl font-normal">
                Therapy that drives <em className="italic">change</em>
              </h3>
              <p className="mx-auto mt-2.5 max-w-xs text-xs leading-relaxed text-[#5C5466]">
                Collaborative sessions focused on practical habits and measurable relief.
              </p>
            </div>

            <div className="px-6 py-6 text-center">
              <SupportArchIllustration />
              <h3 className="font-heading mt-5 text-2xl font-normal">
                Live the life you <em className="italic">want</em>
              </h3>
              <p className="mx-auto mt-2.5 max-w-xs text-xs leading-relaxed text-[#5C5466]">
                Compassionate guidance at your pace, in our clinic suite or online from home.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 5. "I help with:" Minimal Editorial Grid */}
      {settings.showExpertiseSection && (
        <section className="border-y border-[#EAE6EE] bg-[#FAF8FC]/70 py-12 sm:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-heading text-3xl font-normal sm:text-5xl">
                I <em className="italic">help</em> with
              </h2>
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
                Areas of expertise
              </p>
            </div>

            <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
              {EXPERTISE_TOPICS.map((topic) => (
                <Link
                  key={topic}
                  href={`/contact?subject=${encodeURIComponent(`Consultation: ${topic}`)}`}
                  className="group flex items-center justify-between border border-[#EAE6EE] bg-white px-5 py-4 transition-colors hover:border-black/25 hover:bg-[#FCFBFD]"
                >
                  <span className="flex items-center gap-3 text-sm font-medium">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: settings.accentColor }}
                    />
                    <span>{topic}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#5C5466] transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Editorial 3-Photo Strip */}
      {settings.showGallerySection && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-normal sm:text-5xl">
              The <em className="italic">counseling</em> space
            </h2>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
              Calm spaces &bull; Thoughtful guidance
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-3 sm:gap-5">
            <div className="overflow-hidden rounded-2xl">
              <img
                src="/images/telehealth-calm.jpg"
                alt="Calm telehealth setup"
                className="aspect-[16/10] w-full object-cover sm:aspect-[4/4.2]"
              />
            </div>
            <div className="overflow-hidden rounded-2xl">
              <img
                src="/images/counseling-office.jpg"
                alt="Sunlit counseling office"
                className="aspect-[16/10] w-full object-cover sm:aspect-[4/4.2]"
              />
            </div>
            <div className="overflow-hidden rounded-2xl">
              <img
                src="/images/focus-couples.jpg"
                alt="Supportive relationship therapy"
                className="aspect-[16/10] w-full object-cover sm:aspect-[4/4.2]"
              />
            </div>
          </div>
        </section>
      )}

      {/* 7. FAQ */}
      {settings.showFaqSection && (
        <section id="faq" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-normal sm:text-4xl">
              Common <em className="italic">questions</em>
            </h2>
          </div>
          <div className="mt-8">
            <FaqAccordion items={FAQ_ITEMS} />
          </div>
        </section>
      )}
    </div>
  );
}
