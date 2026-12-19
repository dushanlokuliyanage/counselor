import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { zValidator } from '@hono/zod-validator';
import bcrypt from 'bcryptjs';
import { timingSafeEqual } from 'node:crypto';
import { and, asc, desc, eq, gte, ne } from 'drizzle-orm';
import { db } from '@/db';
import { revalidatePath } from 'next/cache';
import {
  adminUsers,
  appointments,
  availabilitySlots,
  inquiries,
  services,
  siteSettings,
} from '@/db/schema';
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  signSessionToken,
  verifySessionToken,
  type AdminSessionPayload,
} from '@/lib/auth';
import { getPracticeConfig } from '@/lib/config';
import {
  sendAppointmentCancelledEmail,
  sendAppointmentConfirmedEmail,
  sendAppointmentReminderEmail,
  sendBookingReceivedEmails,
  sendInquiryNotificationEmail,
} from '@/lib/email';
import {
  computeAvailableTimeSlots,
  getDayOfWeekFromDateString,
  getTodayDateString,
  resolveSafeTimeZone,
  zonedDateTimeToUtc,
} from '@/lib/scheduling';
import {
  checkRateLimit,
  rateLimitMiddleware,
  resetRateLimitKey,
} from '@/lib/rate-limit';
import { getSiteSettingsSafe } from '@/lib/site-settings';
import {
  appointmentStatusSchema,
  availabilityQuerySchema,
  availabilitySlotSchema,
  bulkAvailabilitySchema,
  createAppointmentSchema,
  createInquirySchema,
  loginSchema,
  markInquiryReadSchema,
  servicePatchSchema,
  servicePayloadSchema,
  sessionTypeSchema,
  siteSettingsSchema,
  updateAppointmentAdminSchema,
} from '@/lib/validators';
import { z } from 'zod';

type Variables = {
  admin: AdminSessionPayload;
};

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKcEe.9/2G8uS4dQ3vN6k9l/m7R0vX8vB1n7S';

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

