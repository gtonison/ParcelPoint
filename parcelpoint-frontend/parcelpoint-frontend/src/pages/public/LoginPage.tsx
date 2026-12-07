import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/auth';
import { errorMessage } from '../../api/client';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLE_HOME } from '../../utils/format';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  if (user) return <Navigate to={from ?? ROLE_HOME[user.role]} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const me = await login(email.trim().toLowerCase(), password);
      navigate(from ?? ROLE_HOME[me.role], { replace: true });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      const res = await authApi.resendVerification(email.trim().toLowerCase());
      notify('success', res.message);
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const looksUnverified = formError ? /verif/i.test(formError) : false;

  return (
    <div className="mx-auto w-full max-w-md px-4 py-14">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-navy-900">Log in</h1>
        <p className="mt-1 text-sm text-navy-500">Welcome back to ParcelPoint.</p>

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900" role="alert">
              <p>{formError}</p>
              {looksUnverified && (
                <Button size="sm" variant="secondary" className="mt-2" loading={resending} onClick={resend} disabled={!email.trim()}>
                  Resend verification email
                </Button>
              )}
            </div>
          )}
          <Input label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
          <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
          <Button type="submit" className="w-full" loading={loading}>
            Log in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-navy-600">
          New to ParcelPoint?{' '}
          <Link to="/register" className="font-medium text-brand-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
