import { createLearner, signInViaApi } from './accounts';
import { expect, onboard, stubAi, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await onboard(page);
});

test('tutor answers, offers retry on failure and blocks sending while offline', async ({ page, context, allowConsole, baseURL }) => {
  allowConsole(/503 \(Service Unavailable\)/);
  const learner = await createLearner(baseURL!);
  await signInViaApi(page, learner.username, learner.password);
  await page.goto('/tutor');
  // Real backend without a key → friendly 503 message.
  await page.getByLabel('Your question').fill('What is osmosis?');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('alert')).toContainText("AI help isn't switched on");

  await stubAi(page);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText(/STUB ANSWER/)).toBeVisible();

  await context.setOffline(true);
  await expect(page.getByText(/You're offline\. Topics, labs/)).toBeVisible();
  await page.getByLabel('Your question').fill('Another question');
  await expect(page.getByRole('button', { name: 'Send' })).toBeDisabled();
  await context.setOffline(false);
  await expect(page.getByRole('button', { name: 'Send' })).toBeEnabled();
});

test('translate sends the chosen language and shows the result', async ({ page }) => {
  const calls = await stubAi(page);
  await page.goto('/translate');
  await page.getByLabel('English text').fill('Plants make food by photosynthesis.');
  await page.getByLabel('Translate to').selectOption({ label: 'Ewe' });
  await page.getByRole('button', { name: 'Translate' }).click();
  await expect(page.getByText('STUB TWI TRANSLATION')).toBeVisible();
  expect(calls.find((c) => c.path === '/v1/translate')?.body).toEqual({ text: 'Plants make food by photosynthesis.', language: 'ee' });
});

test('identify uploads a downscaled photo and saves the identification', async ({ page }) => {
  const calls = await stubAi(page);
  await page.goto('/identify');
  // 1x1 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await page.locator('input[type=file]').setInputFiles({ name: 'leaf.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('heading', { name: 'Cocoa leaf' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cocoa leaf' }).locator('..')).toContainText('Theobroma cacao · confidence 88%');
  const sent = calls.find((c) => c.path === '/v1/identify')?.body as { imageDataUrl: string };
  expect(sent.imageDataUrl).toMatch(/^data:image\/jpeg;base64,/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Previous identifications' })).toBeVisible();
});

test('glossary search works and handles no matches', async ({ page }) => {
  await page.goto('/glossary');
  await page.getByRole('searchbox', { name: 'Search the glossary' }).fill('osmo');
  await expect(page.getByText('Osmosis', { exact: true })).toBeVisible();
  await expect(page.locator('.glossary dt')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Search the glossary' }).fill('zzzz');
  await expect(page.getByText('No terms match “zzzz”.')).toBeVisible();
});

test('settings: text size persists, features reflect the server, delete wipes data', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByText(/AI tutor, quizzes and identification: ❌ not available/)).toBeVisible();
  await page.getByLabel('Extra large').check();
  await page.getByLabel('High contrast').check();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'xlarge');
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await expect(page.getByLabel('Extra large')).toBeChecked();

  await page.getByRole('button', { name: 'Delete all my data' }).click();
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to BioMate' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'normal');
});
