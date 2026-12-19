import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { siteSettings } from '@/db/schema';
import { getPracticeConfig } from './config';

export type HeadingFontOption = 'editorial' | 'modern' | 'classic';
export type ButtonVariantOption = 'transparent' | 'solid';
export type ButtonRadiusOption = 'square' | 'rounded' | 'pill';

export interface SiteSettingsData {
  primaryColor: string;
  accentColor: string;
  heroBgColor: string;
  focusBgColor: string;
  mintGlowColor: string;
  headingFont: HeadingFontOption;
  buttonVariant: ButtonVariantOption;
  buttonRadius: ButtonRadiusOption;
  practiceName: string;
  counselorName: string;
  counselorTitle: string;
  practiceAddress: string;
  counselorEmail: string;
  crisisPhone: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  bioYearsLabel: string;
  bioStatement: string;
  showFocusSection: boolean;
  showTreatmentSection: boolean;
  showExpertiseSection: boolean;
  showGallerySection: boolean;
  showFaqSection: boolean;
}

export function getDefaultSiteSettings(): SiteSettingsData {
  const config = getPracticeConfig();
  return {
    primaryColor: '#2D2338',
    accentColor: '#4B7366',
    heroBgColor: '#FAF4EE',
    focusBgColor: '#2E2438',
    mintGlowColor: '#DFF7E8',
    headingFont: 'editorial',
    buttonVariant: 'transparent',
    buttonRadius: 'square',
    practiceName: config.practiceName,
    counselorName: config.counselorName,
    counselorTitle: 'Licensed Marriage & Family Therapist',
    practiceAddress: config.practiceAddress,
    counselorEmail: config.counselorEmail,
    crisisPhone: '70 598 8527',
    heroEyebrow: 'Your expert counseling center.',
    heroTitle: 'Stop carrying this alone.',
    heroSubtitle: 'Licensed care for anxiety, relationships, and emotional healing.',
    heroCtaLabel: 'Schedule Your First Session',
    bioYearsLabel: '12+ Years of Dedicated Practice',
    bioStatement:
      'I offer evidence-based counseling focused on emotional wellbeing, clarity, and lasting personal growth, tailored to your pace.',
    showFocusSection: true,
    showTreatmentSection: true,
    showExpertiseSection: true,
    showGallerySection: true,
    showFaqSection: true,
  };
}

function normalizeHeadingFont(val: string): HeadingFontOption {
  if (val === 'modern' || val === 'classic') return val;
  return 'editorial';
}

function normalizeButtonVariant(val: string): ButtonVariantOption {
  if (val === 'solid') return 'solid';
  return 'transparent';
}

function normalizeButtonRadius(val: string): ButtonRadiusOption {
  if (val === 'rounded' || val === 'pill') return val;
  return 'square';
}

export async function getSiteSettingsSafe(): Promise<SiteSettingsData> {
  const defaults = getDefaultSiteSettings();
  if (!process.env.DATABASE_URL) {
    return defaults;
  }

  try {
    const db = getDb();
    const [row] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.id, 1))
      .limit(1);

    if (!row) {
      return defaults;
    }

    return {
      primaryColor: row.primaryColor,
      accentColor: row.accentColor,
      heroBgColor: row.heroBgColor,
      focusBgColor: row.focusBgColor,
      mintGlowColor: row.mintGlowColor,
      headingFont: normalizeHeadingFont(row.headingFont),
      buttonVariant: normalizeButtonVariant(row.buttonVariant),
      buttonRadius: normalizeButtonRadius(row.buttonRadius),
      practiceName: row.practiceName,
      counselorName: row.counselorName,
      counselorTitle: row.counselorTitle,
      practiceAddress: row.practiceAddress,
      counselorEmail: row.counselorEmail,
      crisisPhone: row.crisisPhone,
      heroEyebrow: row.heroEyebrow,
      heroTitle: row.heroTitle,
      heroSubtitle: row.heroSubtitle,
      heroCtaLabel: row.heroCtaLabel,
      bioYearsLabel: row.bioYearsLabel,
      bioStatement: row.bioStatement,
      showFocusSection: row.showFocusSection,
      showTreatmentSection: row.showTreatmentSection,
      showExpertiseSection: row.showExpertiseSection,
      showGallerySection: row.showGallerySection,
      showFaqSection: row.showFaqSection,
    };
  } catch {
    // Gracefully fall back if site_settings table is not pushed yet
    return defaults;
  }
}

export function getHeadingFontStack(option: HeadingFontOption): string {
  if (option === 'modern') {
    return '"Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';
  }
  if (option === 'classic') {
    return '"Georgia", "Cambria", "Times New Roman", Times, serif';
  }
  return '"Cormorant Garamond", "Georgia", "Times New Roman", Times, serif';
}

export function getButtonRadiusClasses(radius: ButtonRadiusOption): {
  outer: string;
  inner: string;
} {
  if (radius === 'pill') {
    return { outer: 'rounded-full', inner: 'rounded-full' };
  }
  if (radius === 'rounded') {
    return { outer: 'rounded-xl', inner: 'rounded-lg' };
  }
  return { outer: 'rounded-md', inner: 'rounded-sm' };
}

export function getActionButtonStyle(settings: SiteSettingsData): {
  outerClass: string;
  outerStyle: Record<string, string>;
  innerClass: string;
  innerStyle: Record<string, string>;
} {
  const { outer, inner } = getButtonRadiusClasses(settings.buttonRadius);

  if (settings.buttonVariant === 'solid') {
    return {
      outerClass: `${outer} border border-transparent text-white shadow-sm transition-opacity hover:opacity-90`,
      outerStyle: {
        backgroundColor: settings.accentColor,
      },
      innerClass: `${inner} bg-white/90`,
      innerStyle: {
        color: settings.primaryColor,
      },
    };
  }

  return {
    outerClass: `${outer} border bg-transparent transition-colors hover:bg-black/[0.04]`,
    outerStyle: {
      borderColor: `${settings.primaryColor}4D`,
      color: settings.primaryColor,
    },
    innerClass: `${inner} border bg-transparent`,
    innerStyle: {
      borderColor: `${settings.primaryColor}33`,
      color: settings.primaryColor,
    },
  };
}

export function buildWhatsAppUrl(rawPhone: string, message?: string): string {
  const source = (process.env.WHATSAPP_NUMBER || rawPhone || '70 598 8527').trim();
  const digits = source.replace(/\D/g, '');

  let normalized = digits;
  if (digits.length === 9 && digits.startsWith('7')) {
    normalized = `94${digits}`;
  } else if (digits.length === 10 && digits.startsWith('07')) {
    normalized = `94${digits.slice(1)}`;
  }

  if (!normalized) {
    normalized = '94705988527';
  }

  const base = `https://wa.me/${normalized}`;
  if (!message) {
    return base;
  }
  return `${base}?text=${encodeURIComponent(message)}`;
}
