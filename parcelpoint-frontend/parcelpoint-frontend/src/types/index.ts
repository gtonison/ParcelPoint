// Mirrors the backend Pydantic schemas (app/schemas/*.py) and enums (app/models/enums.py).

export type UserRole = 'customer' | 'rider' | 'admin';

export type DeliveryStatus =
  | 'pending'
  | 'assigned'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'failed';

export type PaymentStatus =
  | 'pending'
  | 'successful'
  | 'failed'
  | 'abandoned'
  | 'refunded'
  | 'partially_refunded';

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  phone?: string | null;
}

export interface RiderUpdatePayload {
  full_name?: string;
  phone?: string | null;
  password?: string;
  is_active?: boolean;
}

export interface QuoteRequest {
  pickup_lat: number;
  pickup_lng: number;
  dropoff_lat: number;
  dropoff_lng: number;
}

export interface QuoteResponse {
  distance_km: number;
  base_fee: number;
  price_per_km: number;
  price_ngn: number;
  currency: string;
}

export interface DeliveryCreate extends QuoteRequest {
  pickup_address: string;
  dropoff_address: string;
  sender_name: string;
  sender_phone: string;
  recipient_name: string;
  recipient_phone: string;
  parcel_description: string;
}

export interface Delivery {
  id: number;
  tracking_ref: string;
  customer_id: number;
  rider_id: number | null;
  pickup_address: string;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_address: string;
  dropoff_lat: number;
  dropoff_lng: number;
  sender_name: string;
  sender_phone: string;
  recipient_name: string;
  recipient_phone: string;
  parcel_description: string;
  distance_km: number;
  price_ngn: number;
  status: DeliveryStatus;
  created_at: string;
  updated_at: string;
}

export interface DeliveryBooked extends Delivery {
  delivery_code: string;
}

export interface TrackingEvent {
  previous_status: DeliveryStatus | null;
  new_status: DeliveryStatus;
  changed_by_id: number;
  note: string | null;
  created_at: string;
}

export interface Tracking {
  tracking_ref: string;
  status: DeliveryStatus;
  events: TrackingEvent[];
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface Stats {
  total_deliveries: number;
  by_status: Record<string, number>;
  total_customers: number;
  total_riders: number;
  active_riders: number;
  revenue_delivered_ngn: number;
  average_distance_km: number;
}

export interface PaymentInitialize {
  authorization_url: string;
  access_code: string;
  reference: string;
  amount_kobo: number;
  currency: string;
}

export interface Payment {
  id: number;
  delivery_id: number;
  customer_id: number;
  reference: string;
  amount_kobo: number;
  currency: string;
  status: PaymentStatus;
  gateway: string;
  gateway_transaction_id: string | null;
  failure_reason: string | null;
  paid_at: string | null;
  refunded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentVerification {
  message: string;
  payment: Payment;
}

export interface PaymentList {
  items: Payment[];
  total: number;
}

export type RiderSettableStatus = 'picked_up' | 'in_transit' | 'failed';
