import { expect, expectNoHorizontalOverflow, onboard, stubAi, test } from './fixtures';

test('first launch shows welcome, then the choice persists across reloads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to BioMate' })).toBeVisible();
  await page.getByRole('button', { name: 'Start learning' }).click();
  await expect(page.getByRole('heading', { name: 'BioMate', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'BioMate', exact: true })).toBeVisible();
  await expect(page.getByText('1', { exact: true }).first()).toBeVisible(); // day streak started
});

test('bottom navigation reaches every main section without layout overflow', async ({ page }) => {
  await onboard(page);
  await stubAi(page);
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  const sections: [string, RegExp][] = [
    ['Topics', /^Topics$/],
    ['Labs', /^Labs$/],
    ['Tutor', /^AI Tutor$/],
    ['More', /^More$/],
    ['Home', /^BioMate$/],
  ];
  for (const [link, heading] of sections) {
    await nav.getByRole('link', { name: link }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});

test('every secondary page loads and fits the screen', async ({ page }) => {
  await onboard(page);
  await stubAi(page);
  for (const [path, heading] of [
    ['/topics/photosynthesis', 'Photosynthesis and factors affecting photosynthesis'],
    ['/trials', 'My Trials'],
    ['/translate', 'Translate'],
    ['/identify', 'Identify a specimen'],
    ['/glossary', 'Glossary'],
    ['/settings', 'Settings'],
    ['/labs/enzyme', 'Enzyme Kinetics'],
    ['/labs/foodweb', 'Food Web'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});

test('unknown routes show a not-found page with a way home', async ({ page }) => {
  await onboard(page);
  await page.goto('/does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Go home' }).click();
  await expect(page.getByRole('heading', { name: 'BioMate', exact: true })).toBeVisible();
  await page.goto('/topics/not-a-topic');
  await expect(page.getByText("We couldn't find that topic.")).toBeVisible();
  await page.goto('/labs/not-a-lab');
  await expect(page.getByText("We couldn't find that lab.")).toBeVisible();
});

test('security headers are present on the app shell', async ({ request }) => {
  const res = await request.get('/');
  expect(res.status()).toBe(200);
  const csp = res.headers()['content-security-policy'];
  expect(csp).toContain("script-src 'self'");
  expect(csp).not.toContain("'unsafe-inline' 'self'");
  expect(res.headers()['x-powered-by']).toBeUndefined();
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
});
