import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, friendlyMessage } from '../api/client';
import { ErrorBox, PageHeader, Spinner } from '../components/ui';
import { speak, speechSupported, useOnline } from '../hooks';
import { useAuth } from '../auth';
import { SignInNotice } from '../components/SignInNotice';

interface Turn {
  role: 'learner' | 'tutor';
  text: string;
}

const STARTERS = ['What is the difference between osmosis and diffusion?', 'How does a vaccine protect us?', 'Explain photosynthesis with a cocoa farm example'];

export function Tutor() {
  const online = useOnline();
  const { user } = useAuth();
  const ready = online && user !== null;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [turns, loading]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setTurns((t) => [...t, { role: 'learner', text: q }]);
    setQuestion('');
    setError(undefined);
    setLoading(true);
    try {
      const res = await api.tutor({ question: q });
      setTurns((t) => [...t, { role: 'tutor', text: res.answer }]);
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

  const lastLearner = [...turns].reverse().find((t) => t.role === 'learner');

  return (
    <>
      <PageHeader title="AI Tutor" subtitle="Ask any SHS biology question." />
      {!online && <ErrorBox message="You're offline. The tutor needs an internet connection." />}
      <SignInNotice feature="the AI tutor" />
      {turns.length === 0 && (
        <div className="chips">
          {STARTERS.map((s) => (
            <button key={s} type="button" className="chip" disabled={!ready} onClick={() => void ask(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="chat" aria-live="polite">
        {turns.map((t, i) => (
          <div key={i} className={`bubble ${t.role}`}>
            <span className="sr-only">{t.role === 'learner' ? 'You said:' : 'BioMate said:'}</span>
            <p>{t.text}</p>
            {t.role === 'tutor' && speechSupported() && (
              <button type="button" className="btn btn-secondary btn-small" onClick={() => speak(t.text)}>
                🔊 Read aloud
              </button>
            )}
          </div>
        ))}
        {loading && <Spinner label="BioMate is thinking…" />}
        {error && <ErrorBox message={error} onRetry={lastLearner ? () => void ask(lastLearner.text) : undefined} />}
        <div ref={endRef} />
      </div>
      <form className="ask-form sticky" onSubmit={onSubmit}>
        <label htmlFor="tutor-q" className="sr-only">
          Your question
        </label>
        <input id="tutor-q" value={question} maxLength={2000} placeholder="Type your question…" onChange={(e) => setQuestion(e.target.value)} />
        <button type="submit" className="btn" disabled={!ready || loading || !question.trim()}>
          Send
        </button>
      </form>
      <p className="ai-note">AI answers can be wrong. Check important facts with your teacher or textbook.</p>
    </>
  );
}
