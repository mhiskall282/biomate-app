import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiFailure, api, friendlyMessage, meApi, type SessionInfo, type SystemStatus } from '../api/client';
import { useAuth } from '../auth';
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';
import { useOnline } from '../hooks';

export const MIN_PASSWORD = 15;

/** Shows the server's own message for validation errors (it is written for people), else a friendly one. */
function messageFor(err: unknown): string {
  if (err instanceof ApiFailure && ['bad_request', 'weak_password', 'invalid_credentials', 'account_locked', 'account_disabled', 'username_taken', 'rate_limited', 'forbidden', 'last_admin'].includes(err.code)) {
    return err.message;
  }
  return friendlyMessage(err);
}

const fmt = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString() : '—');

function PasswordField({ id, label, value, onChange, autoComplete, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-row">
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} maxLength={128} required aria-describedby={hint ? `${id}-hint` : undefined} />
        <button type="button" className="btn btn-secondary btn-small" aria-pressed={show} onClick={() => setShow((s) => !s)}>
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="muted small">
          {hint}
        </p>
      )}
    </div>
  );
}

const NEW_PASSWORD_HINT = `At least ${MIN_PASSWORD} characters. A few unrelated words make a strong, memorable password (for example: "mango river cloud lamp"). Don't reuse a password from another site.`;

