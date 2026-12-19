import { Resend } from 'resend';
import { getPracticeConfig } from './config';
import { generateSessionIcs } from './ics';
import { formatDateDisplay, formatTime12Hour } from './scheduling';

export interface AppointmentEmailContext {
  appointmentId: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceTitle: string;
  durationMinutes: number;
  appointmentDate: string;
  startTime: string;
  sessionType: 'in_person' | 'telehealth';
  meetingLink?: string | null;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
}

export interface EmailSendResult {
  sent: boolean;
  id?: string;
  error?: string;
}

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.startsWith('re_xxx')) {
    return null;
  }
  return new Resend(apiKey);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  const config = getPracticeConfig();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F5F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2C3531;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:16px;border:1px solid #E6E1D6;overflow:hidden;">
          <tr>
            <td style="background-color:#3D5A4C;padding:24px 32px;">
              <p style="margin:0;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:#D6E2DC;">${escapeHtml(config.practiceName)}</p>
              <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;color:#FFFFFF;">${escapeHtml(title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;line-height:1.6;font-size:15px;color:#37413D;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#FAF8F4;padding:20px 32px;border-top:1px solid #ECE7DD;font-size:12px;color:#6E7772;">
              <p style="margin:0;">${escapeHtml(config.practiceName)} &bull; ${escapeHtml(config.counselorName)}</p>
              <p style="margin:4px 0 0;">${escapeHtml(config.practiceAddress)}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderSessionDetailsCard(ctx: AppointmentEmailContext): string {
  const config = getPracticeConfig();
  const formattedDate = formatDateDisplay(ctx.appointmentDate);
  const formattedTime = formatTime12Hour(ctx.startTime);
  const isTelehealth = ctx.sessionType === 'telehealth';
  const resolvedLink = ctx.meetingLink?.trim() || config.defaultTelehealthUrl;

  const formatLabel = isTelehealth
    ? 'Online Telehealth Video'
    : 'In-Person at Clinic';

  const locationHtml = isTelehealth
    ? `<p style="margin:12px 0 0;"><strong>Video Room:</strong> <a href="${escapeHtml(resolvedLink)}" style="color:#3D5A4C;">${escapeHtml(resolvedLink)}</a></p>`
    : `<p style="margin:12px 0 0;"><strong>Clinic Address:</strong> ${escapeHtml(config.practiceAddress)}</p>`;

  return `
    <div style="background-color:#F7F5F0;border:1px solid #E6E1D6;border-radius:12px;padding:20px;margin:20px 0;">
      <p style="margin:0;"><strong>Service:</strong> ${escapeHtml(ctx.serviceTitle)} (${ctx.durationMinutes} min)</p>
      <p style="margin:8px 0 0;"><strong>Date:</strong> ${escapeHtml(formattedDate)}</p>
      <p style="margin:8px 0 0;"><strong>Time:</strong> ${escapeHtml(formattedTime)}</p>
      <p style="margin:8px 0 0;"><strong>Session Format:</strong> ${escapeHtml(formatLabel)}</p>
      ${locationHtml}
    </div>
  `;
}

async function sendEmailSafe(params: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType?: string;
  }>;
}): Promise<EmailSendResult> {
  const resend = getResendClient();
  const config = getPracticeConfig();

  if (!resend) {
    console.warn(
      `[Resend skipped - RESEND_API_KEY not configured] To: ${params.to} | Subject: ${params.subject}`
    );
    return { sent: false, error: 'RESEND_API_KEY not configured' };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: config.resendFromEmail,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      replyTo: params.replyTo,
      attachments: params.attachments,
    });

    if (error) {
      console.error('Resend API error:', error);
      return { sent: false, error: error.message };
    }

    return { sent: true, id: data?.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown email error';
    console.error('Failed to send email via Resend:', message);
    return { sent: false, error: message };
  }
}

