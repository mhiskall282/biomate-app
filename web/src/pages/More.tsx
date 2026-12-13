import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, meApi, type Health } from '../api/client';
import { useAuth } from '../auth';
import { EmptyState, ErrorBox, PageHeader } from '../components/ui';
import { deleteAllData } from '../data/store';
import { useSettings, type TextSize } from '../settings';

export function More() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader title="More" />
      <ul className="cards">
        <li>
          {user ? (
            <Link className="card card-link" to="/account">👤 <strong>My account</strong><span className="muted">{user.displayName} · backup, password, your data</span></Link>
          ) : (
            <Link className="card card-link" to="/sign-in">👤 <strong>Sign in</strong><span className="muted">Back up your progress and use AI help</span></Link>
          )}
        </li>
        {user?.isStaff && (
          <li><Link className="card card-link" to="/admin">🛡️ <strong>Administration</strong><span className="muted">{user.roleName}: the admin areas your role gives you</span></Link></li>
        )}
        <li><Link className="card card-link" to="/models">🧊 <strong>3D models</strong><span className="muted">Explore cells, DNA and organs in 3D</span></Link></li>
        <li><Link className="card card-link" to="/trials">📋 <strong>My Trials</strong><span className="muted">Saved lab results and reports</span></Link></li>
        <li><Link className="card card-link" to="/translate">🗣️ <strong>Translate</strong><span className="muted">Twi, Fante, Ewe, Ga, Dagbani, Gurene, Kusaal</span></Link></li>
        <li><Link className="card card-link" to="/identify">📷 <strong>Identify a specimen</strong><span className="muted">Photo identification with AI</span></Link></li>
        <li><Link className="card card-link" to="/glossary">📖 <strong>Glossary</strong><span className="muted">Offline biology terms</span></Link></li>
        <li><Link className="card card-link" to="/settings">⚙️ <strong>Settings</strong><span className="muted">Text size, contrast, your data</span></Link></li>
        <li><Link className="card card-link" to="/privacy">🔒 <strong>Privacy</strong><span className="muted">What BioMate stores and your rights</span></Link></li>
      </ul>
    </>
  );
}

const SIZES: { value: TextSize; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
  { value: 'xlarge', label: 'Extra large' },
];

export function Settings() {
  const { settings, update: updateLocal, reset } = useSettings();
  const { user, setUser, signOut } = useAuth();
  // Signed-in learners keep text size and contrast on their account too (best effort; local always applies).
  const update = (patch: Partial<typeof settings>) => {
    updateLocal(patch);
    if (!user) return;
    const accountPatch = { ...(patch.textSize ? { textSize: patch.textSize } : {}), ...(patch.highContrast !== undefined ? { highContrast: patch.highContrast } : {}) };
    meApi
      .update({ settings: accountPatch })
      .then((r) => setUser(r.user))
      .catch((err: unknown) => console.warn('Could not save settings to account', err instanceof Error ? err.message : err));
  };
  const [health, setHealth] = useState<Health | 'unreachable'>();
  const [confirming, setConfirming] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [wipeError, setWipeError] = useState<string>();

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth('unreachable'));
  }, []);

  async function wipe() {
    setWipeError(undefined);
    setWiping(true);
    try {
      if (user) {
        await signOut(); // ends the session and wipes the device; the account keeps its backup
      } else {
        await deleteAllData();
        reset(); // returns to the Welcome screen; only after the data is really gone
      }
    } catch (err) {
      setWiping(false);
      setWipeError(
        err instanceof Error && err.message === 'blocked'
          ? 'BioMate is open in another tab or window. Close it, then try again.'
          : "Couldn't delete your data. Please try again.",
      );
    }
  }

  const feature = (on: boolean | undefined) => (on ? '✅ available' : '❌ not available');

  return (
    <>
      <PageHeader title="Settings" back={{ to: '/more', label: 'More' }} />
      <section className="card form">
        <fieldset>
          <legend>Text size</legend>
          {SIZES.map((s) => (
            <label key={s.value} className="option">
              <input type="radio" name="textSize" checked={settings.textSize === s.value} onChange={() => update({ textSize: s.value })} />
              {s.label}
            </label>
          ))}
        </fieldset>
        <label className="option">
          <input type="checkbox" checked={settings.highContrast} onChange={(e) => update({ highContrast: e.target.checked })} />
          High contrast
        </label>
      </section>

      <section className="card">
        <h2>Online features</h2>
        {health === undefined && <p className="muted">Checking…</p>}
        {health === 'unreachable' && <p className="muted">Can&apos;t reach the BioMate server right now (you may be offline).</p>}
        {health && health !== 'unreachable' && (
          <ul className="list">
            <li>AI tutor, quizzes and identification: {feature(health.features.ai)}</li>
            <li>Translation: {feature(health.features.translate)}</li>
            <li>Video suggestions: {feature(health.features.videos)}</li>
          </ul>
        )}
      </section>

      <section className="card">
        <h2>Your data</h2>
        <p className="muted">
          {user
            ? 'Your progress is stored on this device and backed up to your account. Signing out removes it from this device.'
            : 'Your progress, trials and settings are stored only on this device.'}{' '}
          Questions and photos you send for AI help are processed by the BioMate server and OpenAI to produce an answer. See the{' '}
          <Link to="/privacy">privacy notice</Link>.
        </p>
        {wipeError && <ErrorBox message={wipeError} />}
        {confirming ? (
          <div className="actions">
            <button
              type="button"
              className="btn btn-danger"
              disabled={wiping}
              onClick={() => void wipe()}
            >
              {wiping ? 'Deleting…' : 'Yes, delete everything'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
            {user ? 'Sign out and remove data from this device' : 'Delete all my data'}
          </button>
        )}
      </section>
      <p className="muted small">BioMate {import.meta.env.VITE_APP_VERSION ?? '1.1.0'}</p>
    </>
  );
}

export function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <EmptyState title="That page doesn't exist.">
        <Link className="btn" to="/">
          Go home
        </Link>
      </EmptyState>
    </>
  );
}
