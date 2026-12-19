import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  date,
  pgEnum,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const sessionTypeEnum = pgEnum('session_type', ['in_person', 'telehealth']);

export const appointmentStatusEnum = pgEnum('appointment_status', [
  'pending',
  'confirmed',
  'cancelled',
  'completed',
]);

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  price: integer('price').notNull(),
  allowsInPerson: boolean('allows_in_person').notNull().default(true),
  allowsTelehealth: boolean('allows_telehealth').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
});

export const availabilitySlots = pgTable(
  'availability_slots',
  {
    id: serial('id').primaryKey(),
    dayOfWeek: integer('day_of_week').notNull(), // 0 (Sun) - 6 (Sat)
    startTime: text('start_time').notNull(), // HH:MM (24h)
    endTime: text('end_time').notNull(), // HH:MM (24h)
    isAvailable: boolean('is_available').notNull().default(true),
  },
  (table) => [index('availability_day_idx').on(table.dayOfWeek)]
);

export const appointments = pgTable(
  'appointments',
  {
    id: serial('id').primaryKey(),
    clientName: text('client_name').notNull(),
    clientEmail: text('client_email').notNull(),
    clientPhone: text('client_phone').notNull(),
    serviceId: integer('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'restrict' }),
    sessionType: sessionTypeEnum('session_type').notNull(),
    meetingLink: text('meeting_link'),
    appointmentDate: date('appointment_date', { mode: 'string' }).notNull(),
    startTime: text('start_time').notNull(), // HH:MM (24h)
    status: appointmentStatusEnum('status').notNull().default('pending'),
    reminderSent: boolean('reminder_sent').notNull().default(false),
    privateNotes: text('private_notes').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('appointments_date_idx').on(table.appointmentDate),
    index('appointments_status_idx').on(table.status),
  ]
);

export const inquiries = pgTable('inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('admin'),
});

export const siteSettings = pgTable('site_settings', {
  id: integer('id').primaryKey().default(1),
  primaryColor: text('primary_color').notNull().default('#2D2338'),
  accentColor: text('accent_color').notNull().default('#4B7366'),
  heroBgColor: text('hero_bg_color').notNull().default('#FAF4EE'),
  focusBgColor: text('focus_bg_color').notNull().default('#2E2438'),
  mintGlowColor: text('mint_glow_color').notNull().default('#DFF7E8'),
  headingFont: text('heading_font').notNull().default('editorial'), // 'editorial' | 'modern' | 'classic'
  buttonVariant: text('button_variant').notNull().default('transparent'), // 'transparent' | 'solid'
  buttonRadius: text('button_radius').notNull().default('square'), // 'square' | 'rounded' | 'pill'
  practiceName: text('practice_name').notNull().default('Serene Horizon Counseling'),
  counselorName: text('counselor_name').notNull().default('Dr. Elena Vance, LMFT'),
  counselorTitle: text('counselor_title').notNull().default('Licensed Marriage & Family Therapist'),
  practiceAddress: text('practice_address').notNull().default('420 Maplewood Terrace, Suite 210, Portland, OR 97205'),
  counselorEmail: text('counselor_email').notNull().default('counselor@yourdomain.com'),
  crisisPhone: text('crisis_phone').notNull().default('70 598 8527'),
  heroEyebrow: text('hero_eyebrow').notNull().default('Your expert counseling center.'),
  heroTitle: text('hero_title').notNull().default('Stop carrying this alone.'),
  heroSubtitle: text('hero_subtitle').notNull().default('Licensed care for anxiety, relationships, and emotional healing.'),
  heroCtaLabel: text('hero_cta_label').notNull().default('Schedule Your First Session'),
  bioYearsLabel: text('bio_years_label').notNull().default('12+ Years of Dedicated Practice'),
  bioStatement: text('bio_statement').notNull().default('I offer evidence-based counseling focused on emotional wellbeing, clarity, and lasting personal growth, tailored to your pace.'),
  showFocusSection: boolean('show_focus_section').notNull().default(true),
  showTreatmentSection: boolean('show_treatment_section').notNull().default(true),
  showExpertiseSection: boolean('show_expertise_section').notNull().default(true),
  showGallerySection: boolean('show_gallery_section').notNull().default(true),
  showFaqSection: boolean('show_faq_section').notNull().default(true),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const servicesRelations = relations(services, ({ many }) => ({
  appointments: many(appointments),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  service: one(services, {
    fields: [appointments.serviceId],
    references: [services.id],
  }),
}));

export type Service = typeof services.$inferSelect;
export type NewService = typeof services.$inferInsert;
export type AvailabilitySlot = typeof availabilitySlots.$inferSelect;
export type NewAvailabilitySlot = typeof availabilitySlots.$inferInsert;
export type Appointment = typeof appointments.$inferSelect;
export type NewAppointment = typeof appointments.$inferInsert;
export type Inquiry = typeof inquiries.$inferSelect;
export type NewInquiry = typeof inquiries.$inferInsert;
export type AdminUser = typeof adminUsers.$inferSelect;
export type SiteSetting = typeof siteSettings.$inferSelect;
export type NewSiteSetting = typeof siteSettings.$inferInsert;