export async function sendBookingReceivedEmails(ctx: AppointmentEmailContext): Promise<{
  clientEmail: EmailSendResult;
  counselorEmail: EmailSendResult;
}> {
  const config = getPracticeConfig();
  const ics = generateSessionIcs({
    ...ctx,
    method: 'REQUEST',
    status: 'pending',
  });

  const clientHtml = wrapEmailLayout(
    'Booking Request Received',
    `
      <p>Dear ${escapeHtml(ctx.clientName)},</p>
      <p>Thank you for requesting a session with ${escapeHtml(config.counselorName)}. Your request is currently <strong>pending confirmation</strong>, and a tentative calendar hold has been attached.</p>
      ${renderSessionDetailsCard(ctx)}
      <p>You will receive a confirmation email with final session details shortly.</p>
      <p style="margin-top:24px;">Warmly,<br/>${escapeHtml(config.counselorName)}</p>
    `
  );

  const counselorHtml = wrapEmailLayout(
    'New Appointment Request',
    `
      <p>A new appointment request has been submitted and is awaiting your review.</p>
      <div style="background-color:#F7F5F0;border:1px solid #E6E1D6;border-radius:12px;padding:16px;margin:16px 0;">
        <p style="margin:0;"><strong>Client:</strong> ${escapeHtml(ctx.clientName)}</p>
        <p style="margin:6px 0 0;"><strong>Email:</strong> ${escapeHtml(ctx.clientEmail)}</p>
        <p style="margin:6px 0 0;"><strong>Phone:</strong> ${escapeHtml(ctx.clientPhone)}</p>
      </div>
      ${renderSessionDetailsCard(ctx)}
      <p style="margin-top:20px;">
        <a href="${escapeHtml(config.appUrl)}/admin/appointments" style="display:inline-block;background-color:#3D5A4C;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">
          Review in Admin Dashboard
        </a>
      </p>
    `
  );

  const [clientEmail, counselorEmail] = await Promise.all([
    sendEmailSafe({
      to: ctx.clientEmail,
      subject: `Booking Request Received: ${ctx.serviceTitle} (${formatDateDisplay(ctx.appointmentDate)})`,
      html: clientHtml,
      replyTo: config.counselorEmail,
      attachments: [
        {
          filename: ics.filename,
          content: Buffer.from(ics.content, 'utf-8'),
          contentType: 'text/calendar; method=REQUEST',
        },
      ],
    }),
    sendEmailSafe({
      to: config.counselorEmail,
      subject: `New Booking Request: ${ctx.clientName} — ${formatDateDisplay(ctx.appointmentDate)}`,
      html: counselorHtml,
      replyTo: ctx.clientEmail,
    }),
  ]);

  return { clientEmail, counselorEmail };
}

export async function sendAppointmentConfirmedEmail(
  ctx: AppointmentEmailContext
): Promise<EmailSendResult> {
  const config = getPracticeConfig();
  const isTelehealth = ctx.sessionType === 'telehealth';
  const resolvedLink = ctx.meetingLink?.trim() || config.defaultTelehealthUrl;

  const ics = generateSessionIcs({
    ...ctx,
    meetingLink: resolvedLink,
    method: 'REQUEST',
    status: 'confirmed',
  });

  const actionBlock = isTelehealth
    ? `
      <p style="margin:20px 0;">
        <a href="${escapeHtml(resolvedLink)}" style="display:inline-block;background-color:#3D5A4C;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">
          Join Telehealth Video Session
        </a>
      </p>
      <p style="font-size:13px;color:#5D6762;">Please join 5 minutes early from a quiet, private space.</p>
    `
    : `
      <div style="background-color:#EEF3F0;border-left:4px solid #3D5A4C;padding:14px 16px;border-radius:6px;margin:16px 0;">
        <p style="margin:0;font-weight:600;color:#2C3531;">Clinic Arrival Instructions</p>
        <p style="margin:6px 0 0;font-size:14px;">Please arrive 10 minutes before your session at ${escapeHtml(config.practiceAddress)}. Check in at the reception desk upon arrival.</p>
      </div>
    `;

  const html = wrapEmailLayout(
    'Your Counseling Session Is Confirmed',
    `
      <p>Dear ${escapeHtml(ctx.clientName)},</p>
      <p>Your upcoming appointment with ${escapeHtml(config.counselorName)} is <strong>confirmed</strong>. A calendar invitation (<code>${ics.filename}</code>) is attached to this email.</p>
      ${renderSessionDetailsCard({ ...ctx, meetingLink: resolvedLink })}
      ${actionBlock}
      <p style="margin-top:24px;">If you need to reschedule or have any questions prior to our session, simply reply to this email.</p>
      <p>Warmly,<br/>${escapeHtml(config.counselorName)}</p>
    `
  );

  return sendEmailSafe({
    to: ctx.clientEmail,
    subject: `Session Confirmed: ${ctx.serviceTitle} on ${formatDateDisplay(ctx.appointmentDate)}`,
    html,
    replyTo: config.counselorEmail,
    attachments: [
      {
        filename: ics.filename,
        content: Buffer.from(ics.content, 'utf-8'),
        contentType: 'text/calendar; method=REQUEST',
      },
    ],
  });
}

