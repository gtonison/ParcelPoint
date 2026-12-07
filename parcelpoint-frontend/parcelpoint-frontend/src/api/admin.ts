import { api, cleanParams, unwrap } from './client';
import type { Delivery, DeliveryStatus, Page, RegisterPayload, RiderUpdatePayload, Stats, User } from '../types';

export interface AdminDeliveryParams {
  status?: DeliveryStatus | '';
  customer_id?: number | '';
  rider_id?: number | '';
  tracking_ref?: string;
  page?: number;
  page_size?: number;
}

export const adminApi = {
  stats: () => unwrap<Stats>(api.get('/admin/stats')),

  listRiders: (params: { is_active?: boolean | ''; page?: number; page_size?: number } = {}) =>
    unwrap<Page<User>>(api.get('/admin/riders', { params: cleanParams({ ...params }) })),

  createRider: (data: RegisterPayload) => unwrap<User>(api.post('/admin/riders', data)),

  updateRider: (id: number, data: RiderUpdatePayload) => unwrap<User>(api.patch(`/admin/riders/${id}`, data)),

  listCustomers: (page = 1, pageSize = 20) =>
    unwrap<Page<User>>(api.get('/admin/customers', { params: { page, page_size: pageSize } })),

  listDeliveries: (params: AdminDeliveryParams = {}) =>
    unwrap<Page<Delivery>>(api.get('/admin/deliveries', { params: cleanParams({ ...params }) })),

  assign: (deliveryId: number, riderId: number) =>
    unwrap<Delivery>(api.post(`/admin/deliveries/${deliveryId}/assign`, { rider_id: riderId })),
};
