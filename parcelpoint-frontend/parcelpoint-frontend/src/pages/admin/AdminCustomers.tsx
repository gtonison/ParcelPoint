import { useState } from 'react';
import { adminApi } from '../../api/admin';
import DataTable, { type Column } from '../../components/ui/DataTable';
import { Card, PageHeader } from '../../components/ui/Layout';
import Pagination from '../../components/ui/Pagination';
import { ActiveBadge } from '../../components/ui/StatusBadge';
import { useFetch } from '../../hooks/useFetch';
import type { User } from '../../types';
import { formatDate } from '../../utils/format';

const PAGE_SIZE = 15;

const columns: Column<User>[] = [
  { header: 'ID', cell: (u) => `#${u.id}` },
  { header: 'Name', cell: (u) => <span className="font-medium">{u.full_name}</span> },
  { header: 'Email', cell: (u) => u.email },
  { header: 'Phone', cell: (u) => u.phone || '—' },
  { header: 'Status', cell: (u) => <ActiveBadge active={u.is_active} /> },
  { header: 'Joined', cell: (u) => formatDate(u.created_at), className: 'whitespace-nowrap' },
];

export default function AdminCustomers() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => adminApi.listCustomers(page, PAGE_SIZE), [page]);

  return (
    <>
      <PageHeader title="Customers" description="Registered customer accounts." />
      <Card padded={false}>
        <DataTable columns={columns} rows={data?.items} rowKey={(u) => u.id} loading={loading} error={error} onRetry={reload} emptyTitle="No customers yet" />
        <Pagination page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onChange={setPage} />
      </Card>
    </>
  );
}
