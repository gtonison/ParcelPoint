import { useState } from 'react';
import { Link } from 'react-router-dom';
import { deliveriesApi } from '../../api/deliveries';
import DeliveriesTable from '../../components/DeliveriesTable';
import { buttonClasses } from '../../components/ui/Button';
import { Select } from '../../components/ui/FormFields';
import { Card, PageHeader } from '../../components/ui/Layout';
import Pagination from '../../components/ui/Pagination';
import { useFetch } from '../../hooks/useFetch';
import type { DeliveryStatus } from '../../types';
import { DELIVERY_STATUSES, DELIVERY_STATUS_LABEL } from '../../utils/format';

const PAGE_SIZE = 10;

export default function CustomerDeliveriesPage() {
  const [status, setStatus] = useState<DeliveryStatus | ''>('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(
    () => deliveriesApi.listMine({ status, page, page_size: PAGE_SIZE }),
    [status, page],
  );

  return (
    <>
      <PageHeader
        title="My deliveries"
        actions={
          <Link to="/app/book" className={buttonClasses('primary')}>
            Book a delivery
          </Link>
        }
      />
      <Card padded={false}>
        <div className="border-b border-navy-100 p-4 sm:max-w-xs">
          <Select
            label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as DeliveryStatus | '');
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {DELIVERY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {DELIVERY_STATUS_LABEL[s]}
              </option>
            ))}
          </Select>
        </div>
        <DeliveriesTable
          rows={data?.items}
          basePath="/app/deliveries"
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No deliveries found"
          emptyDescription={status ? 'Try a different status filter.' : 'Book your first delivery to get started.'}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onChange={setPage} />
      </Card>
    </>
  );
}
