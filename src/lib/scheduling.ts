export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function parseTimeToMinutes(time: string): number {
  const [hoursStr, minutesStr] = time.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error(`Invalid time format: ${time}`);
  }
  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatTime12Hour(time24: string): string {
  const totalMinutes = parseTimeToMinutes(time24);
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

export function formatDateDisplay(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utcDate);
}

/**
 * Returns 0 (Sunday) through 6 (Saturday) for a YYYY-MM-DD calendar date.
 */
export function getDayOfWeekFromDateString(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

const TIMEZONE_ALIASES: Record<string, string> = {
  'colombo/sri lanka': 'Asia/Colombo',
  'sri lanka': 'Asia/Colombo',
  colombo: 'Asia/Colombo',
  'asia/colombo': 'Asia/Colombo',
};

export function resolveSafeTimeZone(timeZone?: string | null): string {
  const raw = (timeZone ?? '').trim();
  const candidate = TIMEZONE_ALIASES[raw.toLowerCase()] ?? (raw || 'UTC');
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate });
    return candidate;
  } catch {
    return 'UTC';
  }
}

/**
 * Converts a local date (YYYY-MM-DD) and time (HH:MM) in a given IANA timezone
 * into an exact UTC Date object without external timezone libraries.
 */
export function zonedDateTimeToUtc(
  dateStr: string,
  timeStr: string,
  timeZone: string
): Date {
  const safeZone = resolveSafeTimeZone(timeZone);
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  const approxUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: safeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(approxUtc);
  const getPart = (type: Intl.DateTimeFormatPartTypes): number => {
    const found = parts.find((p) => p.type === type);
    return Number(found?.value ?? 0);
  };

  const tzHour = getPart('hour') === 24 ? 0 : getPart('hour');
  const renderedAsUtc = Date.UTC(
    getPart('year'),
    getPart('month') - 1,
    getPart('day'),
    tzHour,
    getPart('minute'),
    getPart('second')
  );

  const offsetMs = renderedAsUtc - approxUtc.getTime();
  return new Date(Date.UTC(year, month - 1, day, hour, minute, 0) - offsetMs);
}

/**
 * Returns current YYYY-MM-DD in the practice's timezone.
 */
export function getTodayDateString(timeZone: string): string {
  const safeZone = resolveSafeTimeZone(timeZone);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export interface TimeWindow {
  startTime: string;
  endTime: string;
}

export interface BookedInterval {
  startTime: string;
  durationMinutes: number;
}

/**
 * Computes candidate start times (HH:MM) on 30-minute intervals that fit within
 * the counselor's open windows and do not overlap any existing non-cancelled bookings.
 */
export function computeAvailableTimeSlots(params: {
  windows: TimeWindow[];
  booked: BookedInterval[];
  serviceDurationMinutes: number;
  stepMinutes?: number;
  minStartMinutes?: number;
}): string[] {
  const {
    windows,
    booked,
    serviceDurationMinutes,
    stepMinutes = 30,
    minStartMinutes = 0,
  } = params;

  const bookedRanges = booked.map((b) => {
    const start = parseTimeToMinutes(b.startTime);
    return { start, end: start + b.durationMinutes };
  });

  const slots = new Set<string>();

  for (const window of windows) {
    const windowStart = parseTimeToMinutes(window.startTime);
    const windowEnd = parseTimeToMinutes(window.endTime);

    for (
      let candidateStart = windowStart;
      candidateStart + serviceDurationMinutes <= windowEnd;
      candidateStart += stepMinutes
    ) {
      if (candidateStart < minStartMinutes) {
        continue;
      }
      const candidateEnd = candidateStart + serviceDurationMinutes;
      const overlaps = bookedRanges.some(
        (range) => candidateStart < range.end && candidateEnd > range.start
      );
      if (!overlaps) {
        slots.add(formatMinutesToTime(candidateStart));
      }
    }
  }

  return Array.from(slots).sort();
}
