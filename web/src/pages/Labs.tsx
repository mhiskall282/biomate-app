import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, friendlyMessage } from '../api/client';
import { AiPanel } from '../components/AiPanel';
import { BadgeToast, EmptyState, PageHeader } from '../components/ui';
import { LABS, findLab, type Lab } from '../data/labs';
import { awardXp, saveTrial } from '../data/store';
import type { BadgeInfo } from '../logic/gamification';
import { XP } from '../logic/gamification';
import { EnzymeLab, FoodWebLab } from './NativeLabs';

export function Labs() {
  return (
    <>
      <PageHeader title="Labs" subtitle="Interactive simulations. All of them work offline." />
      <ul className="cards">
        {LABS.map((l) => (
          <li key={l.id}>
            <Link className="card card-link lab-card" to={`/labs/${l.id}`}>
              <span className="lab-icon" aria-hidden="true">
                {l.icon}
              </span>
              <span>
                <strong>{l.title}</strong>
                <br />
                <span className="muted">{l.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link className="btn btn-secondary" to="/trials">
        📋 My saved trials
      </Link>
    </>
  );
}

interface LabMessage {
  source: 'biomate-lab';
  method: string;
  args: (string | number | boolean)[];
}

function isLabMessage(data: unknown): data is LabMessage {
  const d = data as LabMessage;
  return d?.source === 'biomate-lab' && typeof d.method === 'string' && Array.isArray(d.args);
}

function HtmlLab({ lab }: { lab: Lab }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latestState = useRef<string | undefined>(undefined);
  const rewarded = useRef({ explored: false, completed: false });
  const [height, setHeight] = useState(900);
  const [badges, setBadges] = useState<BadgeInfo[]>([]);

  useEffect(() => {
    const reply = (msg: Record<string, unknown>) =>
      frame.current?.contentWindow?.postMessage({ source: 'biomate-host', ...msg }, window.location.origin);

    async function handle(m: LabMessage) {
      const [a0, a1, a2, a3] = m.args;
      switch (m.method) {
        case 'onStateChanged':
          latestState.current = String(a0 ?? '').slice(0, 1500);
          if (!rewarded.current.explored) {
            rewarded.current.explored = true;
            await awardXp(XP.labExplored);
          }
          break;
        case 'onPrediction':
          latestState.current = `${latestState.current ?? ''} | Learner predicted "${String(a0)}" (${a1 === true || a1 === 'true' ? 'correct' : 'incorrect'})`.slice(0, 1500);
          break;
        case 'onMitosisComplete':
          if (!rewarded.current.completed) {
            rewarded.current.completed = true;
            await awardXp(a0 === true || a0 === 'true' ? XP.labCompleted : XP.labAttempted);
          }
          break;
        case 'saveTrial':
          try {
            const res = await saveTrial({
              labId: lab.id,
              labTitle: lab.title,
              setup: String(a0 ?? '').slice(0, 200),
              resultPercent: Number(a1) || 0,
              limitingFactor: String(a2 ?? '').slice(0, 100),
            });
            setBadges(res.newBadges);
            reply({ type: 'trialSaved', ok: true });
          } catch (err) {
            console.error('Failed to save trial', err);
            reply({ type: 'trialSaved', ok: false });
          }
          break;
        case 'explainTrial': {
          const question = typeof a3 === 'string' && a3.trim() ? a3.trim().slice(0, 2000) : undefined;
          try {
            const res = await api.tutor({
              mode: question ? 'tutor' : 'explain_trial',
              question: question ?? `Explain my result: rate ${String(a1)}%, limiting factor ${String(a2)}.`,
              simulation: lab.title,
              simulationState: `${String(a0)}; rate ${String(a1)}%; limiting ${String(a2)}`.slice(0, 1500),
            });
            reply({ type: 'aiExplanation', text: res.answer });
          } catch (err) {
            reply({ type: 'aiExplanation', text: friendlyMessage(err) });
          }
          break;
        }
        default:
          break;
      }
    }

    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || !isLabMessage(e.data)) return;
      void handle(e.data);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [lab]);

  function onLoad() {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const resize = () => setHeight(Math.max(600, doc.documentElement.scrollHeight + 8));
    resize();
    new ResizeObserver(resize).observe(doc.documentElement);
  }

  return (
    <>
      <iframe
        ref={frame}
        className="lab-frame"
        src={`/sims/${lab.id}.html`}
        title={`${lab.title} simulation`}
        style={{ height }}
        onLoad={onLoad}
      />
      <BadgeToast badges={badges} />
      <AiPanel
        title="Ask about this lab"
        context={{ simulation: lab.title }}
        getSimulationState={() => latestState.current}
        presets={['What is happening right now?', 'Why did the result change?']}
      />
    </>
  );
}

export function LabPage() {
  const { labId } = useParams();
  const lab = findLab(labId);
  if (!lab) {
    return (
      <>
        <PageHeader title="Lab not found" back={{ to: '/labs', label: 'Labs' }} />
        <EmptyState title="We couldn't find that lab." />
      </>
    );
  }
  return (
    <>
      <PageHeader title={lab.title} subtitle={lab.description} back={{ to: '/labs', label: 'Labs' }} />
      {lab.id === 'enzyme' ? <EnzymeLab lab={lab} /> : lab.id === 'foodweb' ? <FoodWebLab lab={lab} /> : <HtmlLab lab={lab} />}
    </>
  );
}
