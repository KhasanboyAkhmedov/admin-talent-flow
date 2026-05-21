import clsx, { type ClassValue } from 'clsx';
import { format, formatDistanceToNow, parseISO } from 'date-fns';

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export const formatDate = (value?: string | null) => {
  if (!value) return '—';
  try {
    return format(parseISO(value), 'MMM d, yyyy');
  } catch {
    return '—';
  }
};

export const formatDateTime = (value?: string | null) => {
  if (!value) return '—';
  try {
    return format(parseISO(value), 'MMM d, yyyy HH:mm');
  } catch {
    return '—';
  }
};

export const formatRelative = (value?: string | null) => {
  if (!value) return '—';
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return '—';
  }
};

export const formatPercent = (value: number, fractionDigits = 0) => {
  if (!Number.isFinite(value)) return '—';
  return `${(value * (value <= 1 ? 100 : 1)).toFixed(fractionDigits)}%`;
};

export const formatInteger = (value: number | undefined | null) => {
  if (value === undefined || value === null || !Number.isFinite(value)) return '—';
  return value.toLocaleString();
};

export const initials = (input: string) => {
  return input
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
};

export const clampString = (input: string, maxLen = 80) => {
  if (!input) return '';
  return input.length > maxLen ? `${input.slice(0, maxLen - 1)}…` : input;
};
