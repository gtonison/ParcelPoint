import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { siteConfig } from '../../config/site';

const rows = [
  { icon: Mail, label: 'Email', value: siteConfig.supportEmail },
  { icon: Phone, label: 'Phone', value: siteConfig.supportPhone },
  { icon: MapPin, label: 'Office', value: siteConfig.officeAddress },
  { icon: Clock, label: 'Business hours', value: siteConfig.businessHours },
];

export default function ContactPage() {
  return (
    <div className="page-container max-w-3xl py-14">
      <h1 className="text-3xl font-semibold text-navy-900">Contact</h1>
      <p className="mt-3 text-navy-600">Reach the {siteConfig.name} team using the details below.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="card flex gap-3 p-5">
            <span className="h-fit rounded-lg bg-brand-50 p-2 text-brand-700">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm text-navy-500">{label}</p>
              <p className="font-medium text-navy-900">{value}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-navy-500">Edit these values in src/config/site.ts. The backend has no contact-form endpoint, so no form is provided.</p>
    </div>
  );
}
