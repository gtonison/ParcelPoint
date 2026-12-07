import { CheckCircle2, ClipboardList, Truck, XCircle } from 'lucide-react';
import { riderApi } from '../../api/rider';
import DeliveriesTable from '../../components/DeliveriesTable';
import { Card, PageHeader, StatCard } from '../../components/ui/Layout';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';

const ACTIVE = ['assigned', 'picked_up', 'in_transit'];

export default function RiderDashboard() {
  const { user } = useAuth();
  // Statistics are derived from the rider's latest 100 deliveries (no rider stats endpoint exists).
  const { data, loading, error, reload } = useFetch(() => riderApi.list({ page: 1, page_size: 100 }), []);
  const items = data?.items ?? [];
  const active = items.filter((d) => ACTIVE.includes(d.status));

  return (
    <>
      <PageHeader title={`Hello, ${user?.full_name.split(' ')[0] ?? ''}`} description="Your assigned deliveries." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Awaiting pickup" value={data ? items.filter((d) => d.status === 'assigned').length : '—'} icon={<ClipboardList className="h-4 w-4" aria-hidden />} />
        <StatCard label="On the road" value={data ? items.filter((d) => d.status === 'picked_up' || d.status === 'in_transit').length : '—'} icon={<Truck className="h-4 w-4" aria-hidden />} />
        <StatCard label="Delivered" value={data ? items.filter((d) => d.status === 'delivered').length : '—'} icon={<CheckCircle2 className="h-4 w-4" aria-hidden />} />
        <StatCard label="Failed" value={data ? items.filter((d) => d.status === 'failed').length : '—'} icon={<XCircle className="h-4 w-4" aria-hidden />} />
      </div>
      <Card title="Active deliveries" padded={false} className="mt-6">
        <DeliveriesTable
          rows={active}
          basePath="/rider/deliveries"
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No active deliveries"
          emptyDescription="Deliveries assigned to you by an administrator will appear here."
        />
      </Card>
    </>
  );
}
