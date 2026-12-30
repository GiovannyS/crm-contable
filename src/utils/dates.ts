import type { ObligationStatus, TrafficLightInfo } from '../types/domain';

const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MONTHS_SHORT_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Parsea YYYY-MM-DD como fecha local para evitar desfases por zona horaria. */
export function parseLocalDate(isoDate: string): Date {
  const parts = isoDate.split('-').map(Number);
  const year = parts[0] || 1970;
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;
  return new Date(year, month, day);
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function getPreviousPeriod(): string {
  const now = new Date();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${prev.getFullYear()}-${pad2(prev.getMonth() + 1)}`;
}

export function shiftDaysFromToday(days: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return toIsoDate(target);
}

export function getDiffDaysFromToday(isoDate: string): number {
  const today = new Date();
  const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dueLocal = parseLocalDate(isoDate);
  const msPerDay = 86_400_000;
  return Math.round((dueLocal.getTime() - todayLocal.getTime()) / msPerDay);
}

export function getTrafficLight(
  dueDate: string,
  status: ObligationStatus,
): TrafficLightInfo {
  const diffDays = getDiffDaysFromToday(dueDate);

  if (status === 'DECLARADO') {
    return {
      color: 'GREEN',
      label: 'Declarado',
      diffDays,
    };
  }

  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    return {
      color: 'RED',
      label: abs === 1 ? 'Vencido hace 1 día' : `Vencido hace ${abs} días`,
      diffDays,
    };
  }

  if (diffDays === 0) {
    return { color: 'YELLOW', label: 'Vence hoy', diffDays };
  }

  if (diffDays === 1) {
    return { color: 'YELLOW', label: 'Vence mañana', diffDays };
  }

  if (diffDays <= 3) {
    return { color: 'YELLOW', label: `En ${diffDays} días`, diffDays };
  }

  return {
    color: 'GREEN',
    label: `Al día · En ${diffDays} días`,
    diffDays,
  };
}

export function formatDateEs(isoDate: string | null): string {
  if (!isoDate) return '—';
  const date = parseLocalDate(isoDate);
  return `${pad2(date.getDate())} ${MONTHS_SHORT_ES[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatPeriodEs(period: string): string {
  const parts = period.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  if (!year || !month || month < 1 || month > 12) return period;
  return `${MONTHS_ES[month - 1]} ${year}`;
}

export function isDateInCurrentMonth(isoDate: string): boolean {
  return isoDate.startsWith(getCurrentPeriod());
}
