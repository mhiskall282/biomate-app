import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, friendlyMessage } from '../api/client';
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';
import type { Trial } from '../data/db';
import { deleteTrial, listTrials, setTrialExplanation } from '../data/store';
import { useOnline, useStoreData } from '../hooks';

const noTrials: Trial[] = [];

function TrialCard({ trial }: { trial: Trial }) {
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function explain() {
    if (trial.id === undefined) return;
    setBusy(true);
    setError(undefined);
    try {
      const res = await api.tutor({
        mode: 'explain_trial',
        question: `Explain my result: rate ${trial.resultPercent}%, limiting factor ${trial.limitingFactor || 'none'}.`,
        simulation: trial.labTitle,
        simulationState: trial.setup,
      });
      await setTrialExplanation(trial.id, res.answer);
    } catch (err) {
      setError(friendlyMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="card trial">
      <h2>{trial.labTitle}</h2>
      <p className="muted small">{new Date(trial.createdAt).toLocaleString()}</p>
      <p>
        <strong>Setup:</strong> {trial.setup}
      </p>
      <p>
        <strong>Result:</strong> rate {trial.resultPercent}%{trial.limitingFactor ? ` · limiting: ${trial.limitingFactor}` : ''}
      </p>
      {trial.explanation && (
        <p className="explanation">
          <strong>Explanation:</strong> {trial.explanation}
        </p>
      )}
      <div className="actions no-print">
        {!trial.explanation && (
          <button type="button" className="btn btn-secondary btn-small" disabled={!online || busy} onClick={() => void explain()}>
            🤖 Explain with AI
          </button>
        )}
        {confirmDelete ? (
          <>
            <button type="button" className="btn btn-danger btn-small" onClick={() => trial.id !== undefined && void deleteTrial(trial.id)}>
              Confirm delete
            </button>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-secondary btn-small" onClick={() => setConfirmDelete(true)}>
            Delete
          </button>
        )}
      </div>
      {busy && <Spinner label="Explaining…" />}
      {error && <ErrorBox message={error} />}
    </li>
  );
}

export function Trials() {
  const { data: trials, loading, error } = useStoreData(listTrials, noTrials);
  return (
    <>
      <PageHeader title="My Trials" subtitle="Saved lab results — your lab report." back={{ to: '/labs', label: 'Labs' }} />
      {loading && <Spinner />}
      {error && <ErrorBox message="Couldn't load your trials." />}
      {!loading && trials.length === 0 && (
        <EmptyState title="No saved trials yet.">
          <p>
            Open the <Link to="/labs/photosynthesis">Photosynthesis</Link> or <Link to="/labs/enzyme">Enzyme</Link> lab and press “Save trial”.
          </p>
        </EmptyState>
      )}
      {trials.length > 0 && (
        <>
          <button type="button" className="btn no-print" onClick={() => window.print()}>
            🖨️ Print / save as PDF
          </button>
          <ul className="cards">
            {trials.map((t) => (
              <TrialCard key={t.id} trial={t} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
