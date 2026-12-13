// Runs after the webServer starts: turns the bootstrap admin (temporary password) into a usable
// admin with a known password, exactly as a real administrator would on first sign-in.
import { request, type FullConfig } from '@playwright/test';
import { E2E_ADMIN } from './accounts';

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;
  const api = await request.newContext({ baseURL });
  const login = await api.post('/v1/auth/login', { data: { username: E2E_ADMIN.username, password: E2E_ADMIN.bootstrapPassword } });
  if (!login.ok()) throw new Error(`bootstrap admin sign-in failed: ${login.status()} ${await login.text()}`);
  const change = await api.post('/v1/me/password', { data: { currentPassword: E2E_ADMIN.bootstrapPassword, newPassword: E2E_ADMIN.password } });
  if (change.status() !== 204) throw new Error(`bootstrap admin password change failed: ${change.status()} ${await change.text()}`);
  await api.dispose();
}
