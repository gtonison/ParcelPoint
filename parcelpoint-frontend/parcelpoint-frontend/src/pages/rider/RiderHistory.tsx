import { riderApi } from '../../api/rider';
import DeliveriesTable from '../../components/DeliveriesTable';
import { Card, PageHeader } from '../../components/ui/Layout';
import { useFetch } from '../../hooks/useFetch';

const DONE = ['delivered', 'failed', 'cancelled'];

export default function RiderHistory() {
  const { data, loading, error, reload } = useFetch(() => riderApi.list({ page: 1, page_size: 100 }), []);
  const rows = (data?.items ?? []).filter((d) => DONE.includes(d.status));

  return (
    <>
      <PageHeader title="Delivery history" description="Completed, failed and cancelled deliveries (latest 100 assigned to you)." />
      <Card padded={false}>
        <DeliveriesTable
          rows={rows}
          basePath="/rider/deliveries"
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No history yet"
          emptyDescription="Finished deliveries will appear here."
        />
      </Card>
    </>
  );
}
