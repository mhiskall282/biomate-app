import { expect, onboard, stubAi, test } from './fixtures';

const HTML_LABS = [
  { id: 'photosynthesis', title: 'Photosynthesis' },
  { id: 'transport', title: 'Membrane Transport' },
  { id: 'mitosis', title: 'Mitosis' },
  { id: 'meiosis', title: 'Meiosis' },
  { id: 'genetics', title: 'Genetics & Inheritance' },
];

test.beforeEach(async ({ page }) => {
  await onboard(page);
  // Record script errors inside every frame (the labs run in iframes).
  await page.addInitScript(() => {
    (window as unknown as { __errors: string[] }).__errors = [];
    window.addEventListener('error', (e) => (window as unknown as { __errors: string[] }).__errors.push(e.message));
  });
});

test('lab gallery lists all 7 labs with no "coming soon" placeholders', async ({ page }) => {
  await page.goto('/labs');
  await expect(page.getByRole('link', { name: /Photosynthesis|Membrane Transport|Mitosis|Meiosis|Genetics|Enzyme|Food Web/ })).toHaveCount(7);
  await expect(page.getByText(/coming soon/i)).toHaveCount(0);
});

for (const lab of HTML_LABS) {
  test(`${lab.title} lab runs, every control works, no script errors`, async ({ page }) => {
    await stubAi(page);
    await page.goto(`/labs/${lab.id}`);
    const frame = page.frameLocator(`iframe[title="${lab.title} simulation"]`);
    await expect(frame.locator('body')).toBeVisible();
    const buttons = frame.locator('button:visible');
    const n = await buttons.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const b = buttons.nth(i);
      if ((await b.isVisible()) && (await b.isEnabled())) await b.click({ timeout: 2000 }).catch(() => undefined);
    }
    const ranges = frame.locator('input[type=range]');
    for (let i = 0; i < (await ranges.count()); i++) await ranges.nth(i).fill('30');
    const frameHandle = page.frame({ url: new RegExp(`/sims/${lab.id}\\.html`) });
    expect(frameHandle, 'lab iframe present').toBeTruthy();
    expect(await frameHandle!.evaluate(() => (window as unknown as { __errors: string[] }).__errors)).toEqual([]);
  });
}

test('Photosynthesis: compare works, trial saves to My Trials, AI explains with the learner question', async ({ page }) => {
  const calls = await stubAi(page);
  await page.goto('/labs/photosynthesis');
  const frame = page.frameLocator('iframe[title="Photosynthesis simulation"]');
  await frame.getByRole('button', { name: 'Compare 20% vs 80%' }).click();
  await expect(frame.locator('#experimentResult')).toContainText('Light: 20% → rate 20%, 80% → rate 80%');

  await frame.getByRole('button', { name: /Save Trial/ }).click();
  await expect(frame.getByRole('button', { name: /Trial saved/ })).toBeVisible();
  await expect(page.getByText(/Badge unlocked: First Experiment/)).toBeVisible();

  await frame.getByPlaceholder('Ask a biology question...').fill('Why does water matter?');
  await frame.getByRole('button', { name: 'Ask AI' }).click();
  await expect(frame.getByText(/STUB ANSWER/)).toBeVisible();
  expect(calls.find((c) => c.path === '/v1/tutor')?.body).toMatchObject({ question: 'Why does water matter?', simulation: 'Photosynthesis' });

  await page.goto('/trials');
  await expect(page.getByRole('heading', { name: 'Photosynthesis', level: 2 })).toBeVisible();
  await expect(page.getByText('L:80% C:80% W:80%')).toBeVisible();
  await page.getByRole('button', { name: '🤖 Explain with AI' }).click();
  await expect(page.getByText(/Explanation:.*STUB ANSWER/)).toBeVisible();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Confirm delete' }).click();
  await expect(page.getByText('No saved trials yet.')).toBeVisible();
});

test('Transport lab draws its chart from the bundled Chart.js (no CDN)', async ({ page }) => {
  await page.goto('/labs/transport');
  await expect(page.frameLocator('iframe[title="Membrane Transport simulation"]').locator('canvas').first()).toBeVisible();
  const frameHandle = page.frame({ url: /sims\/transport\.html/ });
  expect(await frameHandle!.evaluate(() => typeof (window as unknown as { Chart?: unknown }).Chart)).toBe('function');
});

test('Enzyme lab: denaturation, limiting factor, and saving a trial', async ({ page }) => {
  await page.goto('/labs/enzyme');
  await expect(page.getByRole('heading', { name: 'Reaction rate: 71%' })).toBeVisible();
  await page.getByLabel(/Temperature/).fill('60');
  await expect(page.getByText(/The enzyme is denatured/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reaction rate: 0%' })).toBeVisible();
  await page.getByLabel(/Temperature/).fill('37');
  await page.getByLabel(/Substrate concentration/).fill('5');
  await expect(page.getByText('Limiting factor: Substrate concentration')).toBeVisible();
  await page.getByRole('button', { name: '💾 Save trial' }).click();
  await expect(page.getByText('✓ Trial saved — see My Trials.')).toBeVisible();
  await page.goto('/trials');
  await expect(page.getByText('Temperature 37°C, pH 7, substrate 5')).toBeVisible();
});

test('Food Web lab: hawks affect snakes and removing grass collapses the chain', async ({ page }) => {
  await page.goto('/labs/foodweb');
  const snakes = page.getByRole('meter', { name: 'Food for snakes (after hawk predation)' });
  const before = Number(await snakes.getAttribute('aria-valuenow'));
  await page.getByLabel(/^Hawks/).fill('0');
  expect(Number(await snakes.getAttribute('aria-valuenow'))).toBeGreaterThan(before);
  await page.getByLabel(/Grass \(producer\)/).fill('0');
  await expect(page.getByRole('meter', { name: 'Food for frogs' })).toHaveAttribute('aria-valuenow', '0');
});
