'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronRight, Menu, X } from 'lucide-react';
import { getActionButtonStyle, type SiteSettingsData } from '@/lib/site-settings';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/#focus', label: 'Focus' },
  { href: '/contact', label: 'Contact' },
];

export function PublicNavbar({ settings }: { settings: SiteSettingsData }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const btn = getActionButtonStyle(settings);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 px-3 sm:px-6">
      <div className="pointer-events-auto mx-auto flex max-w-6xl items-center justify-between rounded-xl border border-[#EAE6EE]/90 bg-white/95 py-2 pr-2.5 pl-4 shadow-sm backdrop-blur-md sm:pl-6">
        {/* Left Navigation Links (Tablet & Desktop) */}
        <nav
          className="hidden items-center gap-5 md:flex lg:gap-7"
          aria-label="Main navigation"
        >
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                style={{ color: isActive ? settings.primaryColor : undefined }}
                className={`whitespace-nowrap text-xs font-medium transition-colors lg:text-sm ${
                  isActive ? 'font-semibold' : 'text-[#5C5466] hover:opacity-80'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Center Brand (Left on mobile/tablet, centered on desktop lg+) */}
        <Link
          href="/"
          style={{ color: settings.primaryColor }}
          className="flex min-w-0 items-center transition-opacity hover:opacity-85 lg:absolute lg:left-1/2 lg:-translate-x-1/2"
        >
          <span className="font-heading truncate text-base font-medium tracking-tight sm:text-xl">
            {settings.practiceName}
          </span>
        </Link>

        {/* Right CTA + Mobile Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/contact"
            style={btn.outerStyle}
            className={`hidden items-center gap-3 whitespace-nowrap py-1.5 pr-1.5 pl-4 text-xs font-semibold md:inline-flex ${btn.outerClass}`}
          >
            <span>Book a free consult</span>
            <span
              style={btn.innerStyle}
              className={`flex h-7 w-7 items-center justify-center ${btn.innerClass}`}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            style={{ color: settings.primaryColor, borderColor: `${settings.primaryColor}40` }}
            className="inline-flex items-center justify-center rounded-md border bg-transparent p-2 transition-colors hover:bg-black/[0.04] md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-6xl rounded-2xl border border-[#EAE6EE] bg-white p-4 shadow-lg md:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                style={{ color: settings.primaryColor }}
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium hover:bg-[#FAF7F5]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              style={btn.outerStyle}
              className={`mt-2 inline-flex items-center justify-between py-2 pr-2 pl-4 text-xs font-semibold ${btn.outerClass}`}
            >
              <span>Book a free consult</span>
              <span
                style={btn.innerStyle}
                className={`flex h-7 w-7 items-center justify-center ${btn.innerClass}`}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
