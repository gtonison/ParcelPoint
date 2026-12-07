import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { adminApi } from '../../api/admin';
import { errorMessage } from '../../api/client';
import Button from '../../components/ui/Button';
import DataTable, { type Column } from '../../components/ui/DataTable';
import { ErrorMessage } from '../../components/ui/Feedback';
import { Input, Select } from '../../components/ui/FormFields';
import { Card, PageHeader } from '../../components/ui/Layout';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { ActiveBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import type { RiderUpdatePayload, User } from '../../types';
import { formatDate } from '../../utils/format';

const PAGE_SIZE = 15;

interface FormValues {
  full_name: string;
  email: string;
  phone: string;
  password: string;
}
const EMPTY: FormValues = { full_name: '', email: '', phone: '', password: '' };

export default function AdminRiders() {
  const { notify } = useToast();
  const [filter, setFilter] = useState<'' | 'true' | 'false'>('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(
    () => adminApi.listRiders({ is_active: filter === '' ? '' : filter === 'true', page, page_size: PAGE_SIZE }),
    [filter, page],
  );

  // modal: null = closed, 'create' = new rider, User = editing
  const [modal, setModal] = useState<null | 'create' | User>(null);
  const [form, setForm] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const editing = modal && modal !== 'create' ? modal : null;

  const openCreate = () => {
    setForm(EMPTY);
    setErrors({});
    setFormError(null);
    setModal('create');
  };
  const openEdit = (r: User) => {
    setForm({ full_name: r.full_name, email: r.email, phone: r.phone ?? '', password: '' });
    setErrors({});
    setFormError(null);
    setModal(r);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.full_name.trim()) next.full_name = 'Enter the rider name.';
    if (!editing && !/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (form.phone.trim().length > 30) next.phone = 'Phone number must be 30 characters or fewer.';
    if (!editing && form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (editing && form.password && form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      if (editing) {
        // Send only what changed; the API rejects unknown fields.
        const changes: RiderUpdatePayload = {};
        if (form.full_name.trim() !== editing.full_name) changes.full_name = form.full_name.trim();
        if (form.phone.trim() !== (editing.phone ?? '')) changes.phone = form.phone.trim() || null;
        if (form.password) changes.password = form.password;
        if (Object.keys(changes).length === 0) {
          setModal(null);
          return;
        }
        await adminApi.updateRider(editing.id, changes);
        notify('success', 'Rider updated.');
      } else {
        await adminApi.createRider({
          full_name: form.full_name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim() || null,
          password: form.password,
        });
        notify('success', 'Rider created.');
      }
      setModal(null);
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (r: User) => {
    setTogglingId(r.id);
    try {
      await adminApi.updateRider(r.id, { is_active: !r.is_active });
      notify('success', `${r.full_name} ${r.is_active ? 'deactivated' : 'activated'}.`);
      reload();
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const columns: Column<User>[] = [
    { header: 'ID', cell: (r) => `#${r.id}` },
    { header: 'Name', cell: (r) => <span className="font-medium">{r.full_name}</span> },
    { header: 'Email', cell: (r) => r.email },
    { header: 'Phone', cell: (r) => r.phone || '—' },
    { header: 'Status', cell: (r) => <ActiveBadge active={r.is_active} /> },
    { header: 'Joined', cell: (r) => formatDate(r.created_at), className: 'whitespace-nowrap' },
    {
      header: 'Actions',
      cell: (r) => (
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => openEdit(r)}>
            Edit
          </Button>
          <Button size="sm" variant={r.is_active ? 'danger' : 'primary'} loading={togglingId === r.id} onClick={() => void toggleActive(r)}>
            {r.is_active ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  const set = (k: keyof FormValues) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <>
      <PageHeader
        title="Riders"
        description="Create and manage rider accounts."
        actions={
          <Button onClick={openCreate} icon={<Plus className="h-4 w-4" aria-hidden />}>
            New rider
          </Button>
        }
      />
      <Card padded={false}>
        <div className="border-b border-navy-100 p-4 sm:max-w-xs">
          <Select
            label="Filter by status"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as '' | 'true' | 'false');
              setPage(1);
            }}
          >
            <option value="">All riders</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </div>
        <DataTable columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={loading} error={error} onRetry={reload} emptyTitle="No riders found" emptyDescription="Create a rider so deliveries can be assigned." />
        <Pagination page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onChange={setPage} />
      </Card>

      <Modal
        open={modal !== null}
        title={editing ? `Edit rider #${editing.id}` : 'New rider'}
        onClose={() => setModal(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button type="submit" form="rider-form" loading={saving}>
              {editing ? 'Save changes' : 'Create rider'}
            </Button>
          </>
        }
      >
        <form id="rider-form" onSubmit={submit} className="space-y-4" noValidate>
          {formError && <ErrorMessage message={formError} />}
          <Input label="Full name" value={form.full_name} onChange={set('full_name')} error={errors.full_name} maxLength={120} />
          <Input label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} disabled={Boolean(editing)} hint={editing ? 'Email cannot be changed.' : undefined} />
          <Input label="Phone (optional)" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} maxLength={30} />
          <Input
            label={editing ? 'New password (optional)' : 'Password'}
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters."
            value={form.password}
            onChange={set('password')}
            error={errors.password}
          />
        </form>
      </Modal>
    </>
  );
}
