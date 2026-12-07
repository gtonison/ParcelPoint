import { api, cleanParams, unwrap } from './client';
import type {
  Delivery,
  DeliveryBooked,
  DeliveryCreate,
  DeliveryStatus,
  Page,
  QuoteRequest,
  QuoteResponse,
  Tracking,
} from '../types';

export interface ListParams {
  status?: DeliveryStatus | '';
  page?: number;
  page_size?: number;
}

export const deliveriesApi = {
  quote: (data: QuoteRequest) => unwrap<QuoteResponse>(api.post('/deliveries/quote', data)),

  book: (data: DeliveryCreate) => unwrap<DeliveryBooked>(api.post('/deliveries', data)),

  listMine: (params: ListParams = {}) =>
    unwrap<Page<Delivery>>(api.get('/deliveries', { params: cleanParams({ ...params }) })),

  get: (id: number) => unwrap<Delivery>(api.get(`/deliveries/${id}`)),

  tracking: (id: number) => unwrap<Tracking>(api.get(`/deliveries/${id}/tracking`)),

  cancel: (id: number, note?: string) =>
    unwrap<Delivery>(api.post(`/deliveries/${id}/cancel`, note ? { note } : {})),
};
