import { Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { findDeliveryByRef } from '../../api/lookup';
import { deliveriesApi } from '../../api/deliveries';
import { errorMessage } from '../../api/client';
import TrackingTimeline from '../../components/TrackingTimeline';
import Button, { buttonClasses } from '../../components/ui/Button';
import { ErrorMessage, Spinner } from '../../components/ui/Feedback';
import { DeliveryStatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import type { Delivery, Tracking } from '../../types';
import { formatDateTime, ROLE_HOME } from '../../utils/format';

export default function TrackPage() {
  const { user, loading: authLoading } = useAuth();
  const [params, setParams] = useSearchParams();
  const urlRef = params.get('ref') ?? '';
  const [input, setInput] = useState(urlRef);
  const [state, setState] = useState<{ loading: boolean; error: string | null; delivery: Delivery | null; tracking: Tracking | null; searched: boolean }>({
    loading: false,
    error: null,
    delivery: null,
    tracking: null,
    searched: false,
  });

  useEffect(() => {
    if (!urlRef || !user) return;
    let active = true;
    setState({ loading: true, error: null, delivery: null, tracking: null, searched: true });
    (async () => {
      try {
        const delivery = await findDeliveryByRef(user.role, urlRef);
        if (!delivery) {
          if (active) setState({ loading: false, error: null, delivery: null, tracking: null, searched: true });
          return;
        }
        const tracking = await deliveriesApi.tracking(delivery.id);
        if (active) setState({ loading: false, error: null, delivery, tracking, searched: true });
      } catch (e) {
        if (active) setState({ loading: false, error: errorMessage(e), delivery: null, tracking: null, searched: true });
      }
    })();
    return () => {
      active = false;
    };
  }, [urlRef, user]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setParams(input.trim() ? { ref: input.trim() } : {});
  };

  const detailPath = (d: Delivery) =>
    user?.role === 'admin' ? `/admin/deliveries/${d.id}` : user?.role === 'rider' ? `/rider/deliveries/${d.id}` : `/app/deliveries/${d.id}`;

  return (
    <div className="page-container max-w-3xl py-14">
      <h1 className="text-3xl font-semibold text-navy-900">Track a parcel</h1>
      <p className="mt-2 text-navy-600">Enter the tracking reference you received when the delivery was booked.</p>

      <form onSubmit={submit} className="mt-6 flex gap-2">
        <label htmlFor="track-ref" className="sr-only">
          Tracking reference
        </label>
        <input
          id="track-ref"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tracking reference"
          className="block w-full rounded-lg border border-navy-200 px-3 py-2 text-sm"
        />
        <Button type="submit" icon={<Search className="h-4 w-4" aria-hidden />}>
          Track
        </Button>
      </form>

      <div className="mt-6">
        {authLoading ? (
          <Spinner />
        ) : !user ? (
          <div className="card p-5">
            <p className="text-sm text-navy-700">
              Tracking details are protected: the ParcelPoint API only returns tracking information to the signed-in customer, rider or administrator
              connected to the delivery. Log in to look up your reference.
            </p>
            <Link to="/login" state={{ from: `/track${urlRef ? `?ref=${encodeURIComponent(urlRef)}` : ''}` }} className={buttonClasses('primary', 'md', 'mt-4')}>
              Log in to track
            </Link>
          </div>
        ) : state.loading ? (
          <Spinner label="Looking up your parcel…" />
        ) : state.error ? (
          <ErrorMessage message={state.error} />
        ) : state.searched && !state.delivery ? (
          <div className="card p-5 text-sm text-navy-700">
            No delivery with reference <span className="font-mono font-medium">{urlRef}</span> was found on your account. Check the reference and try again.
          </div>
        ) : state.delivery && state.tracking ? (
          <div className="card animate-fade-up p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-navy-500">Tracking reference</p>
                <p className="font-mono text-lg font-semibold text-navy-900">{state.tracking.tracking_ref}</p>
              </div>
              <DeliveryStatusBadge status={state.tracking.status} />
            </div>
            <p className="mt-2 text-sm text-navy-600">
              {state.delivery.pickup_address} → {state.delivery.dropoff_address}
            </p>
            <p className="text-xs text-navy-400">Last updated {formatDateTime(state.delivery.updated_at)}</p>
            <div className="mt-6">
              <TrackingTimeline events={state.tracking.events} />
            </div>
            <Link to={detailPath(state.delivery)} className="mt-6 inline-block text-sm font-medium text-brand-700 hover:underline">
              View full delivery details
            </Link>
          </div>
        ) : (
          user && (
            <p className="text-sm text-navy-500">
              Signed in as {user.full_name}.{' '}
              <Link to={ROLE_HOME[user.role]} className="text-brand-700 hover:underline">
                Go to dashboard
              </Link>
            </p>
          )
        )}
      </div>
    </div>
  );
}
