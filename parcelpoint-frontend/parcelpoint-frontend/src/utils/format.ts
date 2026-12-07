import type { DeliveryStatus, PaymentStatus, UserRole } from '../types';

const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' });

export const formatNaira = (amount: number): string => naira.format(amount);
export const formatKobo = (kobo: number): string => naira.format(kobo / 100);

// The backend may return naive ISO datetimes (no timezone). They are stored in UTC, so
// treat a missing offset as UTC.
export function parseApiDate(value: string): Date {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(parseApiDate(value));
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium' }).format(parseApiDate(value));
}

export const formatKm = (km: number): string => `${km.toLocaleString('en-NG', { maximumFractionDigits: 2 })} km`;

export const DELIVERY_STATUS_LABEL: Record<DeliveryStatus, string> = {
  pending: 'Pending',
  assigned: 'Assigned',
  picked_up: 'Picked up',
  in_transit: 'In transit',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  failed: 'Failed',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'Pending',
  successful: 'Successful',
  failed: 'Failed',
  abandoned: 'Abandoned',
  refunded: 'Refunded',
  partially_refunded: 'Partially refunded',
};

export const DELIVERY_STATUSES = Object.keys(DELIVERY_STATUS_LABEL) as DeliveryStatus[];

export const ROLE_HOME: Record<UserRole, string> = {
  customer: '/app',
  rider: '/rider',
  admin: '/admin',
};

export const mapsLink = (lat: number, lng: number): string =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
