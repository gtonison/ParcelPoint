import { deliveriesApi } from '../api/deliveries';
import { useFetch } from '../hooks/useFetch';
import TrackingTimeline from './TrackingTimeline';
import { Card } from './ui/Layout';
import { ErrorMessage, Spinner } from './ui/Feedback';

/** Fetches GET /deliveries/{id}/tracking and shows the event timeline. */
export default function DeliveryTracking({ deliveryId, refreshKey = 0 }: { deliveryId: number; refreshKey?: number }) {
  const { data, loading, error, reload } = useFetch(() => deliveriesApi.tracking(deliveryId), [deliveryId, refreshKey]);

  return (
    <Card title="Tracking history">
      {loading && !data ? <Spinner /> : error ? <ErrorMessage message={error} onRetry={reload} /> : <TrackingTimeline events={data?.events ?? []} />}
    </Card>
  );
}
