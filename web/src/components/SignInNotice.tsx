import { Link } from 'react-router-dom';
import { useAuth } from '../auth';

/** AI features need an account (per-learner quota, ADR-0007). Shown only to guests. */
export function SignInNotice({ feature = 'AI help' }: { feature?: string }) {
  const { user } = useAuth();
  if (user !== null) return null;
  return (
    <div className="notice signin-notice" role="note">
      <p>
        <strong>Sign in to use {feature}.</strong> Ask your teacher or school administrator for an account. Topics, labs, quizzes and the glossary
        work without one.
      </p>
      <Link className="btn btn-small" to="/sign-in">
        Sign in
      </Link>
    </div>
  );
}
