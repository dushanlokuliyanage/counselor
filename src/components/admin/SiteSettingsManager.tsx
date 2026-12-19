'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Loader2,
  RotateCcw,
  Save,
} from 'lucide-react';
import { createBrowserRpcClient } from '@/lib/rpc';
import {
  getActionButtonStyle,
  getHeadingFontStack,
  type ButtonRadiusOption,
  type ButtonVariantOption,
  type HeadingFontOption,
  type SiteSettingsData,
} from '@/lib/site-settings';

const COLOR_PRESETS: Array<{
  label: string;
  colors: Pick<
    SiteSettingsData,
    'primaryColor' | 'accentColor' | 'heroBgColor' | 'focusBgColor' | 'mintGlowColor'
  >;
}> = [
  {
    label: 'Editorial Cream & Plum',
    colors: {
      primaryColor: '#2D2338',
      accentColor: '#4B7366',
      heroBgColor: '#FAF4EE',
      focusBgColor: '#2E2438',
      mintGlowColor: '#DFF7E8',
    },
  },
  {
    label: 'Botanical Sage & Mist',
    colors: {
      primaryColor: '#1E352F',
      accentColor: '#3B6E5C',
      heroBgColor: '#F3F7F4',
      focusBgColor: '#213D35',
      mintGlowColor: '#D6EFE3',
    },
  },
  {
    label: 'Warm Terracotta & Sand',
    colors: {
      primaryColor: '#382722',
      accentColor: '#B56348',
      heroBgColor: '#FCF6F1',
      focusBgColor: '#3D2A24',
      mintGlowColor: '#FAE7DD',
    },
  },
];

