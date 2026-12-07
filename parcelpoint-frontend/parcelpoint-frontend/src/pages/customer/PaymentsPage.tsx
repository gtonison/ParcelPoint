import { useState } from 'react';
import { Link } from 'react-router-dom';
import { paymentsApi } from '../../api/payments';
import DataTable, { type Column } from '../../components/ui/DataTable';
import { Card, PageHeader } from '../../components/ui/Layout';
import Pagination from '../../components/ui/Pagination';
import { PaymentStatusBadge } from '../../components/ui/StatusBadge';
import { useFetch } from '../../hooks/useFetch';
import type { Payment } from '../../types';
import { formatDateTime, formatKobo } from '../../utils/format';

const PAGE_SIZE = 10;

const columns: Column<Payment>[] = [
  { header: 'Reference', cell: (p) => <span className="font-mono text-xs">{p.reference}</span> },
  {
    header: 'Delivery',
    cell: (p) => (
      <Link to={`/app/deliveries/${p.delivery_id}`} className="font-medium text-brand-700 hover:underline">
        #{p.delivery_id}
      </Link>
    ),
  },
  { header: 'Amount', cell: (p) => formatKobo(p.amount_kobo), className: 'whitespace-nowrap' },
  {
    header: 'Status',
    cell: (p) => (
      <div>
        <PaymentStatusBadge status={p.status} />
        {p.failure_reason && <p className="mt-1 text-xs text-red-600">{p.failure_reason}</p>}
      </div>
    ),
  },
  { header: 'Date', cell: (p) => formatDateTime(p.paid_at ?? p.created_at), className: 'whitespace-nowrap' },
];

export default function PaymentsPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => paymentsApi.history(page, PAGE_SIZE), [page]);

  return (
    <>
      <PageHeader title="Payment history" description="Payments made through Paystack." />
      <Card padded={false}>
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(p) => p.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No payments yet"
          emptyDescription="Payments appear here after you start checkout for a delivery."
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onChange={setPage} />
      </Card>
    </>
  );
}
