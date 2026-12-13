// Roles with ticked permissions, permission-gated dashboards, and API keys managed in Integrations.
import { E2E_ADMIN, createUser, signInViaApi, uniqueName } from './accounts';
import { expect, expectNoHorizontalOverflow, onboard, test } from './fixtures';

test.describe.configure({ timeout: 90_000 });

test('an administrator builds a role by ticking permissions; its members see only those dashboards', async ({ page, browser, baseURL, allowConsole }) => {
  allowConsole(/403 \(Forbidden\)/);
  await onboard(page);
  await signInViaApi(page, E2E_ADMIN.username, E2E_ADMIN.password);

  await page.goto('/admin/roles');
  await expect(page.getByRole('heading', { name: 'Roles & permissions', level: 1 })).toBeVisible();
  for (const name of ['Super administrator', 'Account manager', 'Support', 'Auditor']) {
    await expect(page.getByRole('link', { name: new RegExp(name) }).first()).toBeVisible();
  }
  await page.getByRole('link', { name: 'Create a role' }).click();
  const roleName = `Helpdesk ${uniqueName('r').slice(-6)}`;
  await page.getByLabel('Role name').fill(roleName);
  await page.getByLabel('What this role is for').fill('Unlocks accounts for learners');
  // Ticking a users permission also ticks "view users"; the audit group is ticked with its group toggle.
  await page.getByLabel('Reset passwords and unlock accounts').check();
  await expect(page.getByLabel('View users and their progress summary')).toBeChecked();
  await page.getByRole('checkbox', { name: /Audit · select all/ }).check();
  await expect(page.getByLabel('View the audit log')).toBeChecked();
  await page.getByRole('button', { name: 'Create role' }).click();
  await expect(page.getByRole('heading', { name: 'Edit role', level: 1 })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByLabel('Role name')).toHaveValue(roleName);
  await expectNoHorizontalOverflow(page);
  const roleId = page.url().split('/').pop()!;

  // A member of the new role sees Users and Audit log only.
  const member = await createUser(baseURL!, { role: roleId });
  const context = await browser.newContext();
  const staff = await context.newPage();
  await onboard(staff);
  await signInViaApi(staff, member.username, member.password);
  await staff.goto('/admin');
  await expect(staff.getByRole('heading', { name: 'Users', level: 1 })).toBeVisible({ timeout: 15_000 }); // no overview permission
  const nav = staff.getByRole('navigation', { name: 'Administration' });
  await expect(nav.getByRole('link')).toHaveText(['Users', 'Audit log']);
  await expect(staff.getByRole('button', { name: 'Add a user' })).toHaveCount(0);
  await staff.goto('/admin/integrations');
  await expect(staff.getByText("Your role doesn't include this area.")).toBeVisible();
  await context.close();
});

// Projects run in parallel against one server, and integrations are server-wide: each project uses its own provider.
const PROVIDER_FOR_PROJECT: Record<string, string> = {
  desktop: 'YouTube Data API',
  mobile: 'Khaya (GhanaNLP)',
  firefox: 'OpenAI',
  'webkit-iphone': 'YouTube Data API',
};

test('integrations: an administrator saves, sees, switches off and removes an API key', async ({ page }, testInfo) => {
  const providerLabel = PROVIDER_FOR_PROJECT[testInfo.project.name] ?? 'YouTube Data API';
  await onboard(page);
  await signInViaApi(page, E2E_ADMIN.username, E2E_ADMIN.password);
  await page.goto('/admin/integrations');
  await expect(page.getByRole('heading', { name: 'Integrations', level: 1 })).toBeVisible();
  const youtube = page.getByRole('region', { name: providerLabel });
  await expect(youtube).toContainText('Not set up: no API key');

  // Testing with no key needs no network and explains what is missing.
  await youtube.getByRole('button', { name: 'Test connection' }).click();
  await expect(youtube.getByRole('status')).toContainText('No API key is set');

  // A test-only placeholder key: never a real credential.
  await youtube.getByLabel('API key').fill('e2e-placeholder-key-wxyz');
  await youtube.getByRole('button', { name: 'Save key' }).click();
  await expect(youtube).toContainText('key ending wxyz', { timeout: 15_000 });
  await expect(youtube.getByLabel('Replace API key')).toHaveValue('');

  await youtube.getByRole('button', { name: 'Switch off' }).click();
  await expect(youtube).toContainText('Switched off');
  await youtube.getByRole('button', { name: 'Switch on' }).click();
  await youtube.getByRole('button', { name: 'Remove saved key' }).click();
  await expect(youtube).toContainText('Not set up: no API key');

  await page.goto('/admin/audit');
  await expect(page.getByRole('row', { name: /Changed an integration/ }).first()).toBeVisible();
  await expect(page.locator('body')).not.toContainText('e2e-placeholder-key-wxyz');
});
