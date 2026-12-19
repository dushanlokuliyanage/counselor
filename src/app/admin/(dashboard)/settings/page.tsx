import { SiteSettingsManager } from '@/components/admin/SiteSettingsManager';
import { getDefaultSiteSettings, getSiteSettingsSafe } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Site & Style Settings',
};

export default async function AdminSettingsPage() {
  const [currentSettings, defaultSettings] = await Promise.all([
    getSiteSettingsSafe(),
    Promise.resolve(getDefaultSiteSettings()),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#355245]">
          Appearance &amp; Content
        </p>
        <h1 className="font-heading mt-1 text-3xl font-semibold text-[#242B28]">
          Site &amp; Style Settings
        </h1>
        <p className="mt-1 text-sm text-[#5A6560]">
          Customize colors, typography, button styles, homepage text, contact info, and
          visible sections across your public website.
        </p>
      </div>

      <SiteSettingsManager
        initialSettings={currentSettings}
        defaultSettings={defaultSettings}
      />
    </div>
  );
}
