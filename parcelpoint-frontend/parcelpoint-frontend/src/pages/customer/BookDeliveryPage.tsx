import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, CreditCard } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { deliveriesApi } from '../../api/deliveries';
import { errorMessage } from '../../api/client';
import LocationFields, { emptyLocation, validateLocation, type LocationErrors, type LocationValue } from '../../components/LocationFields';
import QuoteSummary from '../../components/QuoteSummary';
import Button, { buttonClasses } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormFields';
import { ErrorMessage, Spinner } from '../../components/ui/Feedback';
import { Card, DetailRow, PageHeader } from '../../components/ui/Layout';
import { useAuth } from '../../context/AuthContext';
import { usePayNow } from '../../hooks/usePayNow';
import type { DeliveryBooked, DeliveryCreate, QuoteResponse } from '../../types';
import { formatNaira } from '../../utils/format';
import { deliveryCodeStorage } from '../../utils/storage';

const STEPS = ['Pickup', 'Drop-off', 'Parties & parcel', 'Review & confirm'];

interface Details {
  sender_name: string;
  sender_phone: string;
  recipient_name: string;
  recipient_phone: string;
  parcel_description: string;
}

export default function BookDeliveryPage() {
  const { user } = useAuth();
  const location = useLocation();
  const prefill = location.state as { pickup?: LocationValue; dropoff?: LocationValue } | null;

  const [step, setStep] = useState(0);
  const [pickup, setPickup] = useState<LocationValue>(prefill?.pickup ?? emptyLocation);
  const [dropoff, setDropoff] = useState<LocationValue>(prefill?.dropoff ?? emptyLocation);
  const [details, setDetails] = useState<Details>({
    sender_name: user?.full_name ?? '',
    sender_phone: user?.phone ?? '',
    recipient_name: '',
    recipient_phone: '',
    parcel_description: '',
  });
  const [locErrors, setLocErrors] = useState<LocationErrors>({});
  const [detailErrors, setDetailErrors] = useState<Partial<Record<keyof Details, string>>>({});

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);
  const [booked, setBooked] = useState<DeliveryBooked | null>(null);

  const { pay, paying } = usePayNow();

  const coords = () => ({
    pickup_lat: Number(pickup.lat),
    pickup_lng: Number(pickup.lng),
    dropoff_lat: Number(dropoff.lat),
    dropoff_lng: Number(dropoff.lng),
  });

  const loadQuote = async () => {
    setQuote(null);
    setQuoteError(null);
    setQuoteLoading(true);
    try {
      setQuote(await deliveriesApi.quote(coords()));
    } catch (e) {
      setQuoteError(errorMessage(e));
    } finally {
      setQuoteLoading(false);
    }
  };

  // Request a fresh quote whenever the review step is shown.
  useEffect(() => {
    if (step === 3) void loadQuote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const validateDetails = (): boolean => {
    const e: typeof detailErrors = {};
    const len = (s: string, min: number, max: number) => s.trim().length >= min && s.trim().length <= max;
    if (!len(details.sender_name, 1, 120)) e.sender_name = 'Enter the sender name (max 120 characters).';
    if (!len(details.sender_phone, 5, 30)) e.sender_phone = 'Enter a phone number (5–30 characters).';
    if (!len(details.recipient_name, 1, 120)) e.recipient_name = 'Enter the recipient name (max 120 characters).';
    if (!len(details.recipient_phone, 5, 30)) e.recipient_phone = 'Enter a phone number (5–30 characters).';
    if (!len(details.parcel_description, 1, 1000)) e.parcel_description = 'Describe the parcel (max 1000 characters).';
    setDetailErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (step === 0) {
      const e = validateLocation(pickup, true);
      setLocErrors(e);
      if (Object.keys(e).length) return;
    } else if (step === 1) {
      const e = validateLocation(dropoff, true);
      setLocErrors(e);
      if (Object.keys(e).length) return;
    } else if (step === 2) {
      if (!validateDetails()) return;
    }
    setLocErrors({});
    setStep((s) => s + 1);
  };

  const confirm = async () => {
    setBooking(true);
    setBookError(null);
    const payload: DeliveryCreate = {
      ...coords(),
      pickup_address: pickup.address.trim(),
      dropoff_address: dropoff.address.trim(),
      sender_name: details.sender_name.trim(),
      sender_phone: details.sender_phone.trim(),
      recipient_name: details.recipient_name.trim(),
      recipient_phone: details.recipient_phone.trim(),
      parcel_description: details.parcel_description.trim(),
    };
    try {
      const result = await deliveriesApi.book(payload);
      deliveryCodeStorage.set(result.id, result.delivery_code);
      setBooked(result);
    } catch (e) {
      setBookError(errorMessage(e));
    } finally {
      setBooking(false);
    }
  };

  const setDetail = (k: keyof Details) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDetails((d) => ({ ...d, [k]: e.target.value }));

  // ---- Booking confirmed ----
  if (booked) {
    return (
      <>
        <PageHeader title="Delivery booked" />
        <Card className="mx-auto max-w-2xl">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" aria-hidden />
            <div>
              <p className="font-semibold text-navy-900">Your delivery has been booked.</p>
              <p className="text-sm text-navy-500">Payment is still required — complete it to proceed.</p>
            </div>
          </div>

          <dl className="mt-4 divide-y divide-navy-100">
            <DetailRow label="Tracking reference">
              <span className="font-mono text-base">{booked.tracking_ref}</span>
            </DetailRow>
            <DetailRow label="Amount due">{formatNaira(booked.price_ngn)}</DetailRow>
          </dl>

          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4" role="note">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4" aria-hidden /> Delivery code — save it now
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-widest text-navy-900">{booked.delivery_code}</p>
            <p className="mt-2 text-xs text-amber-900">
              The backend shows this code only once, at booking. Give it to your recipient: the rider needs it to complete the delivery.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button loading={paying} onClick={() => void pay(booked.id)} icon={<CreditCard className="h-4 w-4" aria-hidden />}>
              Pay now with Paystack
            </Button>
            <Link to={`/app/deliveries/${booked.id}`} className={buttonClasses('secondary')}>
              View delivery
            </Link>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Book a delivery" description="Four short steps. You will see the price before anything is booked." />

      <ol className="mb-6 flex flex-wrap gap-2" aria-label="Booking progress">
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? 'step' : undefined}
            className={`rounded-full px-3 py-1 text-xs font-medium ${i === step ? 'bg-navy-900 text-white' : i < step ? 'bg-brand-100 text-brand-800' : 'bg-navy-100 text-navy-500'}`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      <Card className="max-w-3xl">
        {step === 0 && <LocationFields legend="Pickup information" value={pickup} onChange={setPickup} errors={locErrors} />}
        {step === 1 && <LocationFields legend="Drop-off information" value={dropoff} onChange={setDropoff} errors={locErrors} />}

        {step === 2 && (
          <div className="space-y-6">
            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-navy-900">Sender</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Sender name" value={details.sender_name} onChange={setDetail('sender_name')} error={detailErrors.sender_name} maxLength={120} />
                <Input label="Sender phone" type="tel" value={details.sender_phone} onChange={setDetail('sender_phone')} error={detailErrors.sender_phone} maxLength={30} />
              </div>
            </fieldset>
            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-navy-900">Recipient</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Recipient name" value={details.recipient_name} onChange={setDetail('recipient_name')} error={detailErrors.recipient_name} maxLength={120} />
                <Input label="Recipient phone" type="tel" value={details.recipient_phone} onChange={setDetail('recipient_phone')} error={detailErrors.recipient_phone} maxLength={30} />
              </div>
            </fieldset>
            <Textarea label="Parcel description" value={details.parcel_description} onChange={setDetail('parcel_description')} error={detailErrors.parcel_description} maxLength={1000} />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-base font-semibold text-navy-900">Review your booking</h2>
            <dl className="divide-y divide-navy-100 rounded-lg border border-navy-100 px-4">
              <DetailRow label="Pickup">{pickup.address}</DetailRow>
              <DetailRow label="Drop-off">{dropoff.address}</DetailRow>
              <DetailRow label="Sender">
                {details.sender_name} · {details.sender_phone}
              </DetailRow>
              <DetailRow label="Recipient">
                {details.recipient_name} · {details.recipient_phone}
              </DetailRow>
              <DetailRow label="Parcel">{details.parcel_description}</DetailRow>
            </dl>

            {quoteLoading && <Spinner label="Calculating your price…" />}
            {quoteError && <ErrorMessage message={quoteError} onRetry={() => void loadQuote()} />}
            {quote && <QuoteSummary quote={quote} />}
            {bookError && <ErrorMessage message={bookError} />}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-navy-100 pt-4">
          <Button variant="ghost" disabled={step === 0 || booking} onClick={() => setStep((s) => s - 1)} icon={<ArrowLeft className="h-4 w-4" aria-hidden />}>
            Back
          </Button>
          {step < 3 ? (
            <Button onClick={next}>
              Next <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button onClick={() => void confirm()} loading={booking} disabled={!quote}>
              Confirm booking
            </Button>
          )}
        </div>
      </Card>
    </>
  );
}
