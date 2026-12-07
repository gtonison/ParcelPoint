import { Link } from 'react-router-dom';
import { buttonClasses } from '../../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-brand-700">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-navy-900">Page not found</h1>
      <p className="mt-2 text-navy-600">The page you are looking for does not exist.</p>
      <Link to="/" className={buttonClasses('primary', 'md', 'mt-6')}>
        Back to home
      </Link>
    </div>
  );
}
