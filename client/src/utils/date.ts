export const DEFAULT_APP_TIMEZONE = 'Asia/Kolkata';

export function getTodayDateString(
  timeZone: string = DEFAULT_APP_TIMEZONE,
  now: Date = new Date(),
): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}

export function isFutureDateString(
  dateStr: string,
  timeZone: string = DEFAULT_APP_TIMEZONE,
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  return dateStr > getTodayDateString(timeZone);
}

export function shiftDateString(dateStr: string, deltaDays: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return utc.toISOString().slice(0, 10);
}

export function formatLongDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(utc);
}

export function formatMediumDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(utc);
}

export function formatChartDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  }).format(utc);
}

export function formatDateRange(startDate: string, endDate: string): string {
  if (startDate === endDate) {
    return formatLongDate(startDate);
  }
  const [sYear, sMonth, sDay] = startDate.split('-').map(Number);
  const [eYear, eMonth, eDay] = endDate.split('-').map(Number);
  const startUtc = new Date(Date.UTC(sYear, sMonth - 1, sDay));
  const endUtc = new Date(Date.UTC(eYear, eMonth - 1, eDay));

  if (sYear === eYear && sMonth === eMonth) {
    const monthName = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
    }).format(startUtc);
    return `${monthName} ${sDay}–${eDay}, ${sYear}`;
  }

  return `${formatMediumDate(startDate)} – ${formatMediumDate(endDate)}`;
}

export function getGreetingPrefix(timeZone: string = DEFAULT_APP_TIMEZONE): string {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      hour12: false,
    }).format(new Date());
    const hour = Number(hourStr);
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  } catch {
    return 'Welcome back';
  }
}
