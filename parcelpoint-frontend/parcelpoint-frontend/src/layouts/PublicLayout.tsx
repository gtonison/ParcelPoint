import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import Logo from '../components/Logo';
import { buttonClasses } from '../components/ui/Button';
import { siteConfig } from '../config/site';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME } from '../utils/format';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/track', label: 'Track a parcel' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'text-brand-700' : 'text-navy-700 hover:text-navy-900'}`;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-30 border-b border-navy-100 bg-white/95 backdrop-blur">
        <div className="page-container flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Link to={ROLE_HOME[user.role]} className={buttonClasses('primary')}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className={buttonClasses('ghost')}>
                  Log in
                </Link>
                <Link to="/register" className={buttonClasses('primary')}>
                  Sign up
                </Link>
              </>
            )}
          </div>
          <button type="button" className="rounded p-2 text-navy-700 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <div className="border-t border-navy-100 bg-white px-4 pb-4 md:hidden">
            <nav className="flex flex-col py-2" aria-label="Mobile navigation">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className={linkClass} onClick={() => setOpen(false)}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
            <div className="flex gap-2">
              {user ? (
                <Link to={ROLE_HOME[user.role]} className={buttonClasses('primary', 'md', 'flex-1')} onClick={() => setOpen(false)}>
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className={buttonClasses('secondary', 'md', 'flex-1')} onClick={() => setOpen(false)}>
                    Log in
                  </Link>
                  <Link to="/register" className={buttonClasses('primary', 'md', 'flex-1')} onClick={() => setOpen(false)}>
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-navy-900 text-navy-200">
        <div className="page-container grid gap-8 py-10 sm:grid-cols-3">
          <div>
            <Logo light />
            <p className="mt-3 max-w-xs text-sm text-navy-300">{siteConfig.tagline}</p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Explore</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {links.slice(1).map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Contact</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>{siteConfig.supportEmail}</li>
              <li>{siteConfig.supportPhone}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-navy-800 py-4 text-center text-xs text-navy-400">
          © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
