import { createLearner, signInViaApi } from './accounts';
import { expect, onboard, QUIZ, stubAi, test } from './fixtures';

test('topic → quiz → mastery, XP and review are recorded and shown', async ({ page }) => {
  await onboard(page);
  const calls = await stubAi(page);
  await page.goto('/topics');
  await page.getByRole('searchbox', { name: 'Search topics' }).fill('membranes');
  await page.getByRole('link', { name: /Movement of substances across cell membranes/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Movement of substances across cell membranes' })).toBeVisible();
  await page.getByRole('link', { name: '📝 Take a quiz' }).click();

  const submit = page.getByRole('button', { name: /Answer all 3 questions/ });
  await expect(submit).toBeDisabled();
  for (const [i, q] of QUIZ.questions.entries()) {
    await page.getByRole('group', { name: q.prompt }).getByLabel(q.options[q.answerIndex]!).check();
    if (i < QUIZ.questions.length - 1) await expect(submit).toBeDisabled();
  }
  await page.getByRole('button', { name: 'Submit answers' }).click();
  await expect(page.getByRole('heading', { name: 'You scored 100% (3/3)' })).toBeVisible();
  await expect(page.getByText(/Mastery: Secure · \+20 XP · next review in 5 days/)).toBeVisible();
  await expect(page.getByText(/Badge unlocked: Perfect Score/)).toBeVisible();
  await expect(page.getByText('Osmosis is the movement of water.')).toBeVisible();

  const quizCall = calls.find((c) => c.path === '/v1/quiz');
  expect(quizCall?.body).toMatchObject({ topicTitle: 'Movement of substances across cell membranes', count: 5 });

  // Persisted: survives a reload and shows on Home and the topic list.
  await page.reload();
  await page.goto('/');
  await expect(page.getByText('XP', { exact: true }).locator('..')).toContainText('20');
  await expect(page.getByLabel('Perfect Score, unlocked')).toBeVisible();
  await page.goto('/topics');
  await expect(page.getByRole('link', { name: /Movement of substances across cell membranes/ })).toContainText('Secure');
});

test('a wrong answer is marked and lowers mastery', async ({ page }) => {
  await onboard(page);
  await stubAi(page);
  await page.goto('/quiz/dna');
  for (const q of QUIZ.questions) {
    const wrong = q.options.findIndex((_, i) => i !== q.answerIndex);
    await page.getByRole('group', { name: q.prompt }).getByLabel(q.options[wrong]!).check();
  }
  await page.getByRole('button', { name: 'Submit answers' }).click();
  await expect(page.getByRole('heading', { name: 'You scored 0% (0/3)' })).toBeVisible();
  await expect(page.getByText(/Mastery: Low · \+2 XP · next review in 1 day/)).toBeVisible();
  await expect(page.getByText('(your answer, incorrect)').first()).toBeAttached();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Recommended next' })).toBeVisible();
  await expect(page.getByText(/You scored 0% last time/)).toBeVisible();
});

test('quiz shows a helpful error when AI is not configured, and can retry', async ({ page, allowConsole, baseURL }) => {
  allowConsole(/503 \(Service Unavailable\)/);
  await onboard(page);
  const learner = await createLearner(baseURL!);
  await signInViaApi(page, learner.username, learner.password);
  await page.goto('/quiz/photosynthesis'); // real backend, real session: no OpenAI key → 503
  await expect(page.getByRole('alert')).toContainText("AI help isn't switched on for this BioMate server yet.");
  await stubAi(page);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('group', { name: QUIZ.questions[0]!.prompt })).toBeVisible();
});

test('topic AI panel sends topic context and shows the answer', async ({ page }) => {
  await onboard(page);
  const calls = await stubAi(page);
  await page.goto('/topics/photosynthesis');
  await page.getByRole('button', { name: 'Give me a Ghanaian example' }).click();
  await expect(page.getByText(/STUB ANSWER/)).toBeVisible();
  expect(calls.find((c) => c.path === '/v1/tutor')?.body).toMatchObject({
    question: 'Give me a Ghanaian example',
    topicTitle: 'Photosynthesis and factors affecting photosynthesis',
    strand: 'Systems of Life',
  });
});
