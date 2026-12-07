# ParcelPoint Frontend

React + TypeScript + Vite + Tailwind CSS + React Router + Axios + Lucide, connected to the ParcelPoint FastAPI backend (`/api/v1`).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
```

## Environment variables

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | API base URL used by the browser. Dev: `/api/v1` (proxied by Vite). Production: see CORS below. Falls back to `https://parcelpoint.onrender.com/api/v1` if unset. |
| `VITE_PROXY_TARGET` | Dev-server proxy target (default `https://parcelpoint.onrender.com`). Not bundled. |

Copy `.env.example` to `.env` (already done). No secrets belong in the frontend: Paystack keys, SMTP and JWT secrets stay on the backend.

## Backend gaps and required backend settings

I did not modify the backend. These are the things that block or limit functionality:

1. **No CORS middleware** in `main.py`. A browser app on another origin will be blocked. Dev works through the Vite proxy. For production either add `CORSMiddleware` allowing your frontend origin, or serve the frontend and proxy `/api/*` to the backend on the same host (e.g. a Vercel/Netlify rewrite) and keep `VITE_API_BASE_URL=/api/v1`.
2. **Paystack return URL.** Set `PAYSTACK_CALLBACK_URL=<frontend-origin>/app/payments/callback`. The callback page reads `reference` / `trxref` and calls `POST /payments/verify`; success is shown only from that response.
3. **Verification email link.** It points at `BACKEND_PUBLIC_URL` (the backend's own HTML page), so users never reach the frontend `/verify-email` screen. The frontend page is ready (`/verify-email?token=...`, calls `GET /auth/verify-email`); to use it, change the link in the email to the frontend URL.
4. **No public tracking endpoint.** Tracking needs login and a numeric delivery id. "Track a Parcel" therefore asks the user to sign in, finds the tracking reference among the deliveries their role can list, then calls `/deliveries/{id}/tracking`.
5. **No geocoding.** Quotes need coordinates, so booking asks for latitude/longitude (with a "use my location" button). A geocoding/address-search endpoint would greatly improve booking.
6. **Delivery code is shown once** (booking response only). The frontend keeps it in `sessionStorage` for that tab; it cannot be retrieved later.
7. **No profile / password update endpoint** for the current user, so Profile is read-only.
8. **No payment status on deliveries and no per-delivery payment endpoint.** The delivery page finds payments in the payment history (latest 100).
9. **No customer or rider statistics endpoints.** Their dashboards derive counts from the latest 100 deliveries.
10. **Assumptions to verify** (service files were not provided): admins can read `/deliveries/{id}` and `/deliveries/{id}/tracking`; cancellation is offered for `pending`/`assigned`; rider transitions offered are assigned→picked_up, picked_up→in_transit/failed, in_transit→failed, plus delivery-code verification (the backend remains the authority and its error is shown).
11. Tokens last 60 minutes with no refresh endpoint; on a 401 the user is signed out with a notice.
12. The Render free tier may take about a minute to wake; the API timeout is 60 s.

## Structure

```
src/
  api/          client (axios, auth header, 401 + error handling), auth, deliveries, payments, rider, admin, lookup
  components/   ui/ (Button, FormFields, DataTable, Modal, StatusBadge, Feedback, Pagination, Layout), DeliveryInfo,
                DeliveryTracking, TrackingTimeline, LocationFields, QuoteSummary, AssignRiderModal, ProtectedRoute, Logo
  config/       site.ts  (editable placeholders: email, phone, address)
  context/      AuthContext, ToastContext
  hooks/        useFetch, usePayNow
  layouts/      PublicLayout, DashboardLayout
  pages/        public/, customer/, rider/, admin/, shared/
  types/        backend schema types
  utils/        format, storage
```

Routes: public `/`, `/about`, `/services`, `/how-it-works`, `/track`, `/contact`, `/login`, `/register`, `/verify-email`;
customer `/app/*`; rider `/rider/*`; admin `/admin/*` (all role-protected).
