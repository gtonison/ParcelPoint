import type { DeliveryStatus, PaymentStatus } from '../../types';
import { DELIVERY_STATUS_LABEL, PAYMENT_STATUS_LABEL } from '../../utils/format';

const base = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap';

const deliveryStyles: Record<DeliveryStatus, { badge: string; dot: string }> = {
  pending: { badge: 'bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  assigned: { badge: 'bg-brand-50 text-brand-800', dot: 'bg-brand-500' },
  picked_up: { badge: 'bg-indigo-50 text-indigo-800', dot: 'bg-indigo-500' },
  in_transit: { badge: 'bg-sky-50 text-sky-800', dot: 'bg-sky-500' },
  delivered: { badge: 'bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500' },
  cancelled: { badge: 'bg-navy-100 text-navy-700', dot: 'bg-navy-400' },
  failed: { badge: 'bg-red-50 text-red-800', dot: 'bg-red-500' },
};

const paymentStyles: Record<PaymentStatus, { badge: string; dot: string }> = {
  pending: { badge: 'bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  successful: { badge: 'bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500' },
  failed: { badge: 'bg-red-50 text-red-800', dot: 'bg-red-500' },
  abandoned: { badge: 'bg-navy-100 text-navy-700', dot: 'bg-navy-400' },
  refunded: { badge: 'bg-violet-50 text-violet-800', dot: 'bg-violet-500' },
  partially_refunded: { badge: 'bg-violet-50 text-violet-800', dot: 'bg-violet-500' },
};

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  const s = deliveryStyles[status];
  return (
    <span className={`${base} ${s.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden />
      {DELIVERY_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const s = paymentStyles[status];
  return (
    <span className={`${base} ${s.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden />
      {PAYMENT_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span className={`${base} ${active ? 'bg-emerald-50 text-emerald-800' : 'bg-navy-100 text-navy-700'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-navy-400'}`} aria-hidden />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}
