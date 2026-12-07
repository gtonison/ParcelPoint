import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Delivery } from '../types';
import { formatDateTime, formatNaira } from '../utils/format';
import DataTable, { type Column } from './ui/DataTable';
import { DeliveryStatusBadge } from './ui/StatusBadge';

interface Props {
  rows: Delivery[] | null | undefined;
  /** Route prefix; row click opens `${basePath}/${id}`. */
  basePath: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  /** Optional extra trailing column (e.g. an "Assign" button). */
  extra?: Column<Delivery>;
  showRider?: boolean;
}

export default function DeliveriesTable({ rows, basePath, extra, showRider, ...rest }: Props) {
  const navigate = useNavigate();

  const columns: Column<Delivery>[] = [
    { header: 'Tracking ref', cell: (d) => <span className="font-mono text-xs font-medium">{d.tracking_ref}</span> },
    {
      header: 'Route',
      cell: (d) => (
        <div className="max-w-xs">
          <p className="truncate">{d.pickup_address}</p>
          <p className="truncate text-xs text-navy-500">→ {d.dropoff_address}</p>
        </div>
      ),
    },
    { header: 'Status', cell: (d) => <DeliveryStatusBadge status={d.status} /> },
    ...(showRider ? [{ header: 'Rider', cell: (d: Delivery) => (d.rider_id ? `#${d.rider_id}` : '—') }] : []),
    { header: 'Price', cell: (d) => formatNaira(d.price_ngn), className: 'whitespace-nowrap' },
    { header: 'Booked', cell: (d) => formatDateTime(d.created_at), className: 'whitespace-nowrap' },
    ...(extra ? [extra] : []),
  ];

  return <DataTable columns={columns} rows={rows} rowKey={(d) => d.id} onRowClick={(d) => navigate(`${basePath}/${d.id}`)} {...rest} />;
}
