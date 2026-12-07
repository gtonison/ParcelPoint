import { ArrowLeft, Ban, CreditCard } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { deliveriesApi } from '../../api/deliveries';
import { errorMessage } from '../../api/client';
import { paymentsApi } from '../../api/payments';
import DeliveryInfo from '../../components/DeliveryInfo';
import DeliveryTracking from '../../components/DeliveryTracking';
import Button from '../../components/ui/Button';
import { ErrorMessage, Spinner } from '../../components/ui/Feedback';
import { Textarea } from '../../components/ui/FormFields';
import { Card, PageHeader } from '../../components/ui/Layout';
import Modal from '../../components/ui/Modal';
import { PaymentStatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import { usePayNow } from '../../hooks/usePayNow';
import { formatDateTime, formatKobo } from '../../utils/format';
import { deliveryCodeStorage } from '../../utils/storage';

// The backend decides what can really be cancelled; the button is only offered before pickup.
const CANCELLABLE = ['pending', 'assigned'];

export default function CustomerDeliveryDetail() {
  const id = Number(useParams().id);
  const { notify } = useToast();
  const { pay, paying } = usePayNow();
  const [refreshKey, setRefreshKey] = useState(0);

  const delivery = useFetch(() => deliveriesApi.get(id), [id, refreshKey]);
  // No per-delivery payment endpoint exists, so find this delivery's payments in the payment history.
  const payments = useFetch(() => paymentsApi.history(1, 100), [id, refreshKey]);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [note, setNote] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  if (Number.isNaN(id)) return <ErrorMessage message="Invalid delivery." />;

  const d = delivery.data;
  const mine = (payments.data?.items ?? []).filter((p) => p.delivery_id === id);
  const paid = mine.some((p) => p.status === 'successful');
  const code = deliveryCodeStorage.get(id);

  const cancel = async () => {
    setCancelling(true);
    setCancelError(null);
    try {
      await deliveriesApi.cancel(id, note.trim() || undefined);
      notify('success', 'Delivery cancelled.');
      setCancelOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      setCancelError(errorMessage(e));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <Link to="/app/deliveries" className="mb-3 inline-flex items-center gap-1 text-sm text-navy-600 hover:text-navy-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to deliveries
      </Link>

      {delivery.loading && !d ? (
        <Spinner />
      ) : delivery.error || !d ? (
        <ErrorMessage message={delivery.error ?? 'Delivery not found.'} onRetry={delivery.reload} />
      ) : (
        <>
          <PageHeader
            title={`Delivery ${d.tracking_ref}`}
            actions={
              <>
                {!paid && d.status !== 'cancelled' && (
                  <Button loading={paying} onClick={() => void pay(d.id)} icon={<CreditCard className="h-4 w-4" aria-hidden />}>
                    Pay now
                  </Button>
                )}
                {CANCELLABLE.includes(d.status) && (
                  <Button variant="danger" onClick={() => setCancelOpen(true)} icon={<Ban className="h-4 w-4" aria-hidden />}>
                    Cancel delivery
                  </Button>
                )}
              </>
            }
          />

          {code && (
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Delivery code for the recipient: <span className="font-mono text-lg font-bold tracking-widest text-navy-900">{code}</span>
              <p className="mt-1 text-xs">Shown from this browser session only. The API does not return the code again.</p>
            </div>
          )}

          <DeliveryInfo delivery={d} />

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <DeliveryTracking deliveryId={d.id} refreshKey={refreshKey} />
            <Card title="Payment">
              {payments.loading && !payments.data ? (
                <Spinner />
              ) : payments.error ? (
                <ErrorMessage message={payments.error} onRetry={payments.reload} />
              ) : mine.length === 0 ? (
                <p className="text-sm text-navy-600">No payment has been started for this delivery.</p>
              ) : (
                <ul className="divide-y divide-navy-100">
                  {mine.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <div>
                        <p className="font-mono text-xs">{p.reference}</p>
                        <p className="text-xs text-navy-500">{formatDateTime(p.paid_at ?? p.created_at)}</p>
                        {p.failure_reason && <p className="text-xs text-red-600">{p.failure_reason}</p>}
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatKobo(p.amount_kobo)}</p>
                        <PaymentStatusBadge status={p.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Modal
            open={cancelOpen}
            title="Cancel this delivery?"
            onClose={() => setCancelOpen(false)}
            footer={
              <>
                <Button variant="secondary" onClick={() => setCancelOpen(false)}>
                  Keep delivery
                </Button>
                <Button variant="danger" loading={cancelling} onClick={() => void cancel()}>
                  Cancel delivery
                </Button>
              </>
            }
          >
            <p className="mb-3 text-sm text-navy-600">This cannot be undone. The system will reject the cancellation if the delivery can no longer be cancelled.</p>
            <Textarea label="Reason (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
            {cancelError && (
              <div className="mt-3">
                <ErrorMessage message={cancelError} />
              </div>
            )}
          </Modal>
        </>
      )}
    </>
  );
}
