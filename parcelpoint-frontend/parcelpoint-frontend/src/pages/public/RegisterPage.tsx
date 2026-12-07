import { MailCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/auth';
import { errorMessage } from '../../api/client';
import Button, { buttonClasses } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';
import { useToast } from '../../context/ToastContext';

interface Values {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
}

export default function RegisterPage() {
  const { notify } = useToast();
  const [v, setV] = useState<Values>({ full_name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!v.full_name.trim()) next.full_name = 'Enter your full name.';
    else if (v.full_name.trim().length > 120) next.full_name = 'Name must be 120 characters or fewer.';
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) next.email = 'Enter a valid email address.';
    if (v.phone.trim().length > 30) next.phone = 'Phone number must be 30 characters or fewer.';
    if (v.password.length < 8) next.password = 'Password must be at least 8 characters.';
    else if (v.password.length > 128) next.password = 'Password must be 128 characters or fewer.';
    if (v.confirm !== v.password) next.confirm = 'Passwords do not match.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const email = v.email.trim().toLowerCase();
      await authApi.register({
        email,
        password: v.password,
        full_name: v.full_name.trim(),
        phone: v.phone.trim() || null,
      });
      setRegisteredEmail(email);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!registeredEmail) return;
    setResending(true);
    try {
      const res = await authApi.resendVerification(registeredEmail);
      notify('success', res.message);
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setResending(false);
    }
  };

  if (registeredEmail) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-14">
        <div className="card p-6 text-center sm:p-8">
          <span className="mx-auto inline-flex rounded-full bg-brand-50 p-3 text-brand-700">
            <MailCheck className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-xl font-semibold text-navy-900">Check your email</h1>
          <p className="mt-2 text-sm text-navy-600">
            Your account has been created but is <strong>not verified yet</strong>. We sent a verification link to{' '}
            <span className="font-medium">{registeredEmail}</span>. Verify your email, then log in.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link to="/login" className={buttonClasses('primary')}>
              Go to log in
            </Link>
            <Button variant="secondary" loading={resending} onClick={resend}>
              Resend verification email
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-14">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-navy-900">Create your account</h1>
        <p className="mt-1 text-sm text-navy-500">Customer accounts must verify their email before logging in.</p>

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900" role="alert">
              {formError}
            </p>
          )}
          <Input label="Full name" autoComplete="name" value={v.full_name} onChange={set('full_name')} error={errors.full_name} />
          <Input label="Email" type="email" autoComplete="email" value={v.email} onChange={set('email')} error={errors.email} />
          <Input label="Phone (optional)" type="tel" autoComplete="tel" value={v.phone} onChange={set('phone')} error={errors.phone} />
          <Input label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." value={v.password} onChange={set('password')} error={errors.password} />
          <Input label="Confirm password" type="password" autoComplete="new-password" value={v.confirm} onChange={set('confirm')} error={errors.confirm} />
          <Button type="submit" className="w-full" loading={loading}>
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-navy-600">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
