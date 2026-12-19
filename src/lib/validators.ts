import { z } from 'zod';

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const sessionTypeSchema = z.enum(['in_person', 'telehealth']);
export const appointmentStatusSchema = z.enum([
  'pending',
  'confirmed',
  'cancelled',
  'completed',
]);

export const availabilityQuerySchema = z.object({
  date: z.string().regex(dateRegex, 'Date must be in YYYY-MM-DD format'),
  serviceId: z.coerce.number().int().positive('Valid serviceId is required'),
});

export const createAppointmentSchema = z.object({
  clientName: z.string().trim().min(2, 'Full name is required').max(120),
  clientEmail: z.string().trim().email('Valid email address is required').max(160),
  clientPhone: z.string().trim().min(7, 'Phone number is required').max(30),
  serviceId: z.coerce.number().int().positive('Please select a service'),
  sessionType: sessionTypeSchema,
  appointmentDate: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  startTime: z.string().regex(timeRegex, 'Start time must be HH:MM'),
});

export const updateAppointmentAdminSchema = z.object({
  status: appointmentStatusSchema.optional(),
  meetingLink: z
    .string()
    .trim()
    .url('Meeting link must be a valid URL (e.g. https://...)')
    .or(z.literal(''))
    .nullable()
    .optional(),
  privateNotes: z.string().max(5000).optional(),
});

export const createInquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Your Name must be at least 2 characters.')
    .max(120, 'Your Name must be under 120 characters.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address (e.g. name@example.com).')
    .max(160, 'Email address must be under 160 characters.'),
  subject: z
    .string()
    .trim()
    .min(3, 'Subject must be at least 3 characters.')
    .max(200, 'Subject must be under 200 characters.'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters.')
    .max(4000, 'Message cannot exceed 4,000 characters.'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const servicePayloadSchema = z
  .object({
    title: z.string().trim().min(2, 'Title is required').max(140),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(140)
      .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens')
      .optional(),
    description: z.string().trim().min(10, 'Description is required').max(2000),
    durationMinutes: z.coerce.number().int().min(10).max(240),
    price: z.coerce.number().int().min(0).max(10000),
    allowsInPerson: z.boolean().default(true),
    allowsTelehealth: z.boolean().default(true),
    isActive: z.boolean().default(true),
  })
  .refine((val) => val.allowsInPerson || val.allowsTelehealth, {
    message: 'Service must allow at least one format (In-Person or Telehealth)',
    path: ['allowsInPerson'],
  });

export const servicePatchSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  durationMinutes: z.coerce.number().int().min(10).max(240).optional(),
  price: z.coerce.number().int().min(0).max(10000).optional(),
  allowsInPerson: z.boolean().optional(),
  allowsTelehealth: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const availabilitySlotSchema = z
  .object({
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    startTime: z.string().regex(timeRegex, 'Start time must be HH:MM'),
    endTime: z.string().regex(timeRegex, 'End time must be HH:MM'),
    isAvailable: z.boolean().default(true),
  })
  .refine((val) => val.startTime < val.endTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

export const bulkAvailabilitySchema = z.object({
  slots: z.array(availabilitySlotSchema).max(35),
});

export const markInquiryReadSchema = z.object({
  isRead: z.boolean().default(true),
});

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code like #2D2338');

export const siteSettingsSchema = z.object({
  primaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  heroBgColor: hexColorSchema,
  focusBgColor: hexColorSchema,
  mintGlowColor: hexColorSchema,
  headingFont: z.enum(['editorial', 'modern', 'classic']),
  buttonVariant: z.enum(['transparent', 'solid']),
  buttonRadius: z.enum(['square', 'rounded', 'pill']),
  practiceName: z.string().trim().min(2).max(120),
  counselorName: z.string().trim().min(2).max(120),
  counselorTitle: z.string().trim().min(2).max(140),
  practiceAddress: z.string().trim().min(4).max(240),
  counselorEmail: z.string().trim().email().max(160),
  crisisPhone: z.string().trim().min(3).max(40),
  heroEyebrow: z.string().trim().min(2).max(120),
  heroTitle: z.string().trim().min(2).max(120),
  heroSubtitle: z.string().trim().min(2).max(240),
  heroCtaLabel: z.string().trim().min(2).max(60),
  bioYearsLabel: z.string().trim().min(2).max(80),
  bioStatement: z.string().trim().min(5).max(500),
  showFocusSection: z.boolean(),
  showTreatmentSection: z.boolean(),
  showExpertiseSection: z.boolean(),
  showGallerySection: z.boolean(),
  showFaqSection: z.boolean(),
});
