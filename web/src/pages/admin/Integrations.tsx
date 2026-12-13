// Integrations: add, test, switch off and remove the API keys for OpenAI, Khaya and YouTube (ADR-0011).
// Keys are sent once over HTTPS, stored encrypted on the server and never shown again (only the last 4 characters).
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminApi, type Integration, type TestResult } from '../../api/client';
import { ErrorBox, Spinner } from '../../components/ui';
import { AdminPage, fmt, msg } from './common';

export function AdminIntegrations() {
  return (
    <AdminPage title="Integrations" permission="integrations.manage">
      <IntegrationsBody />
    </AdminPage>
  );
}

function IntegrationsBody() {
  const [data, setData] = useState<{ encryptionAvailable: boolean; integrations: Integration[] } | 'error'>();
  const load = useCallback(() => {
    adminApi
      .integrations()
      .then(setData)
      .catch(() => setData('error'));
  }, []);
  useEffect(load, [load]);

  if (data === undefined) return <Spinner />;
  if (data === 'error') return <ErrorBox message="Couldn't load integrations." onRetry={load} />;
  return (
    <>
      <p className="muted">
        BioMate&apos;s AI, translation and video features use these services. Paste a key, test it, and the feature switches on for everyone straight
        away. Keys are stored encrypted and are never shown again. Step-by-step help: <code>docs/guides/admin/integrations.md</code>.
      </p>
      {!data.encryptionAvailable && (
        <p className="notice" role="note">
          This server can&apos;t store keys from the dashboard yet: the server operator must set <code>SETTINGS_ENCRYPTION_KEY</code>. You can still test
          keys and switch services on or off.
        </p>
      )}
      {data.integrations.map((i) => (
        <IntegrationCard
          key={i.provider}
          integration={i}
          canStore={data.encryptionAvailable}
          onChange={(updated) => setData({ ...data, integrations: data.integrations.map((x) => (x.provider === updated.provider ? updated : x)) })}
        />
      ))}
    </>
  );
}

function statusText(i: Integration) {
  if (i.decryptError) return 'Stored key cannot be read (the server encryption key changed). Enter the key again.';
  if (!i.enabled) return 'Switched off';
  if (i.keySource === 'dashboard') return `On · key ending ${i.dashboardKey?.last4 ?? '????'}, added ${fmt(i.dashboardKey?.updatedAt)}${i.dashboardKey?.updatedBy ? ` by ${i.dashboardKey.updatedBy}` : ''}`;
  if (i.keySource === 'environment') return `On · using the server environment variable ${i.envVar}`;
  return 'Not set up: no API key';
}

function IntegrationCard({ integration: i, canStore, onChange }: { integration: Integration; canStore: boolean; onChange: (i: Integration) => void }) {
  const id = `int-${i.provider}`;
  const [key, setKey] = useState('');
  const [model, setModel] = useState(i.options.model ?? '');
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [test, setTest] = useState<TestResult>();

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setError(undefined);
    setNotice(undefined);
    try {
      await fn();
    } catch (err) {
      setError(msg(err));
    } finally {
      setBusy(undefined);
    }
  }

  const save = (e: FormEvent) => {
    e.preventDefault();
    void run('save', async () => {
      const { integration } = await adminApi.updateIntegration(i.provider, { apiKey: key });
      setKey('');
      setTest(undefined);
      onChange(integration);
      setNotice('Key saved and in use. Use "Test connection" to check it works.');
    });
  };

  return (
    <section className="card form integration" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{i.label}</h2>
      <p className="muted small">Powers: {i.powers}</p>
      <p className={i.configured ? 'status-on' : 'status-off'} aria-live="polite">
        <strong>{i.configured ? '● Working setup' : '○ Not active'}</strong> · {statusText(i)}
      </p>

      <form className="form" onSubmit={save}>
        <div className="field">
          <label htmlFor={`${id}-key`}>{i.keySource === 'dashboard' ? 'Replace API key' : 'API key'}</label>
          <input
            id={`${id}-key`}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Paste the key here"
            maxLength={512}
            aria-describedby={`${id}-help`}
          />
          <p id={`${id}-help`} className="muted small">
            Get a key: <a href={i.getKeyUrl} target="_blank" rel="noreferrer noopener">{i.getKeyUrl.replace(/^https:\/\//, '')}</a>. Paste it, then test it before saving if you like.
          </p>
        </div>
        <div className="actions">
          <button type="submit" className="btn" disabled={!key.trim() || !canStore || Boolean(busy)}>
            {busy === 'save' ? 'Saving…' : 'Save key'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={Boolean(busy)}
            onClick={() =>
              void run('test', async () => {
                const { result } = await adminApi.testIntegration(i.provider, key.trim() ? key.trim() : undefined);
                setTest(result);
              })
            }
          >
            {busy === 'test' ? 'Testing…' : key.trim() ? 'Test this key' : 'Test connection'}
          </button>
        </div>
      </form>

      {test && (
        <p role="status" className={test.ok ? 'notice' : 'notice notice-warn'}>
          <strong>{test.ok ? '✓ ' : '✗ '}</strong>
          {test.message}
        </p>
      )}

      {i.provider === 'openai' && (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void run('model', async () => {
              const { integration } = await adminApi.updateIntegration(i.provider, { model });
              onChange(integration);
              setModel(integration.options.model ?? '');
              setNotice('Model saved.');
            });
          }}
        >
          <div className="field">
            <label htmlFor={`${id}-model`}>Model</label>
            <input id={`${id}-model`} value={model} onChange={(e) => setModel(e.target.value)} maxLength={64} spellCheck={false} autoCapitalize="none" />
            <p className="muted small">Default: {i.options.defaultModel}. Leave as is unless you know your account needs another model.</p>
          </div>
          <button type="submit" className="btn btn-secondary" disabled={Boolean(busy) || model === i.options.model}>
            Save model
          </button>
        </form>
      )}

      <div className="actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={Boolean(busy)}
          onClick={() =>
            void run('toggle', async () => {
              const { integration } = await adminApi.updateIntegration(i.provider, { enabled: !i.enabled });
              onChange(integration);
              setNotice(integration.enabled ? 'Switched on.' : 'Switched off. Learners see that this feature is not available.');
            })
          }
        >
          {i.enabled ? 'Switch off' : 'Switch on'}
        </button>
        {i.dashboardKey && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={Boolean(busy)}
            onClick={() =>
              void run('remove', async () => {
                const { integration } = await adminApi.removeIntegrationKey(i.provider);
                onChange(integration);
                setTest(undefined);
                setNotice(integration.environmentKey ? 'Key removed. The server environment key is used instead.' : 'Key removed. This feature is now off.');
              })
            }
          >
            Remove saved key
          </button>
        )}
      </div>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {error && <ErrorBox message={error} />}
    </section>
  );
}