export function SignIn() {
  const { signIn, user } = useAuth();
  const online = useOnline();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<SystemStatus>();

  useEffect(() => {
    api.status().then(setStatus).catch(() => {});
  }, []);

  if (user) {
    return (
      <>
        <PageHeader title="Sign in" back={{ to: '/more', label: 'More' }} />
        <EmptyState title={`You're signed in as ${user.displayName}.`}>
          <Link className="btn" to="/account">
            Go to my account
          </Link>
        </EmptyState>
      </>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setBusy(true);
    try {
      const u = await signIn(username, password);
      navigate(u.mustChangePassword ? '/account' : u.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(messageFor(err));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Sign in" subtitle="Keep your progress safe and use AI help on any device." back={{ to: '/more', label: 'More' }} />
      <form className="card form" onSubmit={(e) => void submit(e)}>
        <div className="field">
          <label htmlFor="signin-username">Username</label>
          <input id="signin-username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={32} required />
        </div>
        <PasswordField id="signin-password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && <ErrorBox message={error} />}
        <button type="submit" className="btn btn-large" disabled={busy || !online}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        {!online && <p className="muted small">Signing in needs an internet connection.</p>}
      </form>
      <p className="muted small">
        No account? Ask your teacher or school administrator to create one for you.
        {status?.registrationOpen && (
          <>
            {' '}
            Or <Link to="/register">create your own account</Link>.
          </>
        )}{' '}
        Forgot your password? Your administrator can reset it. Read the <Link to="/privacy">privacy notice</Link>.
      </p>
    </>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const online = useOnline();
  const [status, setStatus] = useState<SystemStatus | 'error'>();
  const [form, setForm] = useState({ username: '', displayName: '', password: '', confirm: '', consent: false, guardianConsent: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    api.status().then(setStatus).catch(() => setStatus('error'));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    if (form.password !== form.confirm) return setError("The two passwords don't match.");
    if ([...form.password].length < MIN_PASSWORD) return setError(`Your password must be at least ${MIN_PASSWORD} characters.`);
    setBusy(true);
    try {
      await register({ username: form.username, displayName: form.displayName, password: form.password, consent: form.consent, guardianConsent: form.guardianConsent });
      navigate('/', { replace: true });
    } catch (err) {
      setError(messageFor(err));
      setBusy(false);
    }
  }

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <>
      <PageHeader title="Create an account" back={{ to: '/sign-in', label: 'Sign in' }} />
      {status === undefined && <Spinner />}
      {status === 'error' && <ErrorBox message={friendlyMessage(new ApiFailure('network', ''))} />}
      {status && status !== 'error' && !status.registrationOpen && (
        <EmptyState title="Sign-up is closed on this BioMate server.">
          <p className="muted">Ask your teacher or school administrator to create an account for you.</p>
        </EmptyState>
      )}
      {status && status !== 'error' && status.registrationOpen && (
        <form className="card form" onSubmit={(e) => void submit(e)}>
          <div className="field">
            <label htmlFor="reg-username">Username</label>
            <input id="reg-username" value={form.username} onChange={(e) => set({ username: e.target.value })} autoComplete="username" autoCapitalize="none" spellCheck={false} minLength={3} maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,31}" required aria-describedby="reg-username-hint" />
            <p id="reg-username-hint" className="muted small">
              3–32 letters, numbers, dots, dashes or underscores. Don&apos;t use your full name or phone number.
            </p>
          </div>
          <div className="field">
            <label htmlFor="reg-name">Display name</label>
            <input id="reg-name" value={form.displayName} onChange={(e) => set({ displayName: e.target.value })} maxLength={60} autoComplete="nickname" aria-describedby="reg-name-hint" />
            <p id="reg-name-hint" className="muted small">
              What BioMate calls you. A first name or nickname is enough.
            </p>
          </div>
          <PasswordField id="reg-password" label="Password" value={form.password} onChange={(v) => set({ password: v })} autoComplete="new-password" hint={NEW_PASSWORD_HINT} />
          <PasswordField id="reg-confirm" label="Confirm password" value={form.confirm} onChange={(v) => set({ confirm: v })} autoComplete="new-password" />
          <label className="option">
            <input type="checkbox" checked={form.consent} onChange={(e) => set({ consent: e.target.checked })} required />
            <span>
              I have read the <Link to="/privacy">privacy notice</Link> and agree to BioMate storing my account and learning progress.
            </span>
          </label>
          <label className="option">
            <input type="checkbox" checked={form.guardianConsent} onChange={(e) => set({ guardianConsent: e.target.checked })} />
            <span>I am 18 or older, or my parent or guardian has agreed to me using BioMate.</span>
          </label>
          {error && <ErrorBox message={error} />}
          <button type="submit" className="btn btn-large" disabled={busy || !online || !form.consent}>
            {busy ? 'Creating…' : 'Create account'}
          </button>
        </form>
      )}
    </>
  );
}

function ChangePasswordForm({ forced, onDone }: { forced?: boolean; onDone: () => void }) {
  const { user, setUser } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    if (next !== confirm) return setError("The two new passwords don't match.");
    if ([...next].length < MIN_PASSWORD) return setError(`Your new password must be at least ${MIN_PASSWORD} characters.`);
    setBusy(true);
    try {
      await meApi.changePassword(current, next);
      if (user) setUser({ ...user, mustChangePassword: false });
      setCurrent('');
      setNext('');
      setConfirm('');
      setBusy(false);
      onDone();
    } catch (err) {
      setError(messageFor(err));
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={(e) => void submit(e)}>
      {/* Lets password managers save the new password against the right account. */}
      <input type="text" name="username" autoComplete="username" value={user?.username ?? ''} readOnly hidden />
      <PasswordField id="pw-current" label={forced ? 'Temporary password' : 'Current password'} value={current} onChange={setCurrent} autoComplete="current-password" />
      <PasswordField id="pw-new" label="New password" value={next} onChange={setNext} autoComplete="new-password" hint={NEW_PASSWORD_HINT} />
      <PasswordField id="pw-confirm" label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      {error && <ErrorBox message={error} />}
      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Saving…' : 'Change password'}
      </button>
    </form>
  );
}

/** Shown instead of the app until a temporary password has been replaced. */
export function ForcedPasswordChange() {
  const { user, signOut } = useAuth();
  return (
    <main id="main" className="welcome">
      <PageHeader title="Choose a new password" subtitle={`Welcome, ${user?.displayName ?? ''}. Your account has a temporary password. Please choose your own to continue.`} />
      <section className="card">
        <ChangePasswordForm forced onDone={() => {}} />
      </section>
      <button type="button" className="btn btn-secondary" onClick={() => void signOut()}>
        Sign out
      </button>
    </main>
  );
}

export function Account() {
  const { user, setUser, signOut, forget, sync, syncNow } = useAuth();
  const online = useOnline();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.displayName ?? '');
  const [nameMsg, setNameMsg] = useState<string>();
  const [nameError, setNameError] = useState<string>();
  const [pwDone, setPwDone] = useState(false);
  const [sessions, setSessions] = useState<SessionInfo[] | 'error'>();
  const [exportError, setExportError] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const [deletePw, setDeletePw] = useState('');
  const [deleteError, setDeleteError] = useState<string>();
  const [signingOut, setSigningOut] = useState(false);

  const loadSessions = () => {
    meApi
      .sessions()
      .then((r) => setSessions(r.sessions))
      .catch(() => setSessions('error'));
  };
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    meApi
      .sessions()
      .then((r) => !cancelled && setSessions(r.sessions))
      .catch(() => !cancelled && setSessions('error'));
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (user === undefined) return <Spinner />;
  if (!user) {
    return (
      <>
        <PageHeader title="Account" back={{ to: '/more', label: 'More' }} />
        <EmptyState title="You're using BioMate without an account.">
          <p className="muted">Your progress is saved only on this device. Sign in to back it up, use it on other devices and use AI help.</p>
          <Link className="btn" to="/sign-in">
            Sign in
          </Link>
        </EmptyState>
      </>
    );
  }

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setNameMsg(undefined);
    setNameError(undefined);
    try {
      const { user: u } = await meApi.update({ displayName: name });
      setUser(u);
      setNameMsg('Saved.');
    } catch (err) {
      setNameError(messageFor(err));
    }
  }

  async function downloadExport() {
    setExportError(undefined);
    try {
      const data = await meApi.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `biomate-data-${user!.username}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setExportError(friendlyMessage(err));
    }
  }

  async function revoke(id: string) {
    try {
      await meApi.revokeSession(id);
      loadSessions();
    } catch {
      setSessions('error');
    }
  }

  async function deleteAccount(e: FormEvent) {
    e.preventDefault();
    setDeleteError(undefined);
    try {
      await meApi.deleteAccount(deletePw);
      await forget();
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(messageFor(err));
    }
  }

  return (
    <>
      <PageHeader title="My account" subtitle={`Signed in as ${user.username}${user.role === 'admin' ? ' (administrator)' : ''}`} back={{ to: '/more', label: 'More' }} />

      {user.role === 'admin' && (
        <Link className="card card-link" to="/admin">
          🛡️ <strong>Administration</strong>
          <span className="muted">Manage accounts, settings and the audit log</span>
        </Link>
      )}

      <section className="card" aria-labelledby="sync-h">
        <h2 id="sync-h">Backup and sync</h2>
        <p className="muted" aria-live="polite">
          {sync.state === 'syncing' && 'Syncing your progress…'}
          {sync.state === 'idle' && (sync.lastSyncedAt ? `Your progress is backed up (last synced ${new Date(sync.lastSyncedAt).toLocaleTimeString()}).` : 'Your progress syncs automatically when you are online.')}
          {sync.state === 'error' && `Sync didn't work: ${sync.message ?? ''}`}
        </p>
        <button type="button" className="btn btn-secondary" disabled={!online || sync.state === 'syncing'} onClick={() => void syncNow()}>
          Sync now
        </button>
      </section>

      <section className="card" aria-labelledby="profile-h">
        <h2 id="profile-h">Profile</h2>
        <form className="form" onSubmit={(e) => void saveName(e)}>
          <div className="field">
            <label htmlFor="acc-name">Display name</label>
            <input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </div>
          {nameError && <ErrorBox message={nameError} />}
          {nameMsg && <p role="status">{nameMsg}</p>}
          <button type="submit" className="btn btn-secondary" disabled={!online}>
            Save name
          </button>
        </form>
        <dl className="facts">
          <dt>Member since</dt>
          <dd>{fmt(user.createdAt)}</dd>
          <dt>Last sign-in</dt>
          <dd>{fmt(user.lastLoginAt)}</dd>
        </dl>
        <p className="muted small">Text size and contrast (in Settings) are saved to your account too.</p>
      </section>

      <section className="card" aria-labelledby="pw-h">
        <h2 id="pw-h">Password</h2>
        {pwDone && <p role="status">Password changed. Your other devices have been signed out.</p>}
        <ChangePasswordForm onDone={() => setPwDone(true)} />
      </section>

      <section className="card" aria-labelledby="sessions-h">
        <h2 id="sessions-h">Where you&apos;re signed in</h2>
        {sessions === undefined && <Spinner />}
        {sessions === 'error' && <ErrorBox message="Couldn't load your sessions." onRetry={loadSessions} />}
        {Array.isArray(sessions) && (
          <ul className="list">
            {sessions.map((s) => (
              <li key={s.id} className="session-row">
                <span>
                  <strong>{s.current ? 'This device' : describeDevice(s.device)}</strong>
                  <span className="muted small"> · last active {fmt(s.lastSeenAt)}</span>
                </span>
                {!s.current && (
                  <button type="button" className="btn btn-secondary btn-small" aria-label={`Sign out ${describeDevice(s.device)}`} onClick={() => void revoke(s.id)}>
                    Sign out
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="privacy-h">
        <h2 id="privacy-h">Your data and privacy</h2>
        <p className="muted">
          You can download everything BioMate stores about you, or delete your account. Read the <Link to="/privacy">privacy notice</Link>.
        </p>
        {exportError && <ErrorBox message={exportError} />}
        <button type="button" className="btn btn-secondary" disabled={!online} onClick={() => void downloadExport()}>
          Download my data
        </button>
        {!deleting ? (
          <button type="button" className="btn btn-danger" onClick={() => setDeleting(true)}>
            Delete my account
          </button>
        ) : (
          <form className="form danger-zone" onSubmit={(e) => void deleteAccount(e)}>
            <input type="text" name="username" autoComplete="username" value={user.username} readOnly hidden />
            <p>
              <strong>This permanently deletes your account, your synced progress and your sessions.</strong> It can&apos;t be undone.
            </p>
            <PasswordField id="del-pw" label="Enter your password to confirm" value={deletePw} onChange={setDeletePw} autoComplete="current-password" />
            {deleteError && <ErrorBox message={deleteError} />}
            <div className="actions">
              <button type="submit" className="btn btn-danger" disabled={!online || !deletePw}>
                Permanently delete my account
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleting(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="card">
        <p className="muted">Signing out removes your progress from this device (it stays backed up in your account).</p>
        <button
          type="button"
          className="btn"
          disabled={signingOut}
          onClick={() => {
            setSigningOut(true);
            void signOut();
          }}
        >
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </section>
    </>
  );
}

function describeDevice(ua: string): string {
  if (!ua) return 'Unknown device';
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Device';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'browser';
  return `${browser} on ${os}`;
}

export function Privacy() {
  return (
    <>
      <PageHeader title="Privacy notice" back={{ to: '/more', label: 'More' }} />
      <article className="card prose">
        <p className="muted small">Applies to this BioMate server. Last updated 13 December 2026.</p>
        <h2>Who is responsible</h2>
        <p>
          The school or organisation that runs this BioMate server is the data controller. Its administrators create and manage accounts. Contact
          them with any question or request about your data.
        </p>
        <h2>What is stored, and why</h2>
        <ul>
          <li>
            <strong>Without an account:</strong> your progress, saved lab trials, identified specimens and settings stay only on your device. Nothing
            is sent to the server unless you use an online feature.
          </li>
          <li>
            <strong>With an account:</strong> your username, display name, role, a secure hash of your password (never the password itself), your
            settings, your learning progress and saved trials (so you can use them on other devices), when you signed in, and which devices are
            signed in.
          </li>
          <li>
            <strong>Security log:</strong> sign-ins, password changes and administrator actions on accounts are recorded so misuse can be
            investigated. Questions you ask and photos you send are not recorded.
          </li>
          <li>
            <strong>Usage counts:</strong> how many AI requests you made each day, to keep the service fair and affordable.
          </li>
        </ul>
        <h2>AI, translation and video services</h2>
        <p>
          When you ask the tutor, generate a quiz, identify a photo or translate, the text or photo is sent from the BioMate server to OpenAI (AI) or
          Khaya (translation) to produce an answer. Your name and username are not sent. OpenAI states that it does not use API data to train its
          models and may keep it for up to 30 days to detect abuse. Video suggestions search YouTube with the topic name only. Don&apos;t put personal
          information in questions or photos.
        </p>
        <h2>How long data is kept</h2>
        <ul>
          <li>Account data: until you or an administrator delete the account.</li>
          <li>Sessions: until they expire or you sign out (learners: up to 30 days; administrators: up to 8 hours).</li>
          <li>Security log: deleted after the period your administrator sets (365 days by default). When an account is deleted its name is removed from the log.</li>
          <li>AI usage counts: 90 days.</li>
        </ul>
        <h2>Your rights</h2>
        <p>
          Under Ghana&apos;s Data Protection Act, 2012 (Act 843) you can ask what data is held about you, have it corrected, and have it deleted. In
          BioMate you can do this yourself: <Link to="/account">My account</Link> lets you download all your data, change your name and delete your
          account. You can also ask your administrator, or complain to the Data Protection Commission of Ghana.
        </p>
        <h2>Children</h2>
        <p>
          Many learners are under 18. Their data is treated as sensitive: it is used only to provide BioMate, never for advertising, and is never
          sold. A parent or guardian should agree to a child using an account; schools collect this agreement when they create accounts.
        </p>
        <h2>Security</h2>
        <p>
          Passwords are stored with the scrypt algorithm. Sessions use secure, HttpOnly cookies. Accounts lock after repeated failed sign-ins. Signing
          out removes your data from the device, so you can use a shared device safely. There is no advertising, analytics or tracking.
        </p>
      </article>
    </>
  );
}
