import Link from 'next/link';
import { Mail, MapPin, Phone, User } from 'lucide-react';
import { getActionButtonStyle, type SiteSettingsData } from '@/lib/site-settings';

export function PublicFooter({ settings }: { settings: SiteSettingsData }) {
  const btn = getActionButtonStyle(settings);

  return (
    <footer className="mint-halo border-t border-[#EAE6EE] bg-white pt-12 pb-6 sm:pt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <div className="text-center lg:col-span-6 lg:text-left">
            <h2
              style={{ color: settings.primaryColor }}
              className="font-heading text-3xl font-normal leading-[1.08] sm:text-4xl lg:text-5xl"
            >
              Professional
              <br />
              <em className="italic">psychological</em> support
            </h2>
            <p className="mx-auto mt-4 hidden max-w-md text-sm leading-relaxed text-[#5C5466] sm:block lg:mx-0">
              Compassionate in-person and telehealth therapy for adults and couples
              navigating anxiety, life transitions, and relationships.
            </p>

            <div className="mt-7 hidden flex-wrap items-center justify-center gap-3 sm:flex lg:justify-start">
              <Link
                href="/contact"
                style={btn.outerStyle}
                className={`inline-flex items-center gap-2.5 py-1.5 pr-4 pl-1.5 text-xs font-semibold ${btn.outerClass}`}
              >
                <span
                  style={btn.innerStyle}
                  className={`flex h-8 w-8 items-center justify-center ${btn.innerClass}`}
                >
                  <Phone className="h-3.5 w-3.5" />
                </span>
                <span>Send Inquiry</span>
              </Link>
            </div>
          </div>

          {/* Right Contact + 2-Column Links */}
          <div className="flex flex-col justify-between gap-8 lg:col-span-6">
            <div className="space-y-3 text-sm" style={{ color: settings.primaryColor }}>
              <div className="flex items-start gap-3">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#5C5466]" />
                <div>
                  <p className="font-medium">{settings.counselorName}</p>
                  <p className="text-xs text-[#5C5466]">{settings.counselorTitle}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5C5466]" />
                <p className="min-w-0 break-words text-[#5C5466]">{settings.practiceAddress}</p>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-[#5C5466]" />
                <a
                  href={`mailto:${settings.counselorEmail}`}
                  className="min-w-0 break-all text-[#5C5466] hover:opacity-80"
                >
                  {settings.counselorEmail}
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 border-t border-[#EAE6EE] pt-6 text-sm text-[#5C5466]">
              <ul className="space-y-2.5">
                <li>
                  <Link href="/" className="hover:opacity-75">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:opacity-75">
                    About Me
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:opacity-75">
                    Contacts
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:opacity-75">
                    Admin Portal
                  </Link>
                </li>
              </ul>
              <ul className="space-y-2.5">
                <li>
                  <Link href="/services" className="hover:opacity-75">
                    Services
                  </Link>
                </li>
                <li>
                  <Link href="/#focus" className="hover:opacity-75">
                    Specialties
                  </Link>
                </li>
                <li>
                  <Link href="/services" className="hover:opacity-75">
                    Fees &amp; insurance
                  </Link>
                </li>
                <li>
                  <Link href="/#faq" className="hover:opacity-75">
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 border-t border-[#EAE6EE] pt-6 text-center text-xs text-[#5C5466]">
          <p>
            &copy; {new Date().getFullYear()} {settings.practiceName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
