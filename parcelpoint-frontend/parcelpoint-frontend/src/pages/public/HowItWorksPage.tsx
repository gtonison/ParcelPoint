import { Link } from 'react-router-dom';
import { buttonClasses } from '../../components/ui/Button';

const steps = [
  { title: 'Create and verify your account', text: 'Register as a customer, then confirm your email address using the verification email we send you.' },
  { title: 'Enter pickup and drop-off', text: 'Provide the addresses and their map coordinates, plus sender, recipient and parcel details.' },
  { title: 'Review your quote', text: 'See the distance and the price. Nothing is booked until you confirm.' },
  { title: 'Confirm the booking', text: 'You receive a tracking reference and a 4-digit delivery code. Keep the code — it is shown only once.' },
  { title: 'Pay securely', text: 'You are redirected to Paystack to pay. Your payment is only marked successful after ParcelPoint verifies it with Paystack.' },
  { title: 'A rider is assigned and delivers', text: 'Track progress in your dashboard. Give the delivery code to your recipient so the rider can complete the delivery.' },
];

export default function HowItWorksPage() {
  return (
    <div className="page-container max-w-3xl py-14">
      <h1 className="text-3xl font-semibold text-navy-900">How it works</h1>
      <ol className="mt-8 space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="card flex gap-4 p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">{i + 1}</span>
            <div>
              <h2 className="font-semibold text-navy-900">{s.title}</h2>
              <p className="mt-1 text-sm text-navy-600">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link to="/register" className={buttonClasses('primary', 'lg', 'mt-8')}>
        Get started
      </Link>
    </div>
  );
}
