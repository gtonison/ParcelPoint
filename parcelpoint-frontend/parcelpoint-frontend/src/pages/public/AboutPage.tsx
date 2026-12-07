import { siteConfig } from '../../config/site';

export default function AboutPage() {
  return (
    <div className="page-container max-w-3xl py-14">
      <h1 className="text-3xl font-semibold text-navy-900">About {siteConfig.name}</h1>
      <p className="mt-4 text-navy-700">
        {siteConfig.name} is a city-based parcel delivery platform. Customers book a delivery and get a distance-based price, administrators dispatch
        riders, and riders update each delivery until it is confirmed with a delivery code.
      </p>
      <h2 className="mt-8 text-xl font-semibold text-navy-900">What the platform does</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-navy-700">
        <li>Instant price quotes based on pickup and drop-off distance.</li>
        <li>Booking with sender, recipient and parcel details.</li>
        <li>Rider assignment by administrators.</li>
        <li>Status tracking with a timestamped history.</li>
        <li>Online payment through Paystack.</li>
      </ul>
      <div className="mt-8 rounded-lg border border-dashed border-navy-300 bg-navy-50 p-4 text-sm text-navy-600">
        : <span className="font-medium">making logistics easy and faster</span>
      </div>built in bonny for the world
    </div>
  );
}
