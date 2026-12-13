import { useNavigate } from 'react-router-dom';
import { useSettings } from '../settings';

/** First-launch screen. Learners can sign in (school account, ADR-0007) or use BioMate on this device only. */
export function Welcome() {
  const { update } = useSettings();
  const navigate = useNavigate();
  return (
    <main id="main" className="welcome">
      <div className="welcome-logo" aria-hidden="true">🧬</div>
      <h1>Welcome to BioMate</h1>
      <p className="subtitle">Ghana SHS Biology in your pocket.</p>
      <ul className="welcome-points">
        <li>📚 24 curriculum topics with quizzes that track your mastery</li>
        <li>🧪 7 interactive labs and 3D models that work offline</li>
        <li>💬 An AI tutor that uses Ghanaian examples (needs internet and an account)</li>
        <li>🔒 Use it without an account (progress stays on this device), or sign in to back it up.</li>
      </ul>
      <button
        type="button"
        className="btn btn-large"
        onClick={() => {
          update({ onboarded: true });
          navigate('/sign-in');
        }}
      >
        Sign in
      </button>
      <button type="button" className="btn btn-large btn-secondary" onClick={() => update({ onboarded: true })}>
        Start learning without an account
      </button>
      <p className="muted small">
        Questions you send to the AI tutor are processed by our server and OpenAI to generate an answer. Don&apos;t include personal information.
        See the privacy notice in More → Privacy.
      </p>
    </main>
  );
}
