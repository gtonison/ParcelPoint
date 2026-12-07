import { useEffect, useState } from 'react';
import { adminApi } from '../api/admin';
import { errorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useFetch';
import type { Delivery } from '../types';
import Button from './ui/Button';
import { ErrorMessage, Spinner } from './ui/Feedback';
import { Select } from './ui/FormFields';
import Modal from './ui/Modal';

interface Props {
  delivery: Delivery | null;
  onClose: () => void;
  onAssigned: () => void;
}

export default function AssignRiderModal({ delivery, onClose, onAssigned }: Props) {
  const { notify } = useToast();
  const open = delivery !== null;
  const [riderId, setRiderId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const riders = useFetch(
    () => (open ? adminApi.listRiders({ is_active: true, page: 1, page_size: 100 }) : Promise.resolve(null)),
    [open],
  );

  useEffect(() => {
    setRiderId(delivery?.rider_id ? String(delivery.rider_id) : '');
    setError(null);
  }, [delivery]);

  const submit = async () => {
    if (!delivery) return;
    if (!riderId) {
      setError('Select a rider.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await adminApi.assign(delivery.id, Number(riderId));
      notify('success', `Rider assigned to ${delivery.tracking_ref}.`);
      onAssigned();
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const list = riders.data?.items ?? [];

  return (
    <Modal
      open={open}
      title={delivery ? `Assign rider — ${delivery.tracking_ref}` : 'Assign rider'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={() => void submit()} disabled={!list.length}>
            Assign
          </Button>
        </>
      }
    >
      {riders.loading && !riders.data ? (
        <Spinner />
      ) : riders.error ? (
        <ErrorMessage message={riders.error} onRetry={riders.reload} />
      ) : !list.length ? (
        <p className="text-sm text-navy-600">There are no active riders. Create or activate a rider first.</p>
      ) : (
        <Select label="Active rider" value={riderId} onChange={(e) => setRiderId(e.target.value)}>
          <option value="">Select a rider…</option>
          {list.map((r) => (
            <option key={r.id} value={r.id}>
              {r.full_name} (#{r.id})
            </option>
          ))}
        </Select>
      )}
      {error && (
        <div className="mt-3">
          <ErrorMessage message={error} />
        </div>
      )}
    </Modal>
  );
}