export function SiteSettingsManager({
  initialSettings,
  defaultSettings,
}: {
  initialSettings: SiteSettingsData;
  defaultSettings: SiteSettingsData;
}) {
  const rpc = useMemo(() => createBrowserRpcClient(), []);
  const [form, setForm] = useState<SiteSettingsData>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const previewBtn = getActionButtonStyle(form);
  const previewFont = getHeadingFontStack(form.headingFont);

  function updateField<K extends keyof SiteSettingsData>(
    key: K,
    value: SiteSettingsData[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await rpc.api.admin.settings.$put({
        json: form,
      });
      const data = await res.json();

      if (!res.ok) {
        const msg =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Failed to save site settings. Make sure you ran npm run db:push.';
        setFeedback({ type: 'err', text: msg });
        return;
      }

      setFeedback({
        type: 'ok',
        text: 'Site style & content saved! Public pages now reflect your changes.',
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Network error while saving settings. Verify DATABASE_URL and run npm run db:push.',
      });
    } finally {
      setSaving(false);
    }
  }

  function handleResetDefaults() {
    setForm(defaultSettings);
    setFeedback({
      type: 'ok',
      text: 'Loaded default values into the form. Click Save Changes to apply.',
    });
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {feedback && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-[#C8D6CE] bg-[#EAF0EC] text-[#284035]'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            {feedback.text}
          </span>
          {feedback.type === 'ok' && (
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold underline"
            >
              Preview Live Site <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Live Visual Preview */}
      <section className="overflow-hidden rounded-3xl border border-[#E6E0D4] bg-white shadow-2xs">
        <div className="border-b border-[#F0ECE3] px-6 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
            Live Style Preview
          </p>
        </div>
        <div
          className="grid gap-6 p-6 md:grid-cols-2"
          style={{ backgroundColor: form.heroBgColor, color: form.primaryColor }}
        >
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#5C5466]">{form.heroEyebrow}</p>
            <h2
              style={{ fontFamily: previewFont }}
              className="text-3xl font-normal leading-tight"
            >
              {form.heroTitle}
            </h2>
            <p className="text-xs text-[#5C5466]">{form.heroSubtitle}</p>
            <div className="pt-2">
              <span
                style={previewBtn.outerStyle}
                className={`inline-flex items-center gap-3 py-1.5 pr-1.5 pl-4 text-xs font-semibold ${previewBtn.outerClass}`}
              >
                <span>{form.heroCtaLabel}</span>
                <span
                  style={previewBtn.innerStyle}
                  className={`flex h-7 w-7 items-center justify-center ${previewBtn.innerClass}`}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </span>
            </div>
          </div>

          <div
            className="flex flex-col justify-between rounded-2xl p-5 text-white"
            style={{ backgroundColor: form.focusBgColor }}
          >
            <div>
              <p className="text-[10px] uppercase tracking-widest opacity-75">
                Focus Section Preview
              </p>
              <p style={{ fontFamily: previewFont }} className="mt-1 text-2xl">
                Areas of <em className="italic">focus</em>
              </p>
            </div>
            <div
              className="mt-4 inline-block self-start rounded-full px-3 py-1 text-xs font-semibold"
              style={{ backgroundColor: form.mintGlowColor, color: form.primaryColor }}
            >
              Glow &amp; Badge Accent
            </div>
          </div>
        </div>
      </section>

      {/* 1. Colors */}
      <section className="rounded-3xl border border-[#E6E0D4] bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0ECE3] pb-4">
          <div>
            <h2 className="font-heading text-xl font-semibold text-[#242B28]">
              Color Palette
            </h2>
            <p className="text-xs text-[#5A6560]">
              Pick a preset or customize individual site colors.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    ...preset.colors,
                  }))
                }
                className="inline-flex items-center gap-2 rounded-md border border-[#2D2338]/30 bg-transparent px-3 py-1.5 text-xs font-medium text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
              >
                <span
                  className="h-3 w-3 rounded-full border border-black/10"
                  style={{ backgroundColor: preset.colors.accentColor }}
                />
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {(
            [
              { key: 'primaryColor', label: 'Primary Text & Borders' },
              { key: 'accentColor', label: 'Accent & Solid Buttons' },
              { key: 'heroBgColor', label: 'Hero Background' },
              { key: 'focusBgColor', label: 'Focus Band Background' },
              { key: 'mintGlowColor', label: 'Soft Halo / Badge' },
            ] as const
          ).map((item) => (
            <div key={item.key}>
              <label className="block text-xs font-semibold text-[#5A6560]">
                {item.label}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="color"
                  value={form[item.key]}
                  onChange={(e) => updateField(item.key, e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-[#D6CFC1] bg-white p-1"
                />
                <input
                  type="text"
                  value={form[item.key]}
                  onChange={(e) => updateField(item.key, e.target.value)}
                  pattern="^#[0-9A-Fa-f]{6}$"
                  className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3 py-2 font-mono text-xs uppercase text-[#242B28]"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Typography & Buttons */}
      <section className="rounded-3xl border border-[#E6E0D4] bg-white p-6 shadow-2xs">
        <h2 className="font-heading border-b border-[#F0ECE3] pb-4 text-xl font-semibold text-[#242B28]">
          Typography &amp; Button Style
        </h2>

        <div className="mt-5 grid gap-6 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Heading Font
            </label>
            <div className="mt-2 space-y-2">
              {(
                [
                  { id: 'editorial', label: 'Editorial Serif (Cormorant)' },
                  { id: 'modern', label: 'Modern Sans (Plus Jakarta)' },
                  { id: 'classic', label: 'Classic Serif (Georgia)' },
                ] as Array<{ id: HeadingFontOption; label: string }>
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                    form.headingFont === opt.id
                      ? 'border-[#355245] bg-[#EAF0EC]/60 font-semibold text-[#242B28]'
                      : 'border-[#E6E0D4] bg-[#FAF8F4] text-[#5A6560]'
                  }`}
                >
                  <input
                    type="radio"
                    name="headingFont"
                    checked={form.headingFont === opt.id}
                    onChange={() => updateField('headingFont', opt.id)}
                    className="accent-[#355245]"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Button Fill Style
            </label>
            <div className="mt-2 space-y-2">
              {(
                [
                  { id: 'transparent', label: 'Transparent Outline' },
                  { id: 'solid', label: 'Solid Accent Fill' },
                ] as Array<{ id: ButtonVariantOption; label: string }>
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                    form.buttonVariant === opt.id
                      ? 'border-[#355245] bg-[#EAF0EC]/60 font-semibold text-[#242B28]'
                      : 'border-[#E6E0D4] bg-[#FAF8F4] text-[#5A6560]'
                  }`}
                >
                  <input
                    type="radio"
                    name="buttonVariant"
                    checked={form.buttonVariant === opt.id}
                    onChange={() => updateField('buttonVariant', opt.id)}
                    className="accent-[#355245]"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Button Corners
            </label>
            <div className="mt-2 space-y-2">
              {(
                [
                  { id: 'square', label: 'Square (Crisp)' },
                  { id: 'rounded', label: 'Soft Rounded' },
                  { id: 'pill', label: 'Pill' },
                ] as Array<{ id: ButtonRadiusOption; label: string }>
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                    form.buttonRadius === opt.id
                      ? 'border-[#355245] bg-[#EAF0EC]/60 font-semibold text-[#242B28]'
                      : 'border-[#E6E0D4] bg-[#FAF8F4] text-[#5A6560]'
                  }`}
                >
                  <input
                    type="radio"
                    name="buttonRadius"
                    checked={form.buttonRadius === opt.id}
                    onChange={() => updateField('buttonRadius', opt.id)}
                    className="accent-[#355245]"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Homepage Copy */}
      <section className="rounded-3xl border border-[#E6E0D4] bg-white p-6 shadow-2xs">
        <h2 className="font-heading border-b border-[#F0ECE3] pb-4 text-xl font-semibold text-[#242B28]">
          Homepage Hero &amp; Bio Text
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Hero Top Line
            </label>
            <input
              type="text"
              required
              value={form.heroEyebrow}
              onChange={(e) => updateField('heroEyebrow', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Hero Main Headline
            </label>
            <input
              type="text"
              required
              value={form.heroTitle}
              onChange={(e) => updateField('heroTitle', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Hero Subtitle
            </label>
            <input
              type="text"
              required
              value={form.heroSubtitle}
              onChange={(e) => updateField('heroSubtitle', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Hero Button Label
            </label>
            <input
              type="text"
              required
              value={form.heroCtaLabel}
              onChange={(e) => updateField('heroCtaLabel', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Experience Label
            </label>
            <input
              type="text"
              required
              value={form.bioYearsLabel}
              onChange={(e) => updateField('bioYearsLabel', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Counselor Bio Statement
            </label>
            <textarea
              rows={2}
              required
              value={form.bioStatement}
              onChange={(e) => updateField('bioStatement', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>
        </div>
      </section>

      {/* 4. Practice & Contact Info */}
      <section className="rounded-3xl border border-[#E6E0D4] bg-white p-6 shadow-2xs">
        <h2 className="font-heading border-b border-[#F0ECE3] pb-4 text-xl font-semibold text-[#242B28]">
          Practice &amp; Contact Info
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Practice Name
            </label>
            <input
              type="text"
              required
              value={form.practiceName}
              onChange={(e) => updateField('practiceName', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Counselor Name
            </label>
            <input
              type="text"
              required
              value={form.counselorName}
              onChange={(e) => updateField('counselorName', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Credentials / Title
            </label>
            <input
              type="text"
              required
              value={form.counselorTitle}
              onChange={(e) => updateField('counselorTitle', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Contact Email
            </label>
            <input
              type="email"
              required
              value={form.counselorEmail}
              onChange={(e) => updateField('counselorEmail', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Clinic Address
            </label>
            <input
              type="text"
              required
              value={form.practiceAddress}
              onChange={(e) => updateField('practiceAddress', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Urgent Crisis Phone (Contact Form)
            </label>
            <input
              type="text"
              required
              value={form.crisisPhone}
              onChange={(e) => updateField('crisisPhone', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#242B28]"
            />
          </div>
        </div>
      </section>

      {/* 5. Homepage Section Visibility */}
      <section className="rounded-3xl border border-[#E6E0D4] bg-white p-6 shadow-2xs">
        <h2 className="font-heading border-b border-[#F0ECE3] pb-4 text-xl font-semibold text-[#242B28]">
          Homepage Sections Visibility
        </h2>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              { key: 'showFocusSection', label: 'Areas of Focus (Dark Band)' },
              { key: 'showTreatmentSection', label: 'Psychological Treatment (3 Cols)' },
              { key: 'showExpertiseSection', label: 'I Help With Grid' },
              { key: 'showGallerySection', label: 'Counseling Space Photos' },
              { key: 'showFaqSection', label: 'Common Questions (FAQ)' },
            ] as const
          ).map((toggle) => (
            <label
              key={toggle.key}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] px-4 py-3 text-sm font-medium text-[#242B28]"
            >
              <input
                type="checkbox"
                checked={form[toggle.key]}
                onChange={(e) => updateField(toggle.key, e.target.checked)}
                className="h-4 w-4 accent-[#355245]"
              />
              {toggle.label}
            </label>
          ))}
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-2 rounded-md border border-[#2D2338]/30 bg-transparent px-5 py-2.5 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
        >
          <RotateCcw className="h-4 w-4" />
          Reset to Defaults
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md border border-[#2D2338]/30 bg-transparent px-6 py-3 text-sm font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5 disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving Settings...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Site Settings
            </>
          )}
        </button>
      </div>
    </form>
  );
}
