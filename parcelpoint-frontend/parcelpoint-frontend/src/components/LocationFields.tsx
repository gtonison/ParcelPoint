import { LocateFixed } from 'lucide-react';
import { useState } from 'react';
import Button from './ui/Button';
import { Input } from './ui/FormFields';

export interface LocationValue {
  address: string;
  lat: string;
  lng: string;
}
export interface LocationErrors {
  address?: string;
  lat?: string;
  lng?: string;
}

export const emptyLocation: LocationValue = { address: '', lat: '', lng: '' };

/** Mirrors backend validation: address 3–255 chars, lat in [-90, 90], lng in [-180, 180]. */
export function validateLocation(v: LocationValue, needAddress: boolean): LocationErrors {
  const errors: LocationErrors = {};
  if (needAddress) {
    const a = v.address.trim();
    if (a.length < 3) errors.address = 'Enter an address (at least 3 characters).';
    else if (a.length > 255) errors.address = 'Address must be 255 characters or fewer.';
  }
  const lat = Number(v.lat);
  if (v.lat.trim() === '' || Number.isNaN(lat)) errors.lat = 'Enter a latitude.';
  else if (lat < -90 || lat > 90) errors.lat = 'Latitude must be between -90 and 90.';
  const lng = Number(v.lng);
  if (v.lng.trim() === '' || Number.isNaN(lng)) errors.lng = 'Enter a longitude.';
  else if (lng < -180 || lng > 180) errors.lng = 'Longitude must be between -180 and 180.';
  return errors;
}

interface Props {
  legend: string;
  value: LocationValue;
  onChange: (v: LocationValue) => void;
  errors?: LocationErrors;
  showAddress?: boolean;
}

export default function LocationFields({ legend, value, onChange, errors = {}, showAddress = true }: Props) {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Your browser does not support location.');
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ ...value, lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) });
        setLocating(false);
      },
      () => {
        setGeoError('Could not get your location. Enter the coordinates manually.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <fieldset className="space-y-4">
      <legend className="text-base font-semibold text-navy-900">{legend}</legend>
      {showAddress && (
        <Input label="Address" value={value.address} onChange={(e) => onChange({ ...value, address: e.target.value })} error={errors.address} maxLength={255} />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Latitude" inputMode="decimal" placeholder="e.g. 4.815600" value={value.lat} onChange={(e) => onChange({ ...value, lat: e.target.value })} error={errors.lat} />
        <Input label="Longitude" inputMode="decimal" placeholder="e.g. 7.049800" value={value.lng} onChange={(e) => onChange({ ...value, lng: e.target.value })} error={errors.lng} />
      </div>
      <div>
        <Button size="sm" variant="secondary" loading={locating} onClick={useMyLocation} icon={<LocateFixed className="h-4 w-4" aria-hidden />}>
          Use my current location
        </Button>
        {geoError && <p className="mt-1 text-xs text-red-600">{geoError}</p>}
      </div>
    </fieldset>
  );
}
