import { Calculator, CreditCard, LayoutDashboard, Package, PackagePlus, Truck, User, Users, History, Bike } from 'lucide-react';
import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout, { type NavItem } from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';

import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import ServicesPage from './pages/public/ServicesPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import TrackPage from './pages/public/TrackPage';
import ContactPage from './pages/public/ContactPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import VerifyEmailPage from './pages/public/VerifyEmailPage';
import NotFoundPage from './pages/public/NotFoundPage';
import ProfilePage from './pages/shared/ProfilePage';

import CustomerDashboard from './pages/customer/CustomerDashboard';
import BookDeliveryPage from './pages/customer/BookDeliveryPage';
import QuotePage from './pages/customer/QuotePage';
import CustomerDeliveriesPage from './pages/customer/CustomerDeliveriesPage';
import CustomerDeliveryDetail from './pages/customer/CustomerDeliveryDetail';
import PaymentsPage from './pages/customer/PaymentsPage';
import PaymentCallbackPage from './pages/customer/PaymentCallbackPage';

import RiderDashboard from './pages/rider/RiderDashboard';
import RiderHistory from './pages/rider/RiderHistory';
import RiderDeliveryDetail from './pages/rider/RiderDeliveryDetail';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminDeliveries from './pages/admin/AdminDeliveries';
import AdminDeliveryDetail from './pages/admin/AdminDeliveryDetail';
import AdminRiders from './pages/admin/AdminRiders';
import AdminCustomers from './pages/admin/AdminCustomers';

const customerNav: NavItem[] = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/book', label: 'Book a delivery', icon: PackagePlus },
  { to: '/app/quote', label: 'Get a quote', icon: Calculator },
  { to: '/app/deliveries', label: 'My deliveries', icon: Package },
  { to: '/app/payments', label: 'Payments', icon: CreditCard },
  { to: '/app/profile', label: 'Profile', icon: User },
];

const riderNav: NavItem[] = [
  { to: '/rider', label: 'Assigned deliveries', icon: Truck, end: true },
  { to: '/rider/history', label: 'History', icon: History },
  { to: '/rider/profile', label: 'Profile', icon: User },
];

const adminNav: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/deliveries', label: 'Deliveries', icon: Package },
  { to: '/admin/riders', label: 'Riders', icon: Bike },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/profile', label: 'Profile', icon: User },
];

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="how-it-works" element={<HowItWorksPage />} />
        <Route path="track" element={<TrackPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
      </Route>

      <Route element={<ProtectedRoute roles={['customer']} />}>
        <Route path="app" element={<DashboardLayout items={customerNav} roleLabel="Customer" />}>
          <Route index element={<CustomerDashboard />} />
          <Route path="book" element={<BookDeliveryPage />} />
          <Route path="quote" element={<QuotePage />} />
          <Route path="deliveries" element={<CustomerDeliveriesPage />} />
          <Route path="deliveries/:id" element={<CustomerDeliveryDetail />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="payments/callback" element={<PaymentCallbackPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['rider']} />}>
        <Route path="rider" element={<DashboardLayout items={riderNav} roleLabel="Rider" />}>
          <Route index element={<RiderDashboard />} />
          <Route path="history" element={<RiderHistory />} />
          <Route path="deliveries/:id" element={<RiderDeliveryDetail />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="admin" element={<DashboardLayout items={adminNav} roleLabel="Administrator" />}>
          <Route index element={<AdminDashboard />} />
          <Route path="deliveries" element={<AdminDeliveries />} />
          <Route path="deliveries/:id" element={<AdminDeliveryDetail />} />
          <Route path="riders" element={<AdminRiders />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
