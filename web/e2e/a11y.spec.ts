// Automated accessibility scan (axe-core, WCAG 2.1 A/AA rules). Automated checks find only part of
// the problems; screen-reader testing by a person is still needed (docs/TEST_RESULTS.md).
import AxeBuilder from '@axe-core/playwright';
import { E2E_ADMIN, signInViaApi } from './accounts';
import { expect, onboard, test } from './fixtures';

const GUEST_PAGES = ['/', '/topics', '/topics/photosynthesis', '/labs', '/labs/enzyme', '/tutor', '/more', '/settings', '/glossary', '/trials', '/models', '/sign-in', '/privacy'];
const ADMIN_PAGES = ['/account', '/admin', '/admin/users', '/admin/roles', '/admin/roles/new', '/admin/roles/account_manager', '/admin/integrations', '/admin/audit', '/admin/settings'];

async function scan(page: import('@playwright/test').Page, path: string) {
  await page.goto(path);
  await expect(page.locator('h1')).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('iframe').analyze();
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${path}: ${v.id} (${v.impact}) — ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
  return serious;
}

test('guest pages have no serious or critical axe violations', async ({ page, allowConsole }) => {
  allowConsole(/503 \(Service Unavailable\)/); // video suggestions are not configured on the test server
  test.setTimeout(90_000);
  await onboard(page);
  const problems: string[] = [];
  for (const path of GUEST_PAGES) problems.push(...(await scan(page, path)));
  expect(problems).toEqual([]);
});

test('account and admin pages have no serious or critical axe violations', async ({ page }) => {
  test.setTimeout(90_000);
  await onboard(page);
  await signInViaApi(page, E2E_ADMIN.username, E2E_ADMIN.password);
  const problems: string[] = [];
  for (const path of ADMIN_PAGES) problems.push(...(await scan(page, path)));
  expect(problems).toEqual([]);
});
