import type { TrackingEvent } from '../types';
import { DELIVERY_STATUS_LABEL, formatDateTime } from '../utils/format';
import { EmptyState } from './ui/Feedback';

export default function TrackingTimeline({ events }: { events: TrackingEvent[] }) {
  if (!events.length) {
    return <EmptyState title="No tracking events yet" description="Updates will appear here as your parcel moves." />;
  }

  // Newest first.
  const ordered = [...events].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  return (
    <ol className="relative ml-2 space-y-5 border-l border-navy-200 pl-6">
      {ordered.map((e, i) => (
        <li key={`${e.created_at}-${i}`} className="relative">
          <span
            className={`absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-white ${i === 0 ? 'bg-brand-600' : 'bg-navy-300'}`}
            aria-hidden
          />
          <p className="text-sm font-semibold text-navy-900">{DELIVERY_STATUS_LABEL[e.new_status] ?? e.new_status}</p>
          <p className="text-xs text-navy-500">{formatDateTime(e.created_at)}</p>
          {e.note && <p className="mt-1 text-sm text-navy-700">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
