import { getPracticeConfig } from './config';
import { zonedDateTimeToUtc } from './scheduling';

export type CalendarMethod = 'REQUEST' | 'CANCEL';

export interface CalendarInviteInput {
  appointmentId: number;
  clientName: string;
  clientEmail: string;
  serviceTitle: string;
  durationMinutes: number;
  appointmentDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  sessionType: 'in_person' | 'telehealth';
  meetingLink?: string | null;
  method: CalendarMethod;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatUtcIcsTimestamp(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const seconds = String(date.getUTCSeconds()).padStart(2, '0');
  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
}

/**
 * Folds an iCalendar property line to max 75 octets per RFC 5545 Section 3.1.
 */
function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) {
    return line;
  }

  const lines: string[] = [];
  let current = '';
  let maxBytes = 75;

  for (const char of line) {
    const next = current + char;
    if (encoder.encode(next).length > maxBytes) {
      lines.push(current);
      current = ` ${char}`;
      maxBytes = 75;
    } else {
      current = next;
    }
  }

  if (current.length > 0) {
    lines.push(current);
  }

  return lines.join('\r\n');
}

export function generateSessionIcs(input: CalendarInviteInput): {
  filename: string;
  content: string;
  uid: string;
} {
  const config = getPracticeConfig();

  let domain = 'serenehorizon.local';
  try {
    domain = new URL(config.appUrl).hostname || domain;
  } catch {
    // Keep fallback domain if NEXT_PUBLIC_APP_URL is malformed
  }

  const uid = `appointment-${input.appointmentId}@${domain}`;
  const startUtc = zonedDateTimeToUtc(
    input.appointmentDate,
    input.startTime,
    config.practiceTimezone
  );
  const endUtc = new Date(startUtc.getTime() + input.durationMinutes * 60_000);
  const nowUtc = new Date();

  const resolvedTelehealthUrl =
    input.meetingLink?.trim() || config.defaultTelehealthUrl;

  const isTelehealth = input.sessionType === 'telehealth';
  const location = isTelehealth ? resolvedTelehealthUrl : config.practiceAddress;

  const descriptionLines = isTelehealth
    ? [
        `${config.practiceName} — Online Telehealth Video Session`,
        `Service: ${input.serviceTitle} (${input.durationMinutes} min)`,
        `Counselor: ${config.counselorName}`,
        `Client: ${input.clientName}`,
        '',
        `Join Video Session: ${resolvedTelehealthUrl}`,
        '',
        'Please join 5 minutes before your scheduled start time from a quiet, private space with a stable internet connection.',
      ]
    : [
        `${config.practiceName} — In-Person Clinic Session`,
        `Service: ${input.serviceTitle} (${input.durationMinutes} min)`,
        `Counselor: ${config.counselorName}`,
        `Client: ${input.clientName}`,
        '',
        `Clinic Address: ${config.practiceAddress}`,
        '',
        'Arrival Instructions: Please arrive 10 minutes early. Building entry and waiting room directions are posted at the main reception desk.',
      ];

  if (input.method === 'CANCEL') {
    descriptionLines.unshift('THIS SESSION HAS BEEN CANCELLED.', '');
  }

  const icsStatus =
    input.method === 'CANCEL'
      ? 'CANCELLED'
      : input.status === 'confirmed'
        ? 'CONFIRMED'
        : 'TENTATIVE';

  const sequence =
    input.method === 'CANCEL' ? 2 : input.status === 'confirmed' ? 1 : 0;

  const summaryPrefix = input.method === 'CANCEL' ? 'Cancelled: ' : '';
  const summary = `${summaryPrefix}${input.serviceTitle} with ${config.counselorName}`;

  const rawLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${escapeIcsText(config.practiceName)}//Counseling Scheduler//EN`,
    'CALSCALE:GREGORIAN',
    `METHOD:${input.method}`,
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `SEQUENCE:${sequence}`,
    `DTSTAMP:${formatUtcIcsTimestamp(nowUtc)}`,
    `DTSTART:${formatUtcIcsTimestamp(startUtc)}`,
    `DTEND:${formatUtcIcsTimestamp(endUtc)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    `STATUS:${icsStatus}`,
    `ORGANIZER;CN=${escapeIcsText(config.counselorName)}:mailto:${config.counselorEmail}`,
    `ATTENDEE;CN=${escapeIcsText(input.clientName)};ROLE=REQ-PARTICIPANT;PARTSTAT=${
      input.method === 'CANCEL' ? 'DECLINED' : 'ACCEPTED'
    }:mailto:${input.clientEmail}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const content = `${rawLines.map(foldIcsLine).join('\r\n')}\r\n`;

  return {
    filename:
      input.method === 'CANCEL' ? 'session-cancelled.ics' : 'session-invite.ics',
    content,
    uid,
  };
}
