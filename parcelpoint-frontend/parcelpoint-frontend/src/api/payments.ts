import { api, unwrap } from './client';
import type { PaymentInitialize, PaymentList, PaymentVerification } from '../types';

export const paymentsApi = {
  initialize: (deliveryId: number) =>
    unwrap<PaymentInitialize>(api.post('/payments/initialize', { delivery_id: deliveryId })),

  // POST /payments/verify?reference=... (reference is a query parameter, not a JSON body)
  verify: (reference: string) =>
    unwrap<PaymentVerification>(api.post('/payments/verify', null, { params: { reference } })),

  history: (page = 1, pageSize = 20) =>
    unwrap<PaymentList>(api.get('/payments', { params: { page, page_size: pageSize } })),
};
