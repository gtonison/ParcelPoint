import { ArrowRight, BadgeCheck, CreditCard, MapPin, Route, Search, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { buttonClasses } from '../../components/ui/Button';
import { siteConfig } from '../../config/site';

const features = [
  { icon: Route, title: 'Instant distance-based quotes', text: 'Enter pickup and drop-off coordinates and see the distance and price before you book.' },
  { icon: MapPin, title: 'Status tracking', text: 'Follow every delivery through assignment, pickup, transit and delivery with a timestamped history.' },
  { icon: ShieldCheck, title: 'Delivery code confirmation', text: 'Each booking gets a 4-digit code that the rider verifies to complete the delivery.' },
  { icon: CreditCard, title: 'Secure online payment', text: 'Pay through Paystack checkout. ParcelPoint never sees or stores your card details.' },
];

const steps = ['Enter pickup and drop-off', 'Review your quote', 'Confirm and pay', 'Track until delivered'];

export default function HomePage() {
  const navigate = useNavigate();
  const [ref, setRef] = useState('');

  const onTrack = (e: FormEvent) => {
    e.preventDefault();
    navigate(ref.trim() ? `/track?ref=${encodeURIComponent(ref.trim())}` : '/track');
  };

  return (
    <>
      <section className="bg-navy-900 text-white">
        <div className="page-container grid gap-10 py-16 lg:grid-cols-2 lg:items-center lg:py-24">
          <div className="animate-fade-up">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-navy-800 px-3 py-1 text-xs font-medium text-brand-300">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> City-based parcel delivery
            </p>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              Send a parcel across the city, tracked from pickup to doorstep.
            </h1>
            <p className="mt-4 max-w-xl text-base text-navy-200">
              {siteConfig.name} handles bookings, pricing, dispatch and tracking so you always know where your parcel is.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/app/book" className={buttonClasses('primary', 'lg')}>
                Book a delivery <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link to="/track" className={buttonClasses('secondary', 'lg')}>
                Track a parcel
              </Link>
            </div>
          </div>

          <form onSubmit={onTrack} className="animate-fade-up rounded-2xl bg-white p-6 text-navy-900 shadow-xl" aria-label="Track a parcel">
            <h2 className="text-lg font-semibold">Track a parcel</h2>
            <p className="mt-1 text-sm text-navy-500">Enter your tracking reference. You will be asked to sign in to view the result.</p>
            <label htmlFor="home-ref" className="sr-only">
              Tracking reference
            </label>
            <div className="mt-4 flex gap-2">
              <input
                id="home-ref"
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                placeholder="Tracking reference"
                className="block w-full rounded-lg border border-navy-200 px-3 py-2 text-sm"
              />
              <button type="submit" className={buttonClasses('primary')} aria-label="Track">
                <Search className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="page-container py-16">
        <h2 className="text-2xl font-semibold text-navy-900">Built for dependable local delivery</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-5">
              <span className="inline-flex rounded-lg bg-brand-50 p-2 text-brand-700">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-semibold text-navy-900">{title}</h3>
              <p className="mt-1 text-sm text-navy-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-navy-50 py-16">
        <div className="page-container">
          <h2 className="text-2xl font-semibold text-navy-900">How it works</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s} className="card flex items-center gap-3 p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">{i + 1}</span>
                <span className="text-sm font-medium text-navy-800">{s}</span>
              </li>
            ))}
          </ol>
          <Link to="/how-it-works" className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
            Learn more <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
