import { ArrowLeft, KeyRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import { riderApi } from '../../api/rider';
import DeliveryInfo from '../../components/DeliveryInfo';
import DeliveryTracking from '../../components/DeliveryTracking';
import Button from '../../components/ui/Button';
import { ErrorMessage, Spinner } from '../../components/ui/Feedback';
import { Input, Textarea } from '../../components/ui/FormFields';
import { Card, PageHeader } from '../../components/ui/Layout';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import type { DeliveryStatus, RiderSettableStatus } from '../../types';
import { DELIVERY_STATUS_LABEL } from '../../utils/format';

// Transitions a rider can request. The backend (rider_update_status) is the authority and
// will reject anything it does not allow; this only avoids offering obviously invalid moves.
const NEXT: Partial<Record<DeliveryStatus, RiderSettableStatus[]>> = {
  assigned: ['picked_up'],
  picked_up: ['in_transit', 'failed'],
  in_transit: ['failed'],
};
const CAN_VERIFY: DeliveryStatus[] = ['picked_up', 'in_transit'];

export default function RiderDeliveryDetail() {
  const id = Number(useParams().id);
  const { notify } = useToast();
  const [refreshKey, setRefreshKey] = useState(0);
  const { data: d, loading, error, reload } = useFetch(() => riderApi.get(id), [id, refreshKey]);

  const [target, setTarget] = useState<RiderSettableStatus | null>(null);
  const [note, setNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  if (Number.isNaN(id)) return <ErrorMessage message="Invalid delivery." />;

  const refresh = () => setRefreshKey((k) => k + 1);

  const closeModal = () => {
    setTarget(null);
    setNote('');
    setUpdateError(null);
  };

  const updateStatus = async () => {
    if (!target) return;
    setUpdating(true);
    setUpdateError(null);
    try {
      await riderApi.updateStatus(id, target, note.trim() || undefined);
      notify('success', `Status updated to ${DELIVERY_STATUS_LABEL[target]}.`);
      closeModal();
      refresh();
    } catch (e) {
      setUpdateError(errorMessage(e));
    } finally {
      setUpdating(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(code)) {
      setCodeError('Enter the 4-digit delivery code.');
      return;
    }
    setCodeError(null);
    setVerifying(true);
    try {
      await riderApi.verifyCode(id, code);
      notify('success', 'Code verified. Delivery completed.');
      setCode('');
      refresh();
    } catch (err) {
      setCodeError(errorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  const actions = d ? NEXT[d.status] ?? [] : [];

  return (
    <>
      <Link to="/rider" className="mb-3 inline-flex items-center gap-1 text-sm text-navy-600 hover:text-navy-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to deliveries
      </Link>

      {loading && !d ? (
        <Spinner />
      ) : error || !d ? (
        <ErrorMessage message={error ?? 'Delivery not found.'} onRetry={reload} />
      ) : (
        <>
          <PageHeader title={`Delivery ${d.tracking_ref}`} />
          <DeliveryInfo delivery={d} />

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <Card title="Update status">
                {actions.length ? (
                  <div className="flex flex-wrap gap-2">
                    {actions.map((s) => (
                      <Button key={s} variant={s === 'failed' ? 'danger' : 'primary'} onClick={() => setTarget(s)}>
                        Mark as {DELIVERY_STATUS_LABEL[s].toLowerCase()}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-navy-600">No further status changes are available for a {DELIVERY_STATUS_LABEL[d.status].toLowerCase()} delivery.</p>
                )}
              </Card>

              {CAN_VERIFY.includes(d.status) && (
                <Card title="Complete delivery">
                  <form onSubmit={verify} className="space-y-3" noValidate>
                    <Input
                      label="Delivery code"
                      hint="Ask the recipient for the 4-digit code issued at booking."
                      inputMode="numeric"
                      maxLength={4}
                      autoComplete="one-time-code"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                      error={codeError ?? undefined}
                    />
                    <Button type="submit" loading={verifying} icon={<KeyRound className="h-4 w-4" aria-hidden />}>
                      Verify code & complete
                    </Button>
                  </form>
                </Card>
              )}
            </div>
            <DeliveryTracking deliveryId={d.id} refreshKey={refreshKey} />
          </div>

          <Modal
            open={target !== null}
            title={target ? `Mark as ${DELIVERY_STATUS_LABEL[target].toLowerCase()}?` : ''}
            onClose={closeModal}
            footer={
              <>
                <Button variant="secondary" onClick={closeModal}>
                  Cancel
                </Button>
                <Button variant={target === 'failed' ? 'danger' : 'primary'} loading={updating} onClick={() => void updateStatus()}>
                  Confirm
                </Button>
              </>
            }
          >
            <Textarea label={target === 'failed' ? 'Reason (recommended)' : 'Note (optional)'} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
            {updateError && (
              <div className="mt-3">
                <ErrorMessage message={updateError} />
              </div>
            )}
          </Modal>
        </>
      )}
    </>
  );
}
