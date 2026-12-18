// Hosts opt in to personal departure times with a schedule category.
export type OutboundTicket = {
  flight_time?: string | null;
  flight_date?: string | null;
  origin?: string | null;
} | null | undefined;

const isFlightItem = (item: { category?: string | null }): boolean => item?.category === 'outbound_transfer';

// Convert "11:00 AM" / "8:30 PM" / "11:00" to 24h "HH:MM"
const normalizeTime = (raw?: string | null): string | null => {
  if (!raw) return null;
  const trimmed = raw.trim();
  const ampm = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)$/);
  if (ampm) {
    let h = parseInt(ampm[1], 10);
    const m = ampm[2];
    const period = ampm[3].toUpperCase();
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  const m24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) return `${String(parseInt(m24[1], 10)).padStart(2, '0')}:${m24[2]}`;
  return null;
};

const formatDescAr = (time24: string): string => {
  const [hh, mm] = time24.split(':').map(n => parseInt(n, 10));
  const period = hh >= 12 ? 'مساءً' : 'صباحًا';
  const display = hh % 12 || 12;
  return `موعد الانطلاق ${display}:${String(mm).padStart(2, '0')} ${period}`;
};

const formatDescEn = (time24: string): string => {
  const [hh, mm] = time24.split(':').map(n => parseInt(n, 10));
  const period = hh >= 12 ? 'PM' : 'AM';
  const display = hh % 12 || 12;
  return `Departure at ${display}:${String(mm).padStart(2, '0')} ${period}`;
};

export function personalizeFlightItem<T extends Record<string, any>>(
  item: T,
  outbound: OutboundTicket,
): T {
  if (!isFlightItem(item)) return item;
  const newTime = normalizeTime(outbound?.flight_time);
  if (!newTime) return item;
  return {
    ...item,
    time: newTime,
    desc_ar: formatDescAr(newTime),
    desc_en: formatDescEn(newTime),
  };
}

export function personalizeFlightItems<T extends Record<string, any>>(
  items: T[] | null | undefined,
  outbound: OutboundTicket,
): T[] {
  if (!items) return [];
  return items.map(i => personalizeFlightItem(i, outbound));
}
