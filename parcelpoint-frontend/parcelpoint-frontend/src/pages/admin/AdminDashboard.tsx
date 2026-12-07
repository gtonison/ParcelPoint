import { Bike, Banknote, Package, Route, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import DeliveriesTable from '../../components/DeliveriesTable';
import { ErrorMessage, Spinner } from '../../components/ui/Feedback';
import { Card, PageHeader, StatCard } from '../../components/ui/Layout';
import { DeliveryStatusBadge } from '../../components/ui/StatusBadge';
import { useFetch } from '../../hooks/useFetch';
import type { DeliveryStatus } from '../../types';
import { formatKm, formatNaira } from '../../utils/format';

export default function AdminDashboard() {
  const stats = useFetch(() => adminApi.stats(), []);
  const recent = useFetch(() => adminApi.listDeliveries({ page: 1, page_size: 5 }), []);
  const s = stats.data;
  const max = s ? Math.max(1, ...Object.values(s.by_status)) : 1;

  return (
    <>
      <PageHeader title="Overview" description="Operations at a glance." />

      {stats.error ? (
        <ErrorMessage message={stats.error} onRetry={stats.reload} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Total deliveries" value={s?.total_deliveries ?? '—'} icon={<Package className="h-4 w-4" aria-hidden />} />
          <StatCard label="Customers" value={s?.total_customers ?? '—'} icon={<Users className="h-4 w-4" aria-hidden />} />
          <StatCard label="Riders" value={s ? `${s.active_riders} active / ${s.total_riders}` : '—'} icon={<Bike className="h-4 w-4" aria-hidden />} />
          <StatCard label="Revenue (delivered)" value={s ? formatNaira(s.revenue_delivered_ngn) : '—'} icon={<Banknote className="h-4 w-4" aria-hidden />} hint="Sum of prices of delivered parcels" />
          <StatCard label="Average distance" value={s ? formatKm(s.average_distance_km) : '—'} icon={<Route className="h-4 w-4" aria-hidden />} />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card title="Status breakdown" className="lg:col-span-2">
          {stats.loading && !s ? (
            <Spinner />
          ) : s ? (
            <ul className="space-y-3">
              {(Object.entries(s.by_status) as [string, number][]).map(([status, count]) => (
                <li key={status}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <DeliveryStatusBadge status={status as DeliveryStatus} />
                    <span className="font-medium text-navy-900">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-navy-100" aria-hidden>
                    <div className="h-2 rounded-full bg-brand-600" style={{ width: `${(count / max) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>

        <Card
          title="Latest deliveries"
          padded={false}
          className="lg:col-span-3"
          actions={
            <Link to="/admin/deliveries" className="text-sm font-medium text-brand-700 hover:underline">
              View all
            </Link>
          }
        >
          <DeliveriesTable rows={recent.data?.items} basePath="/admin/deliveries" loading={recent.loading} error={recent.error} onRetry={recent.reload} emptyTitle="No deliveries yet" />
        </Card>
      </div>
    </>
  );
}
