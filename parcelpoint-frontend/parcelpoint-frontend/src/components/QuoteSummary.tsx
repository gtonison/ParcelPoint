import type { QuoteResponse } from '../types';
import { formatKm, formatNaira } from '../utils/format';
import { Card, DetailRow } from './ui/Layout';

export default function QuoteSummary({ quote }: { quote: QuoteResponse }) {
  return (
    <Card title="Price quote">
      <dl className="divide-y divide-navy-100">
        <DetailRow label="Distance">{formatKm(quote.distance_km)}</DetailRow>
        <DetailRow label="Base fee">{formatNaira(quote.base_fee)}</DetailRow>
        <DetailRow label="Price per km">{formatNaira(quote.price_per_km)}</DetailRow>
        <DetailRow label="Total price">
          <span className="text-lg font-semibold text-navy-900">{formatNaira(quote.price_ngn)}</span>
        </DetailRow>
      </dl>
    </Card>
  );
}
