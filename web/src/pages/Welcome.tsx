import { useSettings } from '../settings';

/** First-launch screen. No account is needed: everything is stored on this device (ADR-0004). */
export function Welcome() {
  const { update } = useSettings();
  return (
    <main id="main" className="welcome">
      <div className="welcome-logo" aria-hidden="true">🧬</div>
      <h1>Welcome to BioMate</h1>
      <p className="subtitle">Ghana SHS Biology in your pocket.</p>
      <ul className="welcome-points">
        <li>📚 24 curriculum topics with quizzes that track your mastery</li>
        <li>🧪 7 interactive labs that work offline</li>
        <li>💬 An AI tutor that uses Ghanaian examples (needs internet)</li>
        <li>🔒 No sign-up. Your progress stays on this device.</li>
      </ul>
      <p className="muted small">
        Questions you send to the AI tutor are processed by our server and OpenAI to generate an answer. Don&apos;t include personal
        information.
      </p>
      <button type="button" className="btn btn-large" onClick={() => update({ onboarded: true })}>
        Start learning
      </button>
    </main>
  );
}
