const pad = (n: number): string => String(n).padStart(2, '0');

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function currentMonthIso(): string {
  return todayIso().slice(0, 7);
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function monthLabel(iso: string, withYear = false): string {
  const label = MONTHS[Number(iso.slice(5, 7)) - 1];
  return withYear ? `${label} ${iso.slice(0, 4)}` : label;
}
