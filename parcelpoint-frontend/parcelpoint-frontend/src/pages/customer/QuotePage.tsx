import { Calculator } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { deliveriesApi } from '../../api/deliveries';
import { errorMessage } from '../../api/client';
import LocationFields, { emptyLocation, validateLocation, type LocationErrors, type LocationValue } from '../../components/LocationFields';
import QuoteSummary from '../../components/QuoteSummary';
import Button from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/Feedback';
import { Card, PageHeader } from '../../components/ui/Layout';
import type { QuoteResponse } from '../../types';

export default function QuotePage() {
  const navigate = useNavigate();
  const [pickup, setPickup] = useState<LocationValue>(emptyLocation);
  const [dropoff, setDropoff] = useState<LocationValue>(emptyLocation);
  const [errors, setErrors] = useState<{ pickup: LocationErrors; dropoff: LocationErrors }>({ pickup: {}, dropoff: {} });
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = { pickup: validateLocation(pickup, false), dropoff: validateLocation(dropoff, false) };
    setErrors(next);
    setError(null);
    if (Object.keys(next.pickup).length || Object.keys(next.dropoff).length) return;

    setLoading(true);
    try {
      setQuote(
        await deliveriesApi.quote({
          pickup_lat: Number(pickup.lat),
          pickup_lng: Number(pickup.lng),
          dropoff_lat: Number(dropoff.lat),
          dropoff_lng: Number(dropoff.lng),
        }),
      );
    } catch (err) {
      setQuote(null);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader title="Get a price quote" description="Enter the pickup and drop-off coordinates to see the price. Nothing is booked." />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2" noValidate>
        <Card>
          <LocationFields legend="Pickup" value={pickup} onChange={setPickup} errors={errors.pickup} showAddress={false} />
        </Card>
        <Card>
          <LocationFields legend="Drop-off" value={dropoff} onChange={setDropoff} errors={errors.dropoff} showAddress={false} />
        </Card>
        <div className="lg:col-span-2">
          <Button type="submit" loading={loading} icon={<Calculator className="h-4 w-4" aria-hidden />}>
            Get quote
          </Button>
        </div>
      </form>

      <div className="mt-6 space-y-4">
        {error && <ErrorMessage message={error} />}
        {quote && (
          <>
            <QuoteSummary quote={quote} />
            <Button onClick={() => navigate('/app/book', { state: { pickup, dropoff } })}>Book this delivery</Button>
          </>
        )}
      </div>
    </>
  );
}
