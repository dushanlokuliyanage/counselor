import Link from 'next/link';
import {
  Award,
  BookOpen,
  ChevronRight,
  Clock,
  Compass,
  HeartHandshake,
  Sparkles,
  Video,
} from 'lucide-react';
import { getActionButtonStyle, getSiteSettingsSafe } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'About',
};

const QUALIFICATIONS = [
  {
    icon: BookOpen,
    title: 'Education & Licensure',
    topBorder: 'border-t-4 border-t-[#3E6B5C]',
    iconStyle: 'bg-[#E6F4EE] text-[#2F574A]',
    dotColor: '#3E6B5C',
    items: [
      'Master of Arts in Marriage & Family Therapy',
      'Licensed Marriage & Family Therapist (LMFT)',
      'Ongoing clinical ethics & trauma-informed training',
    ],
  },
  {
    icon: Award,
    title: 'Therapeutic Modalities',
    topBorder: 'border-t-4 border-t-[#C7684B]',
    iconStyle: 'bg-[#FBECE6] text-[#A85035]',
    dotColor: '#C7684B',
    items: [
      'Cognitive Behavioral Therapy (CBT)',
      'Emotionally Focused Therapy (EFT) for Couples',
      'Acceptance & Commitment Therapy (ACT) & Mindfulness',
    ],
  },
  {
    icon: HeartHandshake,
    title: 'Clinical Focus',
    topBorder: 'border-t-4 border-t-[#4A6582]',
    iconStyle: 'bg-[#EDF3F9] text-[#39526D]',
    dotColor: '#4A6582',
    items: [
      'Anxiety, overthinking & stress recovery',
      'Relationship communication & trust',
      'Life transitions, burnout & self-esteem',
    ],
  },
];

const SUITABILITY_POINTS = [
  {
    number: '01',
    icon: Clock,
    title: 'A calm, unhurried pace',
    description:
      'Sessions move at your rhythm so you never feel rushed, judged, or reduced to a checklist.',
    cardClass:
      'border-[#C8E3D7] border-t-4 border-t-[#3E6B5C] bg-gradient-to-br from-[#ECF7F2] via-[#F7FBF9] to-white',
    iconClass: 'bg-[#3E6B5C] text-white',
    numberClass: 'text-[#3E6B5C]',
  },
  {
    number: '02',
    icon: Sparkles,
    title: 'Warm listening with practical tools',
    description:
      'Each session balances deep emotional support with grounded habits you can use between visits.',
    cardClass:
      'border-[#F2CFC4] border-t-4 border-t-[#C7684B] bg-gradient-to-br from-[#FDF0EB] via-[#FEF8F5] to-white',
    iconClass: 'bg-[#C7684B] text-white',
    numberClass: 'text-[#C7684B]',
  },
  {
    number: '03',
    icon: Compass,
    title: 'Respectful of your lived context',
    description:
      'Care is culturally mindful and tailored to your personal values, relationships, and daily life.',
    cardClass:
      'border-[#F0DDB8] border-t-4 border-t-[#C6842B] bg-gradient-to-br from-[#FDF6E8] via-[#FEFBF4] to-white',
    iconClass: 'bg-[#C6842B] text-white',
    numberClass: 'text-[#B2721E]',
  },
  {
    number: '04',
    icon: Video,
    title: 'Flexible clinic & online care',
    description:
      'Connect in a private clinic room or securely via telehealth video depending on your schedule.',
    cardClass:
      'border-[#CFDCEB] border-t-4 border-t-[#4A6582] bg-gradient-to-br from-[#EFF4FA] via-[#F8FAFD] to-white',
    iconClass: 'bg-[#4A6582] text-white',
    numberClass: 'text-[#4A6582]',
  },
];

export default async function AboutPage() {
  const settings = await getSiteSettingsSafe();
  const btn = getActionButtonStyle(settings);

  return (
    <div className="bg-white" style={{ color: settings.primaryColor }}>
      {/* Header */}
      <section className="mint-halo border-b border-[#EAE6EE] pt-24 pb-12 sm:pt-28 sm:pb-14">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
            About Your Counselor
          </p>
          <h1 className="font-heading mt-2 text-3xl font-normal sm:text-5xl">
            Meet <em className="italic">{settings.counselorName}</em>
          </h1>
        </div>
      </section>

      {/* Who I Am & Portrait */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-[#EAE6EE] shadow-md">
              <img
                src="/images/counselor-portrait.jpg"
                alt={settings.counselorName}
                className="aspect-[4/4.3] w-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5C5466]">
              Who I Am
            </p>
            <h2 className="font-heading text-2xl font-normal leading-[1.3] sm:text-3xl">
              {settings.bioStatement}
            </h2>
            <p className="text-sm leading-relaxed text-[#5C5466]">
              At {settings.practiceName}, my goal is to provide a steady, confidential
              space where you can speak openly without fear of judgment. Whether you are
              carrying persistent anxiety, feeling stretched thin by burnout, or wanting
              healthier patterns in your closest relationships, we work together toward
              lasting clarity.
            </p>
            <p className="text-sm leading-relaxed text-[#5C5466]">
              I believe meaningful therapy is collaborative: you bring the lived knowledge
              of your story, and I bring evidence-based clinical structure, compassionate
              curiosity, and practical tools tailored to your needs.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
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
                href="/services"
                style={btn.outerStyle}
                className={`inline-flex items-center gap-3 py-1.5 pr-1.5 pl-5 text-xs font-semibold ${btn.outerClass}`}
              >
                <span>Services &amp; Fees</span>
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

      {/* Qualifications & Training */}
      <section className="border-y border-[#EAE6EE] bg-[#FAF8FC]/70 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
              Credentials &amp; Training
            </p>
            <h2 className="font-heading mt-2 text-3xl font-normal sm:text-4xl">
              Qualifications &amp; <em className="italic">background</em>
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {QUALIFICATIONS.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.title}
                  className={`border border-[#EAE6EE] bg-white p-6 shadow-2xs ${group.topBorder}`}
                >
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-sm ${group.iconStyle}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-heading mt-4 text-2xl font-normal">
                    {group.title}
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#5C5466]">
                    {group.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: group.dotColor }}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why I Am Well-Suited to Support You */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
            How We Work Together
          </p>
          <h2 className="font-heading mt-2 text-3xl font-normal sm:text-4xl">
            How this approach <em className="italic">supports</em> you
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {SUITABILITY_POINTS.map((point) => {
            const Icon = point.icon;
            return (
              <div
                key={point.title}
                className={`border p-6 shadow-2xs transition-transform hover:-translate-y-0.5 sm:p-7 ${point.cardClass}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-sm shadow-2xs ${point.iconClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span
                    className={`font-sans text-xs font-semibold tracking-widest ${point.numberClass}`}
                  >
                    {point.number}
                  </span>
                </div>
                <h3 className="font-heading mt-4 text-2xl font-normal">
                  {point.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5C5466] sm:text-sm">
                  {point.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/contact"
            style={btn.outerStyle}
            className={`inline-flex items-center gap-3 py-2 pr-2 pl-5 text-xs font-semibold ${btn.outerClass}`}
          >
            <span>Reach Out for a Consultation</span>
            <span
              style={btn.innerStyle}
              className={`flex h-7 w-7 items-center justify-center ${btn.innerClass}`}
            >
              <ChevronRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
