import { CheckCircle2, Package, PackagePlus, Truck, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { deliveriesApi } from '../../api/deliveries';
import DeliveriesTable from '../../components/DeliveriesTable';
import { buttonClasses } from '../../components/ui/Button';
import { Card, PageHeader, StatCard } from '../../components/ui/Layout';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { formatNaira } from '../../utils/format';

export default function CustomerDashboard() {
  const { user } = useAuth();
  // The API has no customer statistics endpoint, so figures are derived from the
  // customer's most recent 100 deliveries (the maximum page size).
  const { data, loading, error, reload } = useFetch(() => deliveriesApi.listMine({ page: 1, page_size: 100 }), []);

  const items = data?.items ?? [];
  const active = items.filter((d) => ['pending', 'assigned', 'picked_up', 'in_transit'].includes(d.status)).length;
  const delivered = items.filter((d) => d.status === 'delivered');
  const spent = delivered.reduce((sum, d) => sum + d.price_ngn, 0);
  const capped = (data?.total ?? 0) > items.length;

  return (
    <>
      <PageHeader
        title={`Hello, ${user?.full_name.split(' ')[0] ?? ''}`}
        description="Here is an overview of your deliveries."
        actions={
          <Link to="/app/book" className={buttonClasses('primary')}>
            <PackagePlus className="h-4 w-4" aria-hidden /> Book a delivery
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total deliveries" value={data?.total ?? '—'} icon={<Package className="h-4 w-4" aria-hidden />} />
        <StatCard label="In progress" value={data ? active : '—'} icon={<Truck className="h-4 w-4" aria-hidden />} hint={capped ? 'Latest 100 deliveries' : undefined} />
        <StatCard label="Delivered" value={data ? delivered.length : '—'} icon={<CheckCircle2 className="h-4 w-4" aria-hidden />} hint={capped ? 'Latest 100 deliveries' : undefined} />
        <StatCard label="Value of delivered" value={data ? formatNaira(spent) : '—'} icon={<Wallet className="h-4 w-4" aria-hidden />} hint="Sum of delivery prices" />
      </div>

      <Card
        title="Recent deliveries"
        padded={false}
        className="mt-6"
        actions={
          <Link to="/app/deliveries" className="text-sm font-medium text-brand-700 hover:underline">
            View all
          </Link>
        }
      >
        <DeliveriesTable
          rows={items.slice(0, 5)}
          basePath="/app/deliveries"
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No deliveries yet"
          emptyDescription="Book your first delivery to see it here."
          emptyAction={
            <Link to="/app/book" className={buttonClasses('primary')}>
              Book a delivery
            </Link>
          }
        />
      </Card>
    </>
  );
}
