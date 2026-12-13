import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/ui';
import { recordDailyActivityNow } from './data/store';
import { Home } from './pages/Home';
import { LabPage, Labs } from './pages/Labs';
import { More, NotFound, Settings } from './pages/More';
import { QuizPage } from './pages/Quiz';
import { Glossary, Identify, Translate } from './pages/Tools';
import { TopicDetail, Topics } from './pages/Topics';
import { Trials } from './pages/Trials';
import { Tutor } from './pages/Tutor';
import { Welcome } from './pages/Welcome';
import { useSettings } from './settings';

export function App() {
  const { settings } = useSettings();

  useEffect(() => {
    if (!settings.onboarded) return;
    const record = () => recordDailyActivityNow().catch((err: unknown) => console.error('Could not record daily activity', err));
    void record();
    // An installed PWA can stay open for days: count the new day when the learner comes back to it.
    const onVisible = () => document.visibilityState === 'visible' && void record();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [settings.onboarded]);

  if (!settings.onboarded) return <Welcome />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="topics" element={<Topics />} />
        <Route path="topics/:topicId" element={<TopicDetail />} />
        <Route path="quiz/:topicId" element={<QuizPage />} />
        <Route path="labs" element={<Labs />} />
        <Route path="labs/:labId" element={<LabPage />} />
        <Route path="trials" element={<Trials />} />
        <Route path="tutor" element={<Tutor />} />
        <Route path="more" element={<More />} />
        <Route path="translate" element={<Translate />} />
        <Route path="identify" element={<Identify />} />
        <Route path="glossary" element={<Glossary />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
