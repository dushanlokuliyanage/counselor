import type React from 'react';
import { PublicNavbar } from '@/components/public/PublicNavbar';
import { PublicFooter } from '@/components/public/PublicFooter';
import { getHeadingFontStack, getSiteSettingsSafe } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSiteSettingsSafe();

  const themeVars = {
    '--site-primary': settings.primaryColor,
    '--site-accent': settings.accentColor,
    '--site-hero-bg': settings.heroBgColor,
    '--site-focus-bg': settings.focusBgColor,
    '--site-mint': settings.mintGlowColor,
    '--site-heading-font': getHeadingFontStack(settings.headingFont),
  } as React.CSSProperties;

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ ...themeVars, color: settings.primaryColor }}
    >
      <PublicNavbar settings={settings} />
      <main className="flex-1">{children}</main>
      <PublicFooter settings={settings} />
    </div>
  );
}
