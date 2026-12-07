import { Link } from 'react-router-dom';
import { Calculator, MapPinned, PackageCheck, UserCheck } from 'lucide-react';
import { buttonClasses } from '../../components/ui/Button';

const services = [
  { icon: PackageCheck, title: 'On-demand parcel delivery', text: 'Book a delivery between two addresses in the city. Describe the parcel and provide sender and recipient contacts.' },
  { icon: Calculator, title: 'Instant quotes', text: 'Get the distance, base fee, price per kilometre and total price before you commit to a booking.' },
  { icon: MapPinned, title: 'Delivery tracking', text: 'Follow your parcel through every status change with timestamps and rider notes.' },
  { icon: UserCheck, title: 'Verified hand-over', text: 'Deliveries are completed when the rider verifies the 4-digit delivery code issued at booking.' },
];

export default function ServicesPage() {
  return (
    <div className="page-container py-14">
      <h1 className="text-3xl font-semibold text-navy-900">Services</h1>
      <p className="mt-3 max-w-2xl text-navy-600">Everything you need to send and follow a parcel inside the city.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {services.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card flex gap-4 p-6">
            <span className="h-fit rounded-lg bg-brand-50 p-2 text-brand-700">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-semibold text-navy-900">{title}</h2>
              <p className="mt-1 text-sm text-navy-600">{text}</p>
            </div>
          </div>
        ))}
      </div>
      <Link to="/app/book" className={buttonClasses('primary', 'lg', 'mt-8')}>
        Book a delivery
      </Link>
    </div>
  );
}
