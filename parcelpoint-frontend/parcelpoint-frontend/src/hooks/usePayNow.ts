import { useState } from 'react';
import { errorMessage } from '../api/client';
import { paymentsApi } from '../api/payments';
import { useToast } from '../context/ToastContext';

/**
 * Step 1–3 of the payment flow: ask the backend to initialise a Paystack transaction, then
 * redirect the browser to the returned authorization_url. Success is NEVER assumed here;
 * it is only established by POST /payments/verify on the callback page.
 */
export function usePayNow() {
  const { notify } = useToast();
  const [paying, setPaying] = useState(false);

  const pay = async (deliveryId: number) => {
    setPaying(true);
    try {
      const init = await paymentsApi.initialize(deliveryId);
      let url: URL;
      try {
        url = new URL(init.authorization_url);
      } catch {
        throw new Error('The payment link returned by the server is invalid.');
      }
      if (url.protocol !== 'https:') throw new Error('The payment link returned by the server is not secure.');
      window.location.assign(url.toString());
    } catch (e) {
      notify('error', errorMessage(e));
      setPaying(false);
    }
  };

  return { pay, paying };
}
