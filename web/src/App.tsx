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
import { useAuth } from './auth';
import { Account, ForcedPasswordChange, Privacy, Register, SignIn } from './pages/Account';
import { AdminAudit, AdminIntegrations, AdminOverview, AdminRoleEditor, AdminRoles, AdminSettingsPage, AdminUserDetail, AdminUsers } from './pages/Admin';
import { ModelDetailRoute, ModelsRoute } from './three/lazy';

export function App() {
  const { settings } = useSettings();
  const { user } = useAuth();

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
  if (user?.mustChangePassword) return <ForcedPasswordChange />;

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
        <Route path="models" element={<ModelsRoute />} />
        <Route path="models/:modelId" element={<ModelDetailRoute />} />
        <Route path="sign-in" element={<SignIn />} />
        <Route path="register" element={<Register />} />
        <Route path="account" element={<Account />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="admin" element={<AdminOverview />} />
        <Route path="admin/users" element={<AdminUsers />} />
        <Route path="admin/users/:userId" element={<AdminUserDetail />} />
        <Route path="admin/roles" element={<AdminRoles />} />
        <Route path="admin/roles/new" element={<AdminRoleEditor />} />
        <Route path="admin/roles/:roleId" element={<AdminRoleEditor />} />
        <Route path="admin/integrations" element={<AdminIntegrations />} />
        <Route path="admin/audit" element={<AdminAudit />} />
        <Route path="admin/settings" element={<AdminSettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
