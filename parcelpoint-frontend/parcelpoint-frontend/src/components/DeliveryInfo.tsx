import { ExternalLink } from 'lucide-react';
import type { Delivery } from '../types';
import { formatDateTime, formatKm, formatNaira, mapsLink } from '../utils/format';
import { Card, DetailRow } from './ui/Layout';
import { DeliveryStatusBadge } from './ui/StatusBadge';

function MapLink({ lat, lng }: { lat: number; lng: number }) {
  return (
    <a
      href={mapsLink(lat, lng)}
      target="_blank"
      rel="noopener noreferrer"
      className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
    >
      Open in maps <ExternalLink className="h-3 w-3" aria-hidden />
    </a>
  );
}

/** Read-only summary of a delivery. Only shows fields returned by the backend (DeliveryOut). */
export default function DeliveryInfo({ delivery: d }: { delivery: Delivery }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Shipment">
        <dl className="divide-y divide-navy-100">
          <DetailRow label="Tracking reference">
            <span className="font-mono">{d.tracking_ref}</span>
          </DetailRow>
          <DetailRow label="Status">
            <DeliveryStatusBadge status={d.status} />
          </DetailRow>
          <DetailRow label="Parcel">{d.parcel_description}</DetailRow>
          <DetailRow label="Distance">{formatKm(d.distance_km)}</DetailRow>
          <DetailRow label="Price">{formatNaira(d.price_ngn)}</DetailRow>
          <DetailRow label="Rider">{d.rider_id ? `Rider #${d.rider_id}` : 'Not assigned yet'}</DetailRow>
          <DetailRow label="Booked">{formatDateTime(d.created_at)}</DetailRow>
          <DetailRow label="Last updated">{formatDateTime(d.updated_at)}</DetailRow>
        </dl>
      </Card>

      <div className="space-y-6">
        <Card title="Pickup">
          <dl className="divide-y divide-navy-100">
            <DetailRow label="Address">
              {d.pickup_address}
              <MapLink lat={d.pickup_lat} lng={d.pickup_lng} />
            </DetailRow>
            <DetailRow label="Sender">{d.sender_name}</DetailRow>
            <DetailRow label="Sender phone">
              <a href={`tel:${d.sender_phone}`} className="text-brand-700 hover:underline">
                {d.sender_phone}
              </a>
            </DetailRow>
          </dl>
        </Card>
        <Card title="Drop-off">
          <dl className="divide-y divide-navy-100">
            <DetailRow label="Address">
              {d.dropoff_address}
              <MapLink lat={d.dropoff_lat} lng={d.dropoff_lng} />
            </DetailRow>
            <DetailRow label="Recipient">{d.recipient_name}</DetailRow>
            <DetailRow label="Recipient phone">
              <a href={`tel:${d.recipient_phone}`} className="text-brand-700 hover:underline">
                {d.recipient_phone}
              </a>
            </DetailRow>
          </dl>
        </Card>
      </div>
    </div>
  );
}
