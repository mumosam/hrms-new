export function formatDateOnly(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const raw = value instanceof Date ? value.toISOString().slice(0, 10) : String(value).split('T')[0];
  const [year, month, day] = raw.split('-').map(Number);
  if (!year || !month || !day) return raw;
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
