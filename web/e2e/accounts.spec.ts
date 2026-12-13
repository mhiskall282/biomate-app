// Accounts, administration and privacy journeys against the real backend (in-memory PostgreSQL).
import { createLearner, E2E_ADMIN, signInViaApi, uniqueName } from './accounts';
import { expect, expectNoHorizontalOverflow, onboard, test } from './fixtures';

// Password hashing (scrypt, ~0.5 s each) is deliberately slow and these journeys sign in several times.
test.describe.configure({ timeout: 90_000 });

test.beforeEach(async ({ page }) => {
  await onboard(page);
});

test('guests can learn but are asked to sign in for AI features; admin pages are closed to them', async ({ page, allowConsole }) => {
  allowConsole(/503 \(Service Unavailable\)/); // video suggestions are not configured on the test server
  await page.goto('/tutor');
  await expect(page.getByRole('note')).toContainText('Sign in to use the AI tutor.');
  await page.getByLabel('Your question').fill('What is osmosis?');
  await expect(page.getByRole('button', { name: 'Send' })).toBeDisabled();
  await page.goto('/quiz/photosynthesis');
  await expect(page.getByRole('note')).toContainText('Sign in to use AI quizzes.');
  await page.goto('/admin/users');
  await expect(page.getByText('Please sign in.')).toBeVisible();
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: 'Your rights' })).toBeVisible();
  await expect(page.getByText(/Data Protection Act, 2012 \(Act 843\)/)).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('wrong passwords get one generic message', async ({ page, allowConsole }) => {
  allowConsole(/401 \(Unauthorized\)/); // the failed sign-in itself
  await page.goto('/sign-in');
  await page.getByLabel('Username').fill('nobody-here');
  await page.getByLabel('Password', { exact: true }).fill('definitely not right');
  await page.getByRole('button', { name: 'Sign in' }).click();
  // scrypt is deliberately slow (and parallel test workers share CPU), so allow time.
  await expect(page.getByRole('alert')).toHaveText('Incorrect username or password.', { timeout: 15_000 });
});

test('an administrator creates a learner, who must choose a new password at first sign-in', async ({ page, browser, baseURL }) => {
  // Admin signs in through the form.
  await page.goto('/sign-in');
  await page.getByLabel('Username').fill(E2E_ADMIN.username);
  await page.getByLabel('Password', { exact: true }).fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Administration', level: 1 })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Staff', { exact: true })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // Create a learner; the temporary password is shown once.
  const username = uniqueName('kofi');
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await page.getByRole('button', { name: 'Add a user' }).click();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Display name').fill('Kofi Mensah');
  await page.getByRole('button', { name: 'Create user' }).click();
  const creds = page.getByRole('region', { name: 'Temporary passwords: shown once' });
  await expect(creds).toBeVisible({ timeout: 15_000 });
  const temporary = (await creds.locator('tbody tr td').nth(2).innerText()).trim();
  expect(temporary).toMatch(/^[a-z]+(-[a-z]+){3}-\d{2}$/);
  await page.getByRole('button', { name: "I've recorded them" }).click();

  // Find, open and disable/enable the account.
  await page.getByLabel('Search').fill(username);
  await page.getByRole('link', { name: new RegExp(username) }).click();
  await expect(page.getByText('(temporary password)')).toBeVisible();
  await page.getByRole('button', { name: 'Disable account' }).click();
  await expect(page.getByRole('status')).toHaveText('Account disabled and signed out everywhere.');
  await page.getByRole('button', { name: 'Enable account' }).click();
  await expect(page.getByRole('status')).toHaveText('Account enabled.');

  // The audit log recorded it.
  await page.getByRole('link', { name: 'Audit log' }).click();
  await expect(page.getByRole('row', { name: new RegExp(`Created user.*${username}`) }).first()).toBeVisible();

  // The learner signs in on another device and is made to choose a new password.
  const learnerContext = await browser.newContext({ baseURL });
  const learner = await learnerContext.newPage();
  await learner.addInitScript(() => localStorage.setItem('biomate.settings.v1', JSON.stringify({ onboarded: true, textSize: 'normal', highContrast: false })));
  await learner.goto('/sign-in');
  await learner.getByLabel('Username').fill(username);
  await learner.getByLabel('Password', { exact: true }).fill(temporary);
  await learner.getByRole('button', { name: 'Sign in' }).click();
  await expect(learner.getByRole('heading', { name: 'Choose a new password' })).toBeVisible({ timeout: 15_000 });
  await learner.getByLabel('Temporary password').fill(temporary);
  await learner.getByLabel('New password', { exact: true }).fill('short');
  await learner.getByLabel('Confirm new password').fill('short');
  await learner.getByRole('button', { name: 'Change password' }).click();
  await expect(learner.getByRole('alert')).toContainText('at least 15 characters');
  await learner.getByLabel('New password', { exact: true }).fill('kenkey and fish at noon');
  await learner.getByLabel('Confirm new password').fill('kenkey and fish at noon');
  await learner.getByRole('button', { name: 'Change password' }).click();
  await expect(learner.getByRole('navigation', { name: 'Main' })).toBeVisible({ timeout: 15_000 });
  await learner.goto('/tutor');
  await expect(learner.getByRole('note')).toHaveCount(0); // signed in: no sign-in notice
  await learnerContext.close();
});

