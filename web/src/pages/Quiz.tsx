import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, friendlyMessage } from '../api/client';
import { BadgeToast, EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';
import { findTopic } from '../data/curriculum';
import { recordQuizResult, type QuizOutcome } from '../data/store';
import { gradeQuiz, type QuizGrade, type QuizQuestion } from '../logic/quiz';
import { useAuth } from '../auth';
import { SignInNotice } from '../components/SignInNotice';

export function Quiz() {
  const { topicId } = useParams();
  const topic = findTopic(topicId);
  const [questions, setQuestions] = useState<QuizQuestion[]>();
  const [answers, setAnswers] = useState<Map<number, number>>(new Map());
  const [loadError, setLoadError] = useState<string>();
  const [grade, setGrade] = useState<QuizGrade>();
  const [outcome, setOutcome] = useState<QuizOutcome>();
  const [saveError, setSaveError] = useState<string>();

  const [attempt, setAttempt] = useState(0);
  const { user } = useAuth();
  const signedIn = Boolean(user);

  useEffect(() => {
    // Quizzes are written by the AI, which needs an account; guests see the sign-in notice instead.
    if (!topic || !signedIn) return;
    let cancelled = false;
    api
      .quiz(topic.title, topic.subtopics)
      .then((r) => !cancelled && setQuestions(r.questions))
      .catch((err: unknown) => !cancelled && setLoadError(friendlyMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [topic, attempt, signedIn]);

  function load() {
    setQuestions(undefined);
    setLoadError(undefined);
    setAnswers(new Map());
    setGrade(undefined);
    setOutcome(undefined);
    setSaveError(undefined);
    setAttempt((n) => n + 1);
  }

  if (!topic) return <EmptyState title="We couldn't find that topic." />;

  async function submit() {
    if (!questions || !topic) return;
    const g = gradeQuiz(questions, answers);
    if (!g) {
      setLoadError('This quiz had no questions that can be marked. Please try another quiz.');
      return;
    }
    setGrade(g);
    try {
      setOutcome(await recordQuizResult(topic.id, g.percent));
    } catch (err) {
      console.error('Failed to save quiz result', err);
      setSaveError('Your score could not be saved on this device.');
    }
  }

  const allAnswered = questions !== undefined && answers.size === questions.length;

  return (
    <>
      <PageHeader title={`Quiz: ${topic.title}`} back={{ to: `/topics/${topic.id}`, label: 'Topic' }} />
      <SignInNotice feature="AI quizzes" />
      {user === null && (
        <p className="muted">
          Meanwhile, revise with the <Link to={`/topics/${topic.id}`}>topic notes</Link> and labs.
        </p>
      )}
      {signedIn && !questions && !loadError && <Spinner label="Writing your quiz…" />}
      {loadError && <ErrorBox message={loadError} onRetry={load} />}
      {questions && (
        <ol className="quiz">
          {questions.map((q, i) => {
            const chosen = answers.get(i);
            return (
              <li key={i} className="card">
                <fieldset disabled={grade !== undefined}>
                  <legend>{q.prompt}</legend>
                  {q.options.map((opt, oi) => {
                    const state =
                      grade === undefined ? '' : oi === q.answerIndex ? 'correct' : oi === chosen ? 'wrong' : '';
                    return (
                      <label key={oi} className={`option ${state}`}>
                        <input
                          type="radio"
                          name={`q${i}`}
                          checked={chosen === oi}
                          onChange={() => setAnswers((a) => new Map(a).set(i, oi))}
                        />
                        {opt}
                        {state === 'correct' && <span className="sr-only"> (correct answer)</span>}
                        {state === 'wrong' && <span className="sr-only"> (your answer, incorrect)</span>}
                      </label>
                    );
                  })}
                </fieldset>
                {grade && <p className="explanation">💡 {q.explanation}</p>}
              </li>
            );
          })}
        </ol>
      )}
      {questions && !grade && (
        <button type="button" className="btn btn-large" disabled={!allAnswered} onClick={() => void submit()}>
          {allAnswered ? 'Submit answers' : `Answer all ${questions.length} questions`}
        </button>
      )}
      {grade && (
        <section className="card result" aria-live="polite">
          <h2>
            You scored {grade.percent}% ({grade.correct}/{grade.total})
          </h2>
          {outcome && (
            <p>
              Mastery: <strong>{outcome.progress.mastery}</strong> · +{outcome.xpGained} XP · next review in {outcome.review.intervalDays}{' '}
              day{outcome.review.intervalDays === 1 ? '' : 's'}
            </p>
          )}
          {saveError && <ErrorBox message={saveError} />}
          <BadgeToast badges={outcome?.newBadges ?? []} />
          <div className="actions">
            <button type="button" className="btn" onClick={load}>
              New quiz
            </button>
            <Link className="btn btn-secondary" to="/">
              Back to home
            </Link>
          </div>
        </section>
      )}
    </>
  );
}

/** Remounts the quiz when the topic changes so state never leaks between topics. */
export function QuizPage() {
  const { topicId } = useParams();
  return <Quiz key={topicId} />;
}
