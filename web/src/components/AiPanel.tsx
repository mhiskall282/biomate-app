import { useState, type FormEvent } from 'react';
import { api, friendlyMessage, type TutorRequest } from '../api/client';
import { speak, speechSupported, useOnline } from '../hooks';
import { ErrorBox, Spinner } from './ui';
import { useAuth } from '../auth';
import { SignInNotice } from './SignInNotice';

interface Props {
  title?: string;
  /** Context added to every question (topic, simulation, mastery). */
  context: Omit<TutorRequest, 'question'>;
  /** Called right before sending so callers can attach the latest simulation state. */
  getSimulationState?: () => string | undefined;
  presets?: string[];
}

/** One reusable "ask BioMate about this" box for topics and labs. */
export function AiPanel({ title = 'Ask BioMate', context, getSimulationState, presets = [] }: Props) {
  const online = useOnline();
  const { user } = useAuth();
  const ready = online && user !== null;
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function ask(q: string) {
    const text = q.trim();
    if (!text || loading) return;
    setLoading(true);
    setError(undefined);
    setAnswer(undefined);
    try {
      const state = getSimulationState?.();
      const res = await api.tutor({ ...context, question: text, simulationState: state?.slice(0, 1500) });
      setAnswer(res.answer);
    } catch (err) {
      setError(friendlyMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(question);
  }

  return (
    <section className="card ai-panel" aria-label={title}>
      <h2>🤖 {title}</h2>
      {!online && <p className="muted">AI help needs an internet connection.</p>}
      <SignInNotice />
      {presets.length > 0 && (
        <div className="chips">
          {presets.map((p) => (
            <button key={p} type="button" className="chip" disabled={!ready || loading} onClick={() => void ask(p)}>
              {p}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={onSubmit} className="ask-form">
        <label htmlFor={`ask-${title}`} className="sr-only">
          Your question
        </label>
        <input
          id={`ask-${title}`}
          value={question}
          maxLength={2000}
          placeholder="Type a biology question…"
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="btn" disabled={!ready || loading || !question.trim()}>
          Ask
        </button>
      </form>
      {loading && <Spinner label="BioMate is thinking…" />}
      {error && <ErrorBox message={error} onRetry={() => void ask(question)} />}
      {answer && (
        <div className="answer">
          <p className="answer-text">{answer}</p>
          {speechSupported() && (
            <button type="button" className="btn btn-secondary btn-small" onClick={() => speak(answer)}>
              🔊 Read aloud
            </button>
          )}
          <p className="ai-note">AI answers can be wrong. Check important facts with your teacher or textbook.</p>
        </div>
      )}
    </section>
  );
}
