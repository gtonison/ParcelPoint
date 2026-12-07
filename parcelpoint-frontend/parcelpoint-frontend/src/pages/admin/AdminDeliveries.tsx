import { useState, type FormEvent } from 'react';
import { adminApi, type AdminDeliveryParams } from '../../api/admin';
import AssignRiderModal from '../../components/AssignRiderModal';
import DeliveriesTable from '../../components/DeliveriesTable';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { Card, PageHeader } from '../../components/ui/Layout';
import Pagination from '../../components/ui/Pagination';
import { useFetch } from '../../hooks/useFetch';
import type { Delivery, DeliveryStatus } from '../../types';
import { DELIVERY_STATUSES, DELIVERY_STATUS_LABEL } from '../../utils/format';

const PAGE_SIZE = 15;

interface Filters {
  status: DeliveryStatus | '';
  tracking_ref: string;
  rider_id: string;
  customer_id: string;
}
const EMPTY: Filters = { status: '', tracking_ref: '', rider_id: '', customer_id: '' };

const toId = (s: string): number | '' => (/^\d+$/.test(s.trim()) ? Number(s) : '');

export default function AdminDeliveries() {
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);
  const [assigning, setAssigning] = useState<Delivery | null>(null);

  const { data, loading, error, reload } = useFetch(() => {
    const params: AdminDeliveryParams = {
      status: applied.status,
      tracking_ref: applied.tracking_ref.trim(),
      rider_id: toId(applied.rider_id),
      customer_id: toId(applied.customer_id),
      page,
      page_size: PAGE_SIZE,
    };
    return adminApi.listDeliveries(params);
  }, [applied, page]);

  const apply = (e: FormEvent) => {
    e.preventDefault();
    setApplied(draft);
    setPage(1);
  };
  const reset = () => {
    setDraft(EMPTY);
    setApplied(EMPTY);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Deliveries" description="All deliveries across the platform." />
      <Card className="mb-6">
        <form onSubmit={apply} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <Select label="Status" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as DeliveryStatus | '' })}>
            <option value="">All statuses</option>
            {DELIVERY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {DELIVERY_STATUS_LABEL[s]}
              </option>
            ))}
          </Select>
          <Input label="Tracking reference" value={draft.tracking_ref} onChange={(e) => setDraft({ ...draft, tracking_ref: e.target.value })} />
          <Input label="Rider ID" inputMode="numeric" value={draft.rider_id} onChange={(e) => setDraft({ ...draft, rider_id: e.target.value })} />
          <Input label="Customer ID" inputMode="numeric" value={draft.customer_id} onChange={(e) => setDraft({ ...draft, customer_id: e.target.value })} />
          <div className="flex gap-2">
            <Button type="submit">Apply</Button>
            <Button variant="secondary" onClick={reset}>
              Reset
            </Button>
          </div>
        </form>
      </Card>

      <Card padded={false}>
        <DeliveriesTable
          rows={data?.items}
          basePath="/admin/deliveries"
          showRider
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No deliveries match"
          emptyDescription="Adjust the filters and try again."
          extra={{
            header: 'Action',
            cell: (d) => (
              <Button
                size="sm"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  setAssigning(d);
                }}
              >
                {d.rider_id ? 'Reassign' : 'Assign rider'}
              </Button>
            ),
          }}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onChange={setPage} />
      </Card>

      <AssignRiderModal delivery={assigning} onClose={() => setAssigning(null)} onAssigned={reload} />
    </>
  );
}
