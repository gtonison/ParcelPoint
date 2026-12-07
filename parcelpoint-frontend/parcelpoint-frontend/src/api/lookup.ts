import type { Delivery, UserRole } from '../types';
import { adminApi } from './admin';
import { deliveriesApi } from './deliveries';
import { riderApi } from './rider';

const norm = (s: string) => s.trim().toUpperCase();

/**
 * The backend has no public "track by reference" endpoint: tracking is only available by
 * numeric delivery id to the signed-in owner/rider/admin. To support "Track a Parcel" we
 * resolve a tracking reference to a delivery id using the endpoints the signed-in role is
 * allowed to call.
 */
export async function findDeliveryByRef(role: UserRole, ref: string): Promise<Delivery | null> {
  const wanted = norm(ref);
  if (!wanted) return null;

  if (role === 'admin') {
    const result = await adminApi.listDeliveries({ tracking_ref: ref.trim(), page_size: 100 });
    return result.items.find((d) => norm(d.tracking_ref) === wanted) ?? null;
  }

  const fetchPage = (page: number) =>
    role === 'rider'
      ? riderApi.list({ page, page_size: 100 })
      : deliveriesApi.listMine({ page, page_size: 100 });

  const maxPages = 10;
  for (let page = 1; page <= maxPages; page++) {
    const result = await fetchPage(page);
    const match = result.items.find((d) => norm(d.tracking_ref) === wanted);
    if (match) return match;
    if (page * result.page_size >= result.total) break;
  }
  return null;
}
