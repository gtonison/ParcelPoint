import { CheckCircle2, XCircle } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/auth';
import { errorMessage } from '../../api/client';
import Button, { buttonClasses } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';
import { Spinner } from '../../components/ui/Feedback';
import { useToast } from '../../context/ToastContext';

type State = 'idle' | 'verifying' | 'success' | 'error';

/**
 * Handles /verify-email?token=...
 * Calls GET /auth/verify-email?token=... on the backend. The backend answers with an HTML
 * success page (200); any non-2xx JSON error is shown to the user.
 *
 * NOTE: the link inside the verification email points at BACKEND_PUBLIC_URL, so this page
 * is only reached if the backend's email link is changed to point at the frontend.
 */
export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { notify } = useToast();
  const [state, setState] = useState<State>(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState<string | null>(null);
  const started = useRef(false);

  const [email, setEmail] = useState('');
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true; // verification tokens are single-use; never fire twice (StrictMode)
    authApi
      .verifyEmail(token)
      .then(() => setState('success'))
      .catch((e: unknown) => {
        setMessage(errorMessage(e));
        setState('error');
      });
  }, [token]);

  const resend = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      notify('error', 'Enter a valid email address.');
      return;
    }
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

  return (
    <div className="mx-auto w-full max-w-md px-4 py-14">
      <div className="card p-6 text-center sm:p-8">
        {state === 'verifying' && <Spinner label="Verifying your email…" />}

        {state === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" aria-hidden />
            <h1 className="mt-4 text-xl font-semibold text-navy-900">Email verified</h1>
            <p className="mt-2 text-sm text-navy-600">Your ParcelPoint account is verified. You can now log in.</p>
            <Link to="/login" className={buttonClasses('primary', 'md', 'mt-6')}>
              Log in
            </Link>
          </>
        )}

        {(state === 'error' || state === 'idle') && (
          <>
            {state === 'error' && <XCircle className="mx-auto h-10 w-10 text-red-600" aria-hidden />}
            <h1 className="mt-4 text-xl font-semibold text-navy-900">{state === 'error' ? 'Verification failed' : 'Verify your email'}</h1>
            <p className="mt-2 text-sm text-navy-600">
              {state === 'error' ? message : 'Open the verification link from your email, or request a new one below.'}
            </p>
            <form onSubmit={resend} className="mt-6 space-y-3 text-left">
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Button type="submit" className="w-full" loading={resending}>
                Resend verification email
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
