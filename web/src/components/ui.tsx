import { useEffect, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import type { BadgeInfo } from '../logic/gamification';
import { useOnline } from '../hooks';

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <p className="spinner" role="status" aria-live="polite">
      <span className="spinner-dot" aria-hidden="true" /> {label}
    </p>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-box" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, back }: { title: string; subtitle?: string; back?: { to: string; label: string } }) {
  useEffect(() => {
    document.title = `${title} · BioMate`;
  }, [title]);
  return (
    <header className="page-header">
      {back && (
        <NavLink to={back.to} className="back-link">
          ← {back.label}
        </NavLink>
      )}
      <h1>{title}</h1>
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </header>
  );
}

export function BadgeToast({ badges }: { badges: BadgeInfo[] }) {
  if (badges.length === 0) return null;
  return (
    <div className="toast" role="status">
      🏅 Badge unlocked: {badges.map((b) => b.title).join(', ')}
    </div>
  );
}

const NAV = [
  { to: '/', label: 'Home', icon: '🏠', end: true },
  { to: '/topics', label: 'Topics', icon: '📚', end: false },
  { to: '/labs', label: 'Labs', icon: '🧪', end: false },
  { to: '/tutor', label: 'Tutor', icon: '💬', end: false },
  { to: '/more', label: 'More', icon: '☰', end: false },
];

export function Layout() {
  const online = useOnline();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="app">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {!online && (
        <div className="offline-banner" role="status">
          You&apos;re offline. Topics, labs, your progress and the glossary still work. AI help needs internet.
        </div>
      )}
      <main id="main" key={pathname} tabIndex={-1}>
        <Outlet />
      </main>
      <nav className="bottom-nav" aria-label="Main">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
            <span aria-hidden="true">{n.icon}</span>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
