import { test as base, expect, type Page } from '@playwright/test';

export const QUIZ = {
  questions: [
    { type: 'mcq', prompt: 'Which process moves water across a partially permeable membrane?', options: ['Osmosis', 'Respiration', 'Digestion', 'Excretion'], answerIndex: 0, explanation: 'Osmosis is the movement of water.' },
    { type: 'true_false', prompt: 'Active transport needs energy (ATP).', options: ['True', 'False'], answerIndex: 0, explanation: 'It moves substances against a gradient.' },
    { type: 'mcq', prompt: 'Bulk transport into a cell is called…', options: ['Exocytosis', 'Endocytosis', 'Diffusion', 'Osmosis'], answerIndex: 1, explanation: 'Endocytosis brings material in.' },
  ],
};

/** Intercepts AI-backed endpoints so journeys are deterministic and need no provider keys. */
export async function stubAi(page: Page) {
  const calls: { path: string; body: unknown }[] = [];
  await page.route('**/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const body = route.request().postDataJSON?.() ?? null;
    calls.push({ path: url.pathname, body });
    const json = (data: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    switch (url.pathname) {
      case '/v1/tutor':
        return json({ answer: 'STUB ANSWER: Osmosis is the net movement of water through a partially permeable membrane.' });
      case '/v1/quiz':
        return json(QUIZ);
      case '/v1/translate':
        return json({ text: 'STUB TWI TRANSLATION' });
      case '/v1/identify':
        return json({ isBiologicalSpecimen: true, commonName: 'Cocoa leaf', scientificName: 'Theobroma cacao', confidencePercent: 88, kingdom: 'Plantae', phylum: 'Tracheophyta', family: 'Malvaceae', description: 'A leaf of the cocoa tree.', habitatOrCare: 'Humid tropical forest.' });
      case '/v1/videos':
        return json({ items: [] });
      default:
        return route.continue();
    }
  });
  return calls;
}

/** Skips the first-launch screen by pre-seeding settings. */
export async function onboard(page: Page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem('biomate.settings.v1')) {
      localStorage.setItem('biomate.settings.v1', JSON.stringify({ onboarded: true, textSize: 'normal', highContrast: false }));
    }
  });
}

type Fixtures = { consoleErrors: string[]; allowConsole: (pattern: RegExp) => void };

/** Every test fails on unexpected console errors, page errors or requests to other origins. */
export const test = base.extend<Fixtures>({
  consoleErrors: [async ({ page, baseURL }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console: ${m.text()}`);
    });
    page.on('request', (r) => {
      const u = r.url();
      if (!u.startsWith(baseURL!) && !u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith('about:')) {
        errors.push(`external request: ${u}`);
      }
    });
    await use(errors);
  }, { auto: true }],
  allowConsole: [async ({ consoleErrors }, use) => {
    const allowed: RegExp[] = [];
    await use((p) => allowed.push(p));
    const unexpected = consoleErrors.filter((e) => !allowed.some((p) => p.test(e)));
    expect(unexpected, 'unexpected console/page errors or external requests').toEqual([]);
  }, { auto: true }],
});

export { expect };

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'page should not scroll horizontally').toBeLessThanOrEqual(1);
}