test('progress syncs to the account, signing out wipes the device, and signing in restores it', async ({ page, browser, baseURL }) => {
  const { username, password } = await createLearner(baseURL!);
  await signInViaApi(page, username, password);
  await page.goto('/labs/enzyme');
  await page.getByLabel(/Substrate concentration/).fill('5');
  await page.getByRole('button', { name: '💾 Save trial' }).click();
  await expect(page.getByText('✓ Trial saved — see My Trials.')).toBeVisible();

  await page.goto('/account');
  await page.getByRole('button', { name: 'Sync now' }).click();
  await expect(page.getByText(/Your progress is backed up/)).toBeVisible();
  await expect(page.getByText('This device', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to BioMate' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('biomate.account.v1'))).toBeNull();
  await page.getByRole('button', { name: 'Start learning without an account' }).click();
  await page.goto('/trials');
  await expect(page.getByText('Temperature 37°C, pH 7, substrate 5')).toHaveCount(0);

  // A different device: sign in through the form and the trial comes back.
  const other = await browser.newContext({ baseURL });
  const phone = await other.newPage();
  await phone.addInitScript(() => localStorage.setItem('biomate.settings.v1', JSON.stringify({ onboarded: true, textSize: 'normal', highContrast: false })));
  await phone.goto('/sign-in');
  await phone.getByLabel('Username').fill(username);
  await phone.getByLabel('Password', { exact: true }).fill(password);
  await phone.getByRole('button', { name: 'Sign in' }).click();
  await phone.waitForURL((url) => url.pathname === '/', { timeout: 15_000 }); // signed in → home
  await phone.goto('/trials');
  // Appears once the background sync after sign-in has merged and imported the account's data.
  await expect(phone.getByText('Temperature 37°C, pH 7, substrate 5')).toBeVisible({ timeout: 15_000 });
  await other.close();
});

test('a learner can export their data and delete their account', async ({ page, baseURL, allowConsole }) => {
  allowConsole(/400 \(Bad Request\)/); // the deliberately wrong confirmation password
  allowConsole(/401 \(Unauthorized\)/); // signing in to the deleted account must fail
  const { username, password } = await createLearner(baseURL!);
  await signInViaApi(page, username, password);
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my data' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(`biomate-data-${username}.json`);

  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.getByLabel('Enter your password to confirm').fill('not my password at all');
  await page.getByRole('button', { name: 'Permanently delete my account' }).click();
  await expect(page.getByRole('alert')).toHaveText('Your password is incorrect.', { timeout: 15_000 });
  await page.getByLabel('Enter your password to confirm').fill(password);
  await page.getByRole('button', { name: 'Permanently delete my account' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to BioMate' })).toBeVisible({ timeout: 15_000 });
  const res = await page.request.post('/v1/auth/login', { data: { username, password } });
  expect(res.status()).toBe(401);
});
