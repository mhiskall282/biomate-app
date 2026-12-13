import { expect, onboard, test } from './fixtures';

// Service workers are blocked in the other specs for determinism; this spec enables them.
test.use({ serviceWorkers: 'allow' });

test('after one visit, the app, topics and labs work fully offline', async ({ page, context }) => {
  await onboard(page);
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, undefined, { timeout: 20_000 });
  // Wait until the precache holds the labs.
  await expect
    .poll(async () => page.evaluate(async () => (await caches.keys()).length > 0 && !!(await caches.match('/sims/mitosis.html', { ignoreSearch: true }))), { timeout: 15_000 })
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'BioMate', exact: true })).toBeVisible();
  await expect(page.getByText(/You're offline/)).toBeVisible();

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Topics' }).click();
  await page.getByRole('link', { name: /DNA and the Watson-Crick model/ }).click();
  await expect(page.getByText('Describe the Watson-Crick model of DNA and state its significance.')).toBeVisible();

  await page.goto('/labs/mitosis');
  const frame = page.frameLocator('iframe[title="Mitosis simulation"]');
  await expect(frame.locator('button').first()).toBeVisible();
  await page.goto('/glossary');
  await expect(page.getByText('Osmosis', { exact: true })).toBeVisible();
});
