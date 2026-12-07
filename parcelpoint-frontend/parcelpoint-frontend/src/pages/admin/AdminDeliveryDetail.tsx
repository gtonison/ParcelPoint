import { ArrowLeft, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { deliveriesApi } from '../../api/deliveries';
import AssignRiderModal from '../../components/AssignRiderModal';
import DeliveryInfo from '../../components/DeliveryInfo';
import DeliveryTracking from '../../components/DeliveryTracking';
import Button from '../../components/ui/Button';
import { ErrorMessage, Spinner } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/Layout';
import { useFetch } from '../../hooks/useFetch';

export default function AdminDeliveryDetail() {
  const id = Number(useParams().id);
  const [refreshKey, setRefreshKey] = useState(0);
  const [assigning, setAssigning] = useState(false);
  const { data: d, loading, error, reload } = useFetch(() => deliveriesApi.get(id), [id, refreshKey]);

  if (Number.isNaN(id)) return <ErrorMessage message="Invalid delivery." />;

  return (
    <>
      <Link to="/admin/deliveries" className="mb-3 inline-flex items-center gap-1 text-sm text-navy-600 hover:text-navy-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to deliveries
      </Link>

      {loading && !d ? (
        <Spinner />
      ) : error || !d ? (
        <ErrorMessage message={error ?? 'Delivery not found.'} onRetry={reload} />
      ) : (
        <>
          <PageHeader
            title={`Delivery ${d.tracking_ref}`}
            description={`Customer #${d.customer_id}`}
            actions={
              <Button onClick={() => setAssigning(true)} icon={<UserPlus className="h-4 w-4" aria-hidden />}>
                {d.rider_id ? 'Reassign rider' : 'Assign rider'}
              </Button>
            }
          />
          <DeliveryInfo delivery={d} />
          <div className="mt-6">
            <DeliveryTracking deliveryId={d.id} refreshKey={refreshKey} />
          </div>
          <AssignRiderModal delivery={assigning ? d : null} onClose={() => setAssigning(false)} onAssigned={() => setRefreshKey((k) => k + 1)} />
        </>
      )}
    </>
  );
}
