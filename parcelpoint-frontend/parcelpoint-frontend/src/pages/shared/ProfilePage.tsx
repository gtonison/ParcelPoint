import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import { ActiveBadge } from '../../components/ui/StatusBadge';
import { Card, DetailRow, PageHeader } from '../../components/ui/Layout';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';

/**
 * Read-only: the backend exposes GET /auth/me but no endpoint for customers, riders or the
 * current user to update their own profile or password.
 */
export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <>
      <PageHeader title="Profile" description="Your account details." />
      <Card>
        <dl className="divide-y divide-navy-100">
          <DetailRow label="Full name">{user.full_name}</DetailRow>
          <DetailRow label="Email">{user.email}</DetailRow>
          <DetailRow label="Phone">{user.phone || '—'}</DetailRow>
          <DetailRow label="Role">
            <span className="capitalize">{user.role}</span>
          </DetailRow>
          <DetailRow label="Status">
            <ActiveBadge active={user.is_active} />
          </DetailRow>
          <DetailRow label="Member since">{formatDate(user.created_at)}</DetailRow>
        </dl>
        <p className="mt-4 rounded-lg bg-navy-50 p-3 text-xs text-navy-500">
          Profile editing is not available because the ParcelPoint API has no endpoint for updating your own details. Contact an administrator for changes.
        </p>
      </Card>
      <Button
        className="mt-6"
        variant="secondary"
        icon={<LogOut className="h-4 w-4" aria-hidden />}
        onClick={() => {
          logout();
          navigate('/login', { replace: true });
        }}
      >
        Log out
      </Button>
    </>
  );
}