function isAllowedOrigin(origin: string, requestHeaders: Headers): boolean {
  try {
    const originUrl = new URL(origin);
    const reqHost =
      requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host') ?? '';
    if (reqHost && originUrl.host === reqHost) {
      return true;
    }
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (appUrl) {
      const configuredUrl = new URL(appUrl);
      if (originUrl.origin === configuredUrl.origin) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

const adminAppointmentsQuerySchema = z.object({
  status: appointmentStatusSchema.optional(),
  sessionType: sessionTypeSchema.optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const app = new Hono<{ Variables: Variables }>()
  .basePath('/api')

  // Global security headers, payload size guard, and CSRF Origin check
  .use('*', async (c, next) => {
    c.header('X-Content-Type-Options', 'nosniff');

    const method = c.req.method.toUpperCase();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const origin = c.req.header('origin');
      if (origin && !isAllowedOrigin(origin, c.req.raw.headers)) {
        return c.json({ error: 'Forbidden: invalid request origin.' }, 403);
      }
    }

    await next();
  })

  .use(
    '*',
    bodyLimit({
      maxSize: 64 * 1024,
      onError: (c) => c.json({ error: 'Request payload is too large.' }, 413),
    })
  )

  // Public & endpoint-specific rate limits
  .use(
    '/services',
    rateLimitMiddleware({
      keyPrefix: 'public-services',
      limit: 60,
      windowMs: 60_000,
    })
  )
  .use(
    '/availability',
    rateLimitMiddleware({
      keyPrefix: 'public-availability',
      limit: 60,
      windowMs: 60_000,
    })
  )
  .use(
    '/appointments',
    rateLimitMiddleware({
      keyPrefix: 'public-appointments',
      limit: 10,
      windowMs: 15 * 60_000,
      message: 'Too many booking requests. Please wait a few minutes and try again.',
    })
  )
  .use(
    '/inquiries',
    rateLimitMiddleware({
      keyPrefix: 'public-inquiries',
      limit: 5,
      windowMs: 10 * 60_000,
      message: 'Too many messages sent. Please wait a few minutes before sending another.',
    })
  )
  .use(
    '/auth/login',
    rateLimitMiddleware({
      keyPrefix: 'auth-login-ip',
      limit: 5,
      windowMs: 15 * 60_000,
      message: 'Too many login attempts. Please wait 15 minutes before trying again.',
    })
  )
  .use('/auth/*', async (c, next) => {
    c.header('Cache-Control', 'no-store');
    await next();
  })
  .use(
    '/auth/me',
    rateLimitMiddleware({
      keyPrefix: 'auth-me',
      limit: 30,
      windowMs: 60_000,
    })
  )
  .use(
    '/cron/*',
    rateLimitMiddleware({
      keyPrefix: 'cron-reminders',
      limit: 10,
      windowMs: 60_000,
    })
  )

  // Health check
  .get('/health', (c) => {
    return c.json({ ok: true, timestamp: new Date().toISOString() });
  })

  // ==================== PUBLIC ENDPOINTS ====================

  .get('/services', async (c) => {
    const activeServices = await db
      .select()
      .from(services)
      .where(eq(services.isActive, true))
      .orderBy(asc(services.id));

    return c.json({ services: activeServices });
  })

  .get('/availability', zValidator('query', availabilityQuerySchema), async (c) => {
    const { date, serviceId } = c.req.valid('query');
    const config = getPracticeConfig();
    const todayStr = getTodayDateString(config.practiceTimezone);

    if (date < todayStr) {
      return c.json({ date, serviceId, slots: [] as string[] });
    }

    const [service] = await db
      .select()
      .from(services)
      .where(and(eq(services.id, serviceId), eq(services.isActive, true)))
      .limit(1);

    if (!service) {
      return c.json({ error: 'Selected service was not found or is inactive.' }, 404);
    }

    const dayOfWeek = getDayOfWeekFromDateString(date);

    const openWindows = await db
      .select({
        startTime: availabilitySlots.startTime,
        endTime: availabilitySlots.endTime,
      })
      .from(availabilitySlots)
      .where(
        and(
          eq(availabilitySlots.dayOfWeek, dayOfWeek),
          eq(availabilitySlots.isAvailable, true)
        )
      );

    if (openWindows.length === 0) {
      return c.json({ date, serviceId, slots: [] as string[] });
    }

    const existingBookings = await db
      .select({
        startTime: appointments.startTime,
        durationMinutes: services.durationMinutes,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(
        and(
          eq(appointments.appointmentDate, date),
          ne(appointments.status, 'cancelled')
        )
      );

    let minStartMinutes = 0;
    if (date === todayStr) {
      const nowFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: resolveSafeTimeZone(config.practiceTimezone),
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const parts = nowFormatter.formatToParts(new Date());
      const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
      const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
      minStartMinutes = h * 60 + m + 60; // Require at least 60 minutes advance notice today
    }

    const slots = computeAvailableTimeSlots({
      windows: openWindows,
      booked: existingBookings,
      serviceDurationMinutes: service.durationMinutes,
      stepMinutes: 30,
      minStartMinutes,
    });

    return c.json({ date, serviceId, slots });
  })

  .post('/appointments', zValidator('json', createAppointmentSchema), async (c) => {
    const body = c.req.valid('json');
    const config = getPracticeConfig();
    const todayStr = getTodayDateString(config.practiceTimezone);

    if (body.appointmentDate < todayStr) {
      return c.json({ error: 'Cannot book an appointment in the past.' }, 400);
    }

    const [service] = await db
      .select()
      .from(services)
      .where(and(eq(services.id, body.serviceId), eq(services.isActive, true)))
      .limit(1);

    if (!service) {
      return c.json({ error: 'Selected service does not exist or is inactive.' }, 404);
    }

    if (body.sessionType === 'in_person' && !service.allowsInPerson) {
      return c.json(
        { error: 'This service does not support in-person sessions.' },
        400
      );
    }

    if (body.sessionType === 'telehealth' && !service.allowsTelehealth) {
      return c.json(
        { error: 'This service does not support telehealth sessions.' },
        400
      );
    }

    const dayOfWeek = getDayOfWeekFromDateString(body.appointmentDate);
    const openWindows = await db
      .select({
        startTime: availabilitySlots.startTime,
        endTime: availabilitySlots.endTime,
      })
      .from(availabilitySlots)
      .where(
        and(
          eq(availabilitySlots.dayOfWeek, dayOfWeek),
          eq(availabilitySlots.isAvailable, true)
        )
      );

    const existingBookings = await db
      .select({
        startTime: appointments.startTime,
        durationMinutes: services.durationMinutes,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(
        and(
          eq(appointments.appointmentDate, body.appointmentDate),
          ne(appointments.status, 'cancelled')
        )
      );

    const availableSlots = computeAvailableTimeSlots({
      windows: openWindows,
      booked: existingBookings,
      serviceDurationMinutes: service.durationMinutes,
      stepMinutes: 30,
    });

    if (!availableSlots.includes(body.startTime)) {
      return c.json(
        { error: 'Selected time slot is no longer available. Please choose another time.' },
        409
      );
    }

    const meetingLink =
      body.sessionType === 'telehealth' ? config.defaultTelehealthUrl : null;

    const [created] = await db
      .insert(appointments)
      .values({
        clientName: body.clientName,
        clientEmail: body.clientEmail.toLowerCase(),
        clientPhone: body.clientPhone,
        serviceId: service.id,
        sessionType: body.sessionType,
        meetingLink,
        appointmentDate: body.appointmentDate,
        startTime: body.startTime,
        status: 'pending',
        reminderSent: false,
        privateNotes: '',
      })
      .returning();

    const emailResults = await sendBookingReceivedEmails({
      appointmentId: created.id,
      clientName: created.clientName,
      clientEmail: created.clientEmail,
      clientPhone: created.clientPhone,
      serviceTitle: service.title,
      durationMinutes: service.durationMinutes,
      appointmentDate: created.appointmentDate,
      startTime: created.startTime,
      sessionType: created.sessionType,
      meetingLink: created.meetingLink,
      status: created.status,
    });

    return c.json(
      {
        appointment: created,
        serviceTitle: service.title,
        durationMinutes: service.durationMinutes,
        emailNotifications: emailResults,
      },
      201
    );
  })

  .post(
    '/inquiries',
    zValidator('json', createInquirySchema, (result, c) => {
      if (!result.success) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of result.error.issues) {
          const field = String(issue.path[0] ?? 'form');
          if (!fieldErrors[field]) {
            fieldErrors[field] = issue.message;
          }
        }
        const firstMsg =
          result.error.issues[0]?.message ?? 'Please check the highlighted fields.';
        return c.json({ error: firstMsg, fieldErrors }, 400);
      }
    }),
    async (c) => {
    const body = c.req.valid('json');

    const [created] = await db
      .insert(inquiries)
      .values({
        name: body.name,
        email: body.email.toLowerCase(),
        subject: body.subject,
        message: body.message,
        isRead: false,
      })
      .returning();

    const emailResult = await sendInquiryNotificationEmail({
      name: created.name,
      email: created.email,
      subject: created.subject,
      message: created.message,
    });

    return c.json({ inquiry: created, emailNotification: emailResult }, 201);
  })

  // ==================== AUTH ENDPOINTS ====================

  .post('/auth/login', zValidator('json', loginSchema), async (c) => {
    const { email, password } = c.req.valid('json');
    const normalizedEmail = email.toLowerCase();
    const emailLockKey = `auth-login-email:${normalizedEmail}`;

    const [admin] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, normalizedEmail))
      .limit(1);

    const passwordValid = admin
      ? await bcrypt.compare(password, admin.passwordHash)
      : await bcrypt.compare(password, DUMMY_BCRYPT_HASH).then(() => false);

    if (!admin || !passwordValid) {
      const emailLimit = checkRateLimit(emailLockKey, 5, 15 * 60_000);
      if (!emailLimit.allowed) {
        c.header('Retry-After', String(emailLimit.retryAfterSeconds));
        return c.json(
          {
            error: 'Too many failed login attempts. Please wait 15 minutes.',
            retryAfterSeconds: emailLimit.retryAfterSeconds,
          },
          429
        );
      }
      return c.json({ error: 'Invalid email or password.' }, 401);
    }

    resetRateLimitKey(emailLockKey);

    const token = await signSessionToken({
      sub: String(admin.id),
      email: admin.email,
      role: admin.role,
    });

    setCookie(c, SESSION_COOKIE_NAME, token, getSessionCookieOptions());

    return c.json({
      user: {
        id: admin.id,
        email: admin.email,
        role: admin.role,
      },
    });
  })

  .post('/auth/logout', (c) => {
    deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
    return c.json({ ok: true });
  })

  .get('/auth/me', async (c) => {
    const token = getCookie(c, SESSION_COOKIE_NAME);
    if (!token) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    const session = await verifySessionToken(token);
    if (!session) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    return c.json({ user: session });
  })

  // ==================== CRON REMINDER ENDPOINT ====================

  .get('/cron/reminders', async (c) => {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      return c.json({ error: 'CRON_SECRET is not configured on the server.' }, 500);
    }

    const authHeader = c.req.header('authorization') ?? '';
    const expectedHeader = `Bearer ${cronSecret}`;
    if (!safeStringEqual(authHeader, expectedHeader)) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const config = getPracticeConfig();
    const now = new Date();
    const windowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const todayStr = getTodayDateString(config.practiceTimezone);

    const candidateAppointments = await db
      .select({
        appointment: appointments,
        serviceTitle: services.title,
        durationMinutes: services.durationMinutes,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(
        and(
          eq(appointments.status, 'confirmed'),
          eq(appointments.reminderSent, false),
          gte(appointments.appointmentDate, todayStr)
        )
      );

    let processed = 0;
    let sentCount = 0;
    const failedIds: number[] = [];

    for (const row of candidateAppointments) {
      const { appointment, serviceTitle, durationMinutes } = row;
      const startUtc = zonedDateTimeToUtc(
        appointment.appointmentDate,
        appointment.startTime,
        config.practiceTimezone
      );

      if (startUtc > now && startUtc <= windowEnd) {
        processed += 1;
        const emailResult = await sendAppointmentReminderEmail({
          appointmentId: appointment.id,
          clientName: appointment.clientName,
          clientEmail: appointment.clientEmail,
          clientPhone: appointment.clientPhone,
          serviceTitle,
          durationMinutes,
          appointmentDate: appointment.appointmentDate,
          startTime: appointment.startTime,
          sessionType: appointment.sessionType,
          meetingLink: appointment.meetingLink,
          status: appointment.status,
        });

        if (emailResult.sent) {
          await db
            .update(appointments)
            .set({ reminderSent: true })
            .where(eq(appointments.id, appointment.id));
          sentCount += 1;
        } else {
          failedIds.push(appointment.id);
        }
      }
    }

    return c.json({
      ok: true,
      checked: candidateAppointments.length,
      dueWithin24Hours: processed,
      remindersSent: sentCount,
      failedIds,
    });
  })

  // ==================== ADMIN AUTH MIDDLEWARE ====================

  .use(
    '/admin/*',
    rateLimitMiddleware({
      keyPrefix: 'admin-api',
      limit: 120,
      windowMs: 60_000,
    })
  )
  .use('/admin/*', async (c, next) => {
    c.header('Cache-Control', 'no-store');
    const token = getCookie(c, SESSION_COOKIE_NAME);
    if (!token) {
      return c.json({ error: 'Authentication required.' }, 401);
    }
    const session = await verifySessionToken(token);
    if (!session) {
      return c.json({ error: 'Invalid or expired session.' }, 401);
    }
    c.set('admin', session);
    await next();
  })

  // ==================== PROTECTED ADMIN ENDPOINTS ====================

  .get(
    '/admin/appointments',
    zValidator('query', adminAppointmentsQuerySchema),
    async (c) => {
      const { status, sessionType, date } = c.req.valid('query');
      const conditions = [];

      if (status) {
        conditions.push(eq(appointments.status, status));
      }
      if (sessionType) {
        conditions.push(eq(appointments.sessionType, sessionType));
      }
      if (date) {
        conditions.push(eq(appointments.appointmentDate, date));
      }

      const rows = await db
        .select({
          id: appointments.id,
          clientName: appointments.clientName,
          clientEmail: appointments.clientEmail,
          clientPhone: appointments.clientPhone,
          serviceId: appointments.serviceId,
          serviceTitle: services.title,
          serviceDurationMinutes: services.durationMinutes,
          servicePrice: services.price,
          sessionType: appointments.sessionType,
          meetingLink: appointments.meetingLink,
          appointmentDate: appointments.appointmentDate,
          startTime: appointments.startTime,
          status: appointments.status,
          reminderSent: appointments.reminderSent,
          privateNotes: appointments.privateNotes,
          createdAt: appointments.createdAt,
        })
        .from(appointments)
        .innerJoin(services, eq(appointments.serviceId, services.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(appointments.appointmentDate), asc(appointments.startTime));

      return c.json({ appointments: rows });
    }
  )

  .patch(
    '/admin/appointments/:id',
    zValidator('json', updateAppointmentAdminSchema),
    async (c) => {
      const id = Number(c.req.param('id'));
      if (!Number.isInteger(id) || id <= 0) {
        return c.json({ error: 'Invalid appointment ID.' }, 400);
      }

      const body = c.req.valid('json');
      const config = getPracticeConfig();

      const [existingRow] = await db
        .select({
          appointment: appointments,
          serviceTitle: services.title,
          durationMinutes: services.durationMinutes,
        })
        .from(appointments)
        .innerJoin(services, eq(appointments.serviceId, services.id))
        .where(eq(appointments.id, id))
        .limit(1);

      if (!existingRow) {
        return c.json({ error: 'Appointment not found.' }, 404);
      }

      const existing = existingRow.appointment;
      const nextStatus = body.status ?? existing.status;

      let nextMeetingLink = existing.meetingLink;
      if (body.meetingLink !== undefined) {
        nextMeetingLink =
          body.meetingLink === '' || body.meetingLink === null
            ? existing.sessionType === 'telehealth'
              ? config.defaultTelehealthUrl
              : null
            : body.meetingLink;
      }

      const [updated] = await db
        .update(appointments)
        .set({
          status: nextStatus,
          meetingLink: nextMeetingLink,
          privateNotes:
            body.privateNotes !== undefined
              ? body.privateNotes
              : existing.privateNotes,
        })
        .where(eq(appointments.id, id))
        .returning();

      let emailNotification = null;

      if (body.status === 'confirmed' && existing.status !== 'confirmed') {
        emailNotification = await sendAppointmentConfirmedEmail({
          appointmentId: updated.id,
          clientName: updated.clientName,
          clientEmail: updated.clientEmail,
          clientPhone: updated.clientPhone,
          serviceTitle: existingRow.serviceTitle,
          durationMinutes: existingRow.durationMinutes,
          appointmentDate: updated.appointmentDate,
          startTime: updated.startTime,
          sessionType: updated.sessionType,
          meetingLink: updated.meetingLink,
          status: updated.status,
        });
      } else if (body.status === 'cancelled' && existing.status !== 'cancelled') {
        emailNotification = await sendAppointmentCancelledEmail({
          appointmentId: updated.id,
          clientName: updated.clientName,
          clientEmail: updated.clientEmail,
          clientPhone: updated.clientPhone,
          serviceTitle: existingRow.serviceTitle,
          durationMinutes: existingRow.durationMinutes,
          appointmentDate: updated.appointmentDate,
          startTime: updated.startTime,
          sessionType: updated.sessionType,
          meetingLink: updated.meetingLink,
          status: updated.status,
        });
      }

      return c.json({
        appointment: updated,
        emailNotification,
      });
    }
  )

  // Admin Services CRUD
  .get('/admin/services', async (c) => {
    const allServices = await db.select().from(services).orderBy(asc(services.id));
    return c.json({ services: allServices });
  })

  .post('/admin/services', zValidator('json', servicePayloadSchema), async (c) => {
    const body = c.req.valid('json');
    const slug = body.slug || slugifyTitle(body.title);

    const [conflict] = await db
      .select({ id: services.id })
      .from(services)
      .where(eq(services.slug, slug))
      .limit(1);

    if (conflict) {
      return c.json(
        { error: `A service with slug "${slug}" already exists.` },
        409
      );
    }

    const [created] = await db
      .insert(services)
      .values({
        title: body.title,
        slug,
        description: body.description,
        durationMinutes: body.durationMinutes,
        price: body.price,
        allowsInPerson: body.allowsInPerson,
        allowsTelehealth: body.allowsTelehealth,
        isActive: body.isActive,
      })
      .returning();

    return c.json({ service: created }, 201);
  })

  .patch('/admin/services/:id', zValidator('json', servicePatchSchema), async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return c.json({ error: 'Invalid service ID.' }, 400);
    }

    const body = c.req.valid('json');
    const [existing] = await db
      .select()
      .from(services)
      .where(eq(services.id, id))
      .limit(1);

    if (!existing) {
      return c.json({ error: 'Service not found.' }, 404);
    }

    const nextAllowsInPerson = body.allowsInPerson ?? existing.allowsInPerson;
    const nextAllowsTelehealth = body.allowsTelehealth ?? existing.allowsTelehealth;

    if (!nextAllowsInPerson && !nextAllowsTelehealth) {
      return c.json(
        { error: 'Service must allow at least one format (In-Person or Telehealth).' },
        400
      );
    }

    if (body.slug && body.slug !== existing.slug) {
      const [conflict] = await db
        .select({ id: services.id })
        .from(services)
        .where(eq(services.slug, body.slug))
        .limit(1);
      if (conflict) {
        return c.json({ error: `Slug "${body.slug}" is already in use.` }, 409);
      }
    }

    const [updated] = await db
      .update(services)
      .set({
        title: body.title ?? existing.title,
        slug: body.slug ?? existing.slug,
        description: body.description ?? existing.description,
        durationMinutes: body.durationMinutes ?? existing.durationMinutes,
        price: body.price ?? existing.price,
        allowsInPerson: nextAllowsInPerson,
        allowsTelehealth: nextAllowsTelehealth,
        isActive: body.isActive ?? existing.isActive,
      })
      .where(eq(services.id, id))
      .returning();

    return c.json({ service: updated });
  })

  .delete('/admin/services/:id', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return c.json({ error: 'Invalid service ID.' }, 400);
    }

    const [linkedAppointment] = await db
      .select({ id: appointments.id })
      .from(appointments)
      .where(eq(appointments.serviceId, id))
      .limit(1);

    if (linkedAppointment) {
      return c.json(
        {
          error:
            'This service has existing appointments and cannot be deleted. Deactivate it instead.',
        },
        409
      );
    }

    const deleted = await db
      .delete(services)
      .where(eq(services.id, id))
      .returning({ id: services.id });

    if (deleted.length === 0) {
      return c.json({ error: 'Service not found.' }, 404);
    }

    return c.json({ ok: true, id });
  })

  // Admin Availability CRUD
  .get('/admin/availability', async (c) => {
    const slots = await db
      .select()
      .from(availabilitySlots)
      .orderBy(asc(availabilitySlots.dayOfWeek), asc(availabilitySlots.startTime));

    return c.json({ slots });
  })

  .post(
    '/admin/availability',
    zValidator('json', availabilitySlotSchema),
    async (c) => {
      const body = c.req.valid('json');
      const [created] = await db
        .insert(availabilitySlots)
        .values({
          dayOfWeek: body.dayOfWeek,
          startTime: body.startTime,
          endTime: body.endTime,
          isAvailable: body.isAvailable,
        })
        .returning();

      return c.json({ slot: created }, 201);
    }
  )

  .put('/admin/availability', zValidator('json', bulkAvailabilitySchema), async (c) => {
    const { slots } = c.req.valid('json');

    await db.delete(availabilitySlots);

    if (slots.length === 0) {
      return c.json({ slots: [] });
    }

    const inserted = await db
      .insert(availabilitySlots)
      .values(
        slots.map((s) => ({
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
          isAvailable: s.isAvailable,
        }))
      )
      .returning();

    return c.json({ slots: inserted });
  })

  .patch(
    '/admin/availability/:id',
    zValidator('json', availabilitySlotSchema),
    async (c) => {
      const id = Number(c.req.param('id'));
      if (!Number.isInteger(id) || id <= 0) {
        return c.json({ error: 'Invalid availability slot ID.' }, 400);
      }

      const body = c.req.valid('json');
      const [updated] = await db
        .update(availabilitySlots)
        .set({
          dayOfWeek: body.dayOfWeek,
          startTime: body.startTime,
          endTime: body.endTime,
          isAvailable: body.isAvailable,
        })
        .where(eq(availabilitySlots.id, id))
        .returning();

      if (!updated) {
        return c.json({ error: 'Availability slot not found.' }, 404);
      }

      return c.json({ slot: updated });
    }
  )

  .delete('/admin/availability/:id', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return c.json({ error: 'Invalid availability slot ID.' }, 400);
    }

    const deleted = await db
      .delete(availabilitySlots)
      .where(eq(availabilitySlots.id, id))
      .returning({ id: availabilitySlots.id });

    if (deleted.length === 0) {
      return c.json({ error: 'Availability slot not found.' }, 404);
    }

    return c.json({ ok: true, id });
  })

  // Admin Inquiries
  .get('/admin/inquiries', async (c) => {
    const rows = await db
      .select()
      .from(inquiries)
      .orderBy(asc(inquiries.isRead), desc(inquiries.createdAt));

    return c.json({ inquiries: rows });
  })

  .patch(
    '/admin/inquiries/:id/read',
    zValidator('json', markInquiryReadSchema),
    async (c) => {
      const id = Number(c.req.param('id'));
      if (!Number.isInteger(id) || id <= 0) {
        return c.json({ error: 'Invalid inquiry ID.' }, 400);
      }

      const { isRead } = c.req.valid('json');
      const [updated] = await db
        .update(inquiries)
        .set({ isRead })
        .where(eq(inquiries.id, id))
        .returning();

      if (!updated) {
        return c.json({ error: 'Inquiry not found.' }, 404);
      }

      return c.json({ inquiry: updated });
    }
  )

  // Admin Site Settings & Style
  .get('/admin/settings', async (c) => {
    const settings = await getSiteSettingsSafe();
    return c.json({ settings });
  })

  .put('/admin/settings', zValidator('json', siteSettingsSchema), async (c) => {
    const body = c.req.valid('json');

    const [saved] = await db
      .insert(siteSettings)
      .values({
        id: 1,
        ...body,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: siteSettings.id,
        set: {
          ...body,
          updatedAt: new Date(),
        },
      })
      .returning();

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/services');
      revalidatePath('/contact');
    } catch {
      // Ignore if invoked outside Next.js request cache context
    }

    return c.json({ settings: saved });
  });

app.onError((err, c) => {
  console.error('[API Error]', err instanceof Error ? err.message : err);
  return c.json({ error: 'Internal server error.' }, 500);
});

app.notFound((c) => {
  return c.json({ error: 'Not found.' }, 404);
});

export type AppType = typeof app;
export default app;
