// Test-only accounts for the in-memory e2e server (see playwright.config.ts). Not real credentials.
import { request, type APIRequestContext, type Page } from '@playwright/test';

export const E2E_ADMIN = {
  username: 'e2e-admin',
  bootstrapPassword: 'e2e bootstrap only passphrase',
  password: 'e2e admin stable passphrase',
};

let counter = 0;
/** A unique username per call, so parallel workers and projects never collide. */
export function uniqueName(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${process.pid.toString(36)}-${counter}`.toLowerCase().slice(0, 32);
}

export async function adminContext(baseURL: string): Promise<APIRequestContext> {
  const api = await request.newContext({ baseURL });
  const res = await api.post('/v1/auth/login', { data: { username: E2E_ADMIN.username, password: E2E_ADMIN.password } });
  if (!res.ok()) throw new Error(`admin sign-in failed: ${res.status()}`);
  return api;
}

/** Creates a learner and sets a known password (skipping the forced change) via the API. */
export async function createLearner(baseURL: string, password = 'learner e2e passphrase ok'): Promise<{ username: string; password: string }> {
  return createUser(baseURL, { password });
}

/** Creates a user with any role and a known password, via the API. */
export async function createUser(
  baseURL: string,
  { role = 'learner', password = 'learner e2e passphrase ok' }: { role?: string; password?: string } = {},
): Promise<{ username: string; password: string }> {
  const admin = await adminContext(baseURL);
  const username = uniqueName(role === 'learner' ? 'l' : 's');
  const created = await admin.post('/v1/admin/users', { data: { username, displayName: `User ${username.slice(-4)}`, role } });
  if (!created.ok()) throw new Error(`create learner failed: ${created.status()} ${await created.text()}`);
  const { temporaryPassword } = (await created.json()) as { temporaryPassword: string };
  await admin.dispose();
  const learner = await request.newContext({ baseURL });
  await learner.post('/v1/auth/login', { data: { username, password: temporaryPassword } });
  const change = await learner.post('/v1/me/password', { data: { currentPassword: temporaryPassword, newPassword: password } });
  if (change.status() !== 204) throw new Error(`learner password change failed: ${change.status()}`);
  await learner.dispose();
  return { username, password };
}

/** Signs the page's browser context in (sets the session cookie) without going through the form. */
export async function signInViaApi(page: Page, username: string, password: string) {
  const res = await page.request.post('/v1/auth/login', { data: { username, password } });
  if (!res.ok()) throw new Error(`sign-in failed: ${res.status()}`);
}
