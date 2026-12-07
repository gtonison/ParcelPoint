import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import { paymentsApi } from '../../api/payments';
import Button, { buttonClasses } from '../../components/ui/Button';
import { ErrorMessage, Spinner } from '../../components/ui/Feedback';
import { Card, DetailRow, PageHeader } from '../../components/ui/Layout';
import { PaymentStatusBadge } from '../../components/ui/StatusBadge';
import type { PaymentVerification } from '../../types';
import { formatDateTime, formatKobo } from '../../utils/format';

/**
 * Return point after Paystack checkout (set PAYSTACK_CALLBACK_URL on the backend to
 * <frontend-origin>/app/payments/callback). Paystack appends ?reference=...&trxref=...
 * Returning here proves nothing: the result shown comes ONLY from POST /payments/verify.
 */
export default function PaymentCallbackPage() {
  const [params] = useSearchParams();
  const reference = params.get('reference') ?? params.get('trxref');
  const [result, setResult] = useState<PaymentVerification | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(reference));
  const started = useRef(false);

  const verify = useCallback(async () => {
    if (!reference) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await paymentsApi.verify(reference));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [reference]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void verify();
  }, [verify]);

  if (!reference) {
    return (
      <>
        <PageHeader title="Payment" />
        <ErrorMessage message="No payment reference was found in the address. Open your delivery to start or check a payment." />
        <Link to="/app/payments" className={buttonClasses('secondary', 'md', 'mt-4')}>
          Payment history
        </Link>
      </>
    );
  }

  const payment = result?.payment;

  return (
    <>
      <PageHeader title="Payment result" />
      <Card className="mx-auto max-w-xl">
        {loading ? (
          <Spinner label="Verifying your payment with the server…" />
        ) : error ? (
          <div className="space-y-4">
            <ErrorMessage message={error} />
            <p className="text-sm text-navy-600">We could not confirm this payment. You have not been charged unless Paystack tells us otherwise — try again in a moment.</p>
            <Button variant="secondary" onClick={() => void verify()} icon={<RefreshCw className="h-4 w-4" aria-hidden />}>
              Try verification again
            </Button>
          </div>
        ) : payment ? (
          <div>
            <div className="flex items-center gap-3">
              {payment.status === 'successful' ? (
                <CheckCircle2 className="h-9 w-9 text-emerald-600" aria-hidden />
              ) : payment.status === 'pending' ? (
                <Clock className="h-9 w-9 text-amber-500" aria-hidden />
              ) : (
                <XCircle className="h-9 w-9 text-red-600" aria-hidden />
              )}
              <div>
                <h2 className="text-lg font-semibold text-navy-900">
                  {payment.status === 'successful'
                    ? 'Payment confirmed'
                    : payment.status === 'pending'
                      ? 'Payment still pending'
                      : payment.status === 'abandoned'
                        ? 'Payment abandoned'
                        : payment.status === 'failed'
                          ? 'Payment failed'
                          : 'Payment not completed'}
                </h2>
                <p className="text-sm text-navy-500">{result?.message}</p>
              </div>
            </div>

            <dl className="mt-4 divide-y divide-navy-100">
              <DetailRow label="Status">
                <PaymentStatusBadge status={payment.status} />
              </DetailRow>
              <DetailRow label="Amount">{formatKobo(payment.amount_kobo)}</DetailRow>
              <DetailRow label="Reference">
                <span className="font-mono text-xs">{payment.reference}</span>
              </DetailRow>
              {payment.paid_at && <DetailRow label="Paid at">{formatDateTime(payment.paid_at)}</DetailRow>}
              {payment.failure_reason && <DetailRow label="Reason">{payment.failure_reason}</DetailRow>}
            </dl>

            {payment.status === 'pending' && (
              <p className="mt-4 text-sm text-navy-600">Paystack has not confirmed this payment yet. Check again shortly.</p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {payment.status === 'pending' && (
                <Button variant="secondary" onClick={() => void verify()} icon={<RefreshCw className="h-4 w-4" aria-hidden />}>
                  Check again
                </Button>
              )}
              <Link to={`/app/deliveries/${payment.delivery_id}`} className={buttonClasses(payment.status === 'successful' ? 'primary' : 'secondary')}>
                {payment.status === 'successful' ? 'View delivery' : 'Back to delivery'}
              </Link>
              <Link to="/app/payments" className={buttonClasses('ghost')}>
                Payment history
              </Link>
            </div>
          </div>
        ) : null}
      </Card>
    </>
  );
}
