import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBox, PageHeader, Spinner } from '../components/ui';
import { findTopic } from '../data/curriculum';
import { getGameState, listProgress, listReviews } from '../data/store';
import { useStoreData } from '../hooks';
import { DnaHero } from '../three/lazy';
import { BADGES, INITIAL_GAME_STATE, weeklyChallengeTopicId, type GameState } from '../logic/gamification';
import { dueReviews, recommend, type ReviewSchedule, type TopicProgress } from '../logic/learning';

interface Dashboard {
  game: GameState;
  progress: TopicProgress[];
  reviews: ReviewSchedule[];
}

const loadDashboard = async (): Promise<Dashboard> => {
  const [game, progress, reviews] = await Promise.all([getGameState(), listProgress(), listReviews()]);
  return { game, progress, reviews };
};

export function Home() {
  const { data, loading, error } = useStoreData<Dashboard>(loadDashboard, { game: INITIAL_GAME_STATE, progress: [], reviews: [] });
  const [now] = useState(() => Date.now());
  const due = dueReviews(data.reviews, now);
  const rec = recommend(data.progress.filter((p) => p.mastery !== 'Secure'));
  const challenge = findTopic(weeklyChallengeTopicId(new Date(now)));
  const secure = data.progress.filter((p) => p.mastery === 'Secure').length;

  return (
    <>
      <PageHeader title="BioMate" subtitle="Ghana SHS Biology — learn, experiment, ask." />
      <section className="hero3d">
        <DnaHero />
        <Link className="hero3d-link" to="/models">
          🧊 Explore 3D models →
        </Link>
      </section>
      {loading && <Spinner />}
      {error && <ErrorBox message="Couldn't load your progress on this device." />}

      <section className="stats" aria-label="Your progress">
        <div className="stat">
          <span className="stat-value">{data.game.totalXp}</span>
          <span className="stat-label">XP</span>
        </div>
        <div className="stat">
          <span className="stat-value">{data.game.currentStreak}</span>
          <span className="stat-label">day streak</span>
        </div>
        <div className="stat">
          <span className="stat-value">{secure}</span>
          <span className="stat-label">topics secure</span>
        </div>
      </section>

      <section className="card">
        <h2>Due for review</h2>
        {due.length === 0 ? (
          <p className="muted">
            {data.reviews.length === 0
              ? 'Take a topic quiz and BioMate will schedule reviews for you.'
              : 'Nothing due today. Nice work!'}
          </p>
        ) : (
          <ul className="list">
            {due.map((r) => {
              const t = findTopic(r.topicId);
              return (
                <li key={r.topicId}>
                  <Link to={`/quiz/${r.topicId}`}>{t?.title ?? r.topicId}</Link>
                  <span className="muted"> · last score {Math.round(r.lastScore)}%</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {rec && (
        <section className="card">
          <h2>Recommended next</h2>
          <p>
            <Link to={`/topics/${rec.topicId}`}>{findTopic(rec.topicId)?.title ?? rec.topicId}</Link>
          </p>
          <p className="muted">{rec.reason}</p>
        </section>
      )}

      {challenge && (
        <section className="card">
          <h2>This week&apos;s challenge</h2>
          <p>
            Study <Link to={`/topics/${challenge.id}`}>{challenge.title}</Link> and pass its quiz.
          </p>
        </section>
      )}

      <section className="card">
        <h2>Quick start</h2>
        <div className="grid-links">
          <Link className="tile" to="/labs">🧪 Labs</Link>
          <Link className="tile" to="/topics">📚 Topics</Link>
          <Link className="tile" to="/tutor">💬 Ask the tutor</Link>
          <Link className="tile" to="/glossary">📖 Glossary</Link>
          <Link className="tile" to="/models">🧊 3D models</Link>
        </div>
      </section>

      <section className="card">
        <h2>Badges</h2>
        <ul className="badges">
          {BADGES.map((b) => {
            const got = data.game.badges[b.id] !== undefined;
            return (
              <li key={b.id} className={got ? 'badge got' : 'badge'} aria-label={`${b.title}${got ? ', unlocked' : ', locked'}`}>
                <span aria-hidden="true">{got ? '🏅' : '🔒'}</span>
                <span>
                  <strong>{b.title}</strong>
                  <br />
                  <small>{b.description}</small>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
