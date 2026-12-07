import { api, cleanParams, unwrap } from './client';
import type { Delivery, Page, RiderSettableStatus } from '../types';
import type { ListParams } from './deliveries';

export const riderApi = {
  list: (params: ListParams = {}) =>
    unwrap<Page<Delivery>>(api.get('/rider/deliveries', { params: cleanParams({ ...params }) })),

  get: (id: number) => unwrap<Delivery>(api.get(`/rider/deliveries/${id}`)),

  updateStatus: (id: number, status: RiderSettableStatus, note?: string) =>
    unwrap<Delivery>(api.patch(`/rider/deliveries/${id}/status`, { status, note: note || null })),

  verifyCode: (id: number, code: string) =>
    unwrap<Delivery>(api.post(`/rider/deliveries/${id}/verify-code`, { code })),
};
