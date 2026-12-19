export interface PracticeConfig {
  practiceName: string;
  practiceAddress: string;
  practiceTimezone: string;
  counselorName: string;
  counselorEmail: string;
  resendFromEmail: string;
  defaultTelehealthUrl: string;
  appUrl: string;
}

export function getPracticeConfig(): PracticeConfig {
  return {
    practiceName: process.env.PRACTICE_NAME || 'Serene Horizon Counseling',
    practiceAddress:
      process.env.PRACTICE_ADDRESS ||
      '420 Maplewood Terrace, Suite 210, Portland, OR 97205',
    practiceTimezone: process.env.PRACTICE_TIMEZONE || 'America/Los_Angeles',
    counselorName: process.env.COUNSELOR_NAME || 'Dr. Elena Vance, LMFT',
    counselorEmail: process.env.COUNSELOR_EMAIL || 'counselor@yourdomain.com',
    resendFromEmail:
      process.env.RESEND_FROM_EMAIL ||
      'Serene Horizon Counseling <appointments@yourdomain.com>',
    defaultTelehealthUrl:
      process.env.DEFAULT_TELEHEALTH_URL || 'https://meet.yourdomain.com/dr-vance-room',
    appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  };
}

export function formatCurrency(amount: number): string {
  if (amount <= 0) {
    return 'Free';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}
