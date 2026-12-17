const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if ([4, 6, 9, 11].includes(month)) {
    return 30;
  }
  return 31;
}

export function formatCalendarDateParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function isValidDateString(dateStr: string): boolean {
  const match = DATE_REGEX.exec(dateStr);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1900 || year > 2100) {
    return false;
  }
  if (month < 1 || month > 12) {
    return false;
  }
  const maxDay = getDaysInMonth(year, month);
  return day >= 1 && day <= maxDay;
}

export function parseCalendarDateToUtc(dateStr: string): Date {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid calendar date: ${dateStr}`);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatUtcDateToString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getTodayDateString(timeZone = 'Asia/Kolkata', now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

export function isFutureDateString(
  dateStr: string,
  timeZone = 'Asia/Kolkata',
  now: Date = new Date(),
): boolean {
  const today = getTodayDateString(timeZone, now);
  return dateStr > today;
}

export function getPreviousMonthYear(year: number, month: number): { year: number; month: number } {
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}

export interface DateRange {
  startDate: string;
  endDate: string;
}

export function getDailyRange(selectedDate: string): DateRange {
  if (!isValidDateString(selectedDate)) {
    throw new Error(`Invalid calendar date: ${selectedDate}`);
  }
  return {
    startDate: selectedDate,
    endDate: selectedDate,
  };
}

export function getMonthToDateRange(selectedDate: string): DateRange {
  if (!isValidDateString(selectedDate)) {
    throw new Error(`Invalid calendar date: ${selectedDate}`);
  }
  const [year, month] = selectedDate.split('-').map(Number);
  return {
    startDate: formatCalendarDateParts(year, month, 1),
    endDate: selectedDate,
  };
}

export function getPreviousMonthRange(selectedDate: string): DateRange {
  if (!isValidDateString(selectedDate)) {
    throw new Error(`Invalid calendar date: ${selectedDate}`);
  }
  const [year, month] = selectedDate.split('-').map(Number);
  const prev = getPreviousMonthYear(year, month);
  const lastDay = getDaysInMonth(prev.year, prev.month);
  return {
    startDate: formatCalendarDateParts(prev.year, prev.month, 1),
    endDate: formatCalendarDateParts(prev.year, prev.month, lastDay),
  };
}
