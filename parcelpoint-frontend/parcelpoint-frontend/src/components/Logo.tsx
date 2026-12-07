import { Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../config/site';

export default function Logo({ to = '/', light = false }: { to?: string; light?: boolean }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2" aria-label={`${siteConfig.name} home`}>
      <span className="rounded-lg bg-brand-600 p-1.5 text-white">
        <Package className="h-5 w-5" aria-hidden />
      </span>
      <span className={`text-lg font-semibold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
        {siteConfig.name}
      </span>
    </Link>
  );
}