export async function sendAppointmentCancelledEmail(
  ctx: AppointmentEmailContext
): Promise<EmailSendResult> {
  const config = getPracticeConfig();
  const ics = generateSessionIcs({
    ...ctx,
    method: 'CANCEL',
    status: 'cancelled',
  });

  const html = wrapEmailLayout(
    'Appointment Cancellation Notice',
    `
      <p>Dear ${escapeHtml(ctx.clientName)},</p>
      <p>This message confirms that your scheduled appointment below has been <strong>cancelled</strong>. A calendar cancellation update is attached to remove this event from your calendar.</p>
      ${renderSessionDetailsCard(ctx)}
      <p>If you would like to schedule a new time, you may book online anytime at <a href="${escapeHtml(config.appUrl)}/book" style="color:#3D5A4C;">our booking page</a> or reply directly to this message.</p>
      <p style="margin-top:24px;">Warmly,<br/>${escapeHtml(config.counselorName)}</p>
    `
  );

  return sendEmailSafe({
    to: ctx.clientEmail,
    subject: `Session Cancelled: ${ctx.serviceTitle} (${formatDateDisplay(ctx.appointmentDate)})`,
    html,
    replyTo: config.counselorEmail,
    attachments: [
      {
        filename: ics.filename,
        content: Buffer.from(ics.content, 'utf-8'),
        contentType: 'text/calendar; method=CANCEL',
      },
    ],
  });
}

export async function sendAppointmentReminderEmail(
  ctx: AppointmentEmailContext
): Promise<EmailSendResult> {
  const config = getPracticeConfig();
  const isTelehealth = ctx.sessionType === 'telehealth';
  const resolvedLink = ctx.meetingLink?.trim() || config.defaultTelehealthUrl;

  const joinSection = isTelehealth
    ? `
      <p style="margin:20px 0;">
        <a href="${escapeHtml(resolvedLink)}" style="display:inline-block;background-color:#3D5A4C;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">
          Join Video Session
        </a>
      </p>
    `
    : `
      <p style="font-size:14px;color:#37413D;">We look forward to welcoming you at <strong>${escapeHtml(config.practiceAddress)}</strong>. Please plan to arrive 10 minutes early.</p>
    `;

  const html = wrapEmailLayout(
    'Reminder: Upcoming Counseling Session',
    `
      <p>Dear ${escapeHtml(ctx.clientName)},</p>
      <p>This is a gentle reminder about your upcoming confirmed session with ${escapeHtml(config.counselorName)} within the next 24 hours.</p>
      ${renderSessionDetailsCard({ ...ctx, meetingLink: resolvedLink })}
      ${joinSection}
      <p style="margin-top:24px;">Warmly,<br/>${escapeHtml(config.counselorName)}</p>
    `
  );

  return sendEmailSafe({
    to: ctx.clientEmail,
    subject: `Reminder: ${ctx.serviceTitle} tomorrow at ${formatTime12Hour(ctx.startTime)}`,
    html,
    replyTo: config.counselorEmail,
  });
}

export async function sendInquiryNotificationEmail(inquiry: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<EmailSendResult> {
  const config = getPracticeConfig();

  const html = wrapEmailLayout(
    'New Confidential Client Inquiry',
    `
      <p>You have received a new inquiry from your practice contact page.</p>
      <div style="background-color:#F7F5F0;border:1px solid #E6E1D6;border-radius:12px;padding:18px;margin:18px 0;">
        <p style="margin:0;"><strong>From:</strong> ${escapeHtml(inquiry.name)} (${escapeHtml(inquiry.email)})</p>
        <p style="margin:8px 0 0;"><strong>Subject:</strong> ${escapeHtml(inquiry.subject)}</p>
      </div>
      <div style="background-color:#FFFFFF;border:1px solid #E6E1D6;border-radius:12px;padding:18px;white-space:pre-wrap;">${escapeHtml(inquiry.message)}</div>
      <p style="margin-top:20px;">
        <a href="${escapeHtml(config.appUrl)}/admin/inquiries" style="display:inline-block;background-color:#3D5A4C;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">
          View in Admin Dashboard
        </a>
      </p>
    `
  );

  return sendEmailSafe({
    to: config.counselorEmail,
    subject: `New Practice Inquiry: ${inquiry.subject}`,
    html,
    replyTo: inquiry.email,
  });
}
