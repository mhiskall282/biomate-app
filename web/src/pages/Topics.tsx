import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, friendlyMessage, type Video } from '../api/client';
import { AiPanel } from '../components/AiPanel';
import { EmptyState, PageHeader, Spinner } from '../components/ui';
import { SECTIONS, TOPICS, findTopic } from '../data/curriculum';
import { modelsForTopic } from '../data/models';
import { findLab } from '../data/labs';
import { getProgress, listProgress } from '../data/store';
import { useOnline, useStoreData } from '../hooks';
import type { TopicProgress } from '../logic/learning';

const noProgress: TopicProgress[] = [];

export function Topics() {
  const [query, setQuery] = useState('');
  const { data: progress } = useStoreData(listProgress, noProgress);
  const q = query.trim().toLowerCase();
  const matches = TOPICS.filter((t) => !q || t.title.toLowerCase().includes(q) || t.subtopics.some((s) => s.toLowerCase().includes(q)));

  return (
    <>
      <PageHeader title="Topics" subtitle="Ghana SHS Biology curriculum" />
      <label className="search">
        <span className="sr-only">Search topics</span>
        <input type="search" placeholder="Search topics…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {matches.length === 0 && <EmptyState title="No topics match your search." />}
      {SECTIONS.map((section) => {
        const inSection = matches.filter((t) => t.section === section);
        if (inSection.length === 0) return null;
        return (
          <section key={section}>
            <h2 className="section-title">{section}</h2>
            <ul className="cards">
              {inSection.map((t) => {
                const p = progress.find((x) => x.topicId === t.id);
                return (
                  <li key={t.id}>
                    <Link className="card card-link" to={`/topics/${t.id}`}>
                      <span className="muted small">Week {t.week}</span>
                      <strong>{t.title}</strong>
                      {p && <span className={`mastery mastery-${p.mastery.toLowerCase()}`}>{p.mastery}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function RelatedVideos({ query }: { query: string }) {
  const online = useOnline();
  const [state, setState] = useState<{ forQuery?: string; videos?: Video[]; error?: string }>({});

  useEffect(() => {
    if (!online) return;
    let cancelled = false;
    api
      .videos(query)
      .then((r) => !cancelled && setState({ forQuery: query, videos: r.items }))
      .catch((err: unknown) => !cancelled && setState({ forQuery: query, error: friendlyMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [query, online]);

  if (!online) return null;
  const loading = state.forQuery !== query;
  return (
    <section className="card">
      <h2>Related videos</h2>
      {loading && <Spinner label="Finding videos…" />}
      {!loading && state.error && <p className="muted">{state.error}</p>}
      {!loading && state.videos?.length === 0 && <p className="muted">No videos found.</p>}
      <ul className="videos">
        {!loading && state.videos?.map((v) => (
          <li key={v.videoId}>
            <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(v.videoId)}`} target="_blank" rel="noopener noreferrer">
              {v.thumbnail && <img src={v.thumbnail} alt="" loading="lazy" width={160} height={90} />}
              <span>{v.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TopicDetail() {
  const { topicId } = useParams();
  const topic = findTopic(topicId);
  const [progress, setProgress] = useState<TopicProgress>();

  useEffect(() => {
    if (topic) getProgress(topic.id).then(setProgress).catch(() => setProgress(undefined));
  }, [topic]);

  if (!topic) {
    return (
      <>
        <PageHeader title="Topic not found" back={{ to: '/topics', label: 'Topics' }} />
        <EmptyState title="We couldn't find that topic." />
      </>
    );
  }
  const lab = findLab(topic.labId);

  return (
    <>
      <PageHeader title={topic.title} subtitle={`${topic.section} · Week ${topic.week}`} back={{ to: '/topics', label: 'Topics' }} />
      <section className="card">
        <p>{topic.summary}</p>
        <h2>Learning indicator</h2>
        <p>{topic.learningIndicator}</p>
        {topic.referenceNotes && (
          <>
            <h2>Reference notes</h2>
            <p>{topic.referenceNotes}</p>
          </>
        )}
        <h2>Subtopics</h2>
        <ul className="list">
          {topic.subtopics.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        {progress && (
          <p className="muted">
            Your mastery: <span className={`mastery mastery-${progress.mastery.toLowerCase()}`}>{progress.mastery}</span> · average{' '}
            {Math.round(progress.averageScore)}% over {progress.attempts} quiz{progress.attempts === 1 ? '' : 'zes'}
          </p>
        )}
        <div className="actions">
          <Link className="btn" to={`/quiz/${topic.id}`}>
            📝 Take a quiz
          </Link>
          {lab && (
            <Link className="btn btn-secondary" to={`/labs/${lab.id}`}>
              🧪 Open {lab.title} lab
            </Link>
          )}
          {modelsForTopic(topic.id).map((m) => (
            <Link key={m.id} className="btn btn-secondary" to={`/models/${m.id}`}>
              🧊 View 3D model: {m.title}
            </Link>
          ))}
        </div>
      </section>
      <AiPanel
        title="Ask about this topic"
        context={{ topicTitle: topic.title, strand: topic.section, mastery: progress?.mastery }}
        presets={['Explain this simply', 'Give me a Ghanaian example', 'What do students often get wrong?']}
      />
      <RelatedVideos query={topic.title} />
    </>
  );
}
