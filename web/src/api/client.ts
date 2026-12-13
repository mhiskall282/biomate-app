import type { QuizQuestion } from '../logic/quiz';

export type ApiErrorCode =
  | 'offline'
  | 'network'
  | 'timeout'
  | 'bad_request'
  | 'content_blocked'
  | 'rate_limited'
  | 'daily_limit'
  | 'ai_not_configured'
  | 'translation_not_configured'
  | 'videos_not_configured'
  | 'upstream_unavailable'
  | 'payload_too_large'
  | 'internal'
  | 'unknown'
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'invalid_credentials'
  | 'account_locked'
  | 'account_disabled'
  | 'password_change_required'
  | 'weak_password'
  | 'username_taken'
  | 'last_admin'
  | 'ai_out_of_credit'
  | 'translation_out_of_credit'
  | 'videos_out_of_credit'
  | 'unsupported_media_type'
  | 'role_in_use'
  | 'role_exists'
  | 'encryption_not_configured';

export class ApiFailure extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
  }
}

const FRIENDLY: Partial<Record<ApiErrorCode, string>> = {
  offline: "You're offline. This needs an internet connection — labs, topics and the glossary still work offline.",
  network: "Couldn't reach BioMate. Check your connection and try again.",
  timeout: 'BioMate took too long to answer. Please try again.',
  ai_not_configured: "AI help isn't switched on for this BioMate server yet.",
  translation_not_configured: "Translation isn't switched on for this BioMate server yet.",
  videos_not_configured: "Video suggestions aren't switched on for this BioMate server yet.",
  ai_out_of_credit: "BioMate's AI service has run out of credit. Please tell your teacher or administrator.",
  translation_out_of_credit: "BioMate's translation service has run out of credit. Please tell your teacher or administrator.",
  videos_out_of_credit: 'Video suggestions are unavailable right now.',
  unauthenticated: 'Please sign in to use this. Ask your teacher or administrator for an account.',
  forbidden: "You don't have permission to do that.",
  password_change_required: 'Please choose a new password first (Account page).',
  internal: 'Something went wrong on our side. Please try again.',
  unknown: 'Something went wrong. Please try again.',
};

export function friendlyMessage(err: unknown): string {
  if (err instanceof ApiFailure) return FRIENDLY[err.code] ?? err.message;
  return FRIENDLY.unknown!;
}

const TIMEOUT_MS = 45_000;

let onUnauthenticated: (() => void) | undefined;
/** The auth provider registers this so an expired session signs the user out everywhere. */
export function setUnauthenticatedHandler(fn: (() => void) | undefined) {
  onUnauthenticated = fn;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new ApiFailure('offline', FRIENDLY.offline!);
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') throw new ApiFailure('timeout', FRIENDLY.timeout!);
    throw new ApiFailure('network', FRIENDLY.network!);
  }
  if (res.status === 204) return undefined as T;
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ApiFailure(res.ok ? 'unknown' : 'network', FRIENDLY.network!);
  }
  if (!res.ok) {
    const e = (body as { error?: { code?: string; message?: string } })?.error;
    const code = (e?.code as ApiErrorCode) ?? 'unknown';
    if (code === 'unauthenticated') onUnauthenticated?.();
    throw new ApiFailure(code, e?.message ?? FRIENDLY.unknown!);
  }
  return body as T;
}

export interface TutorRequest {
  question: string;
  topicTitle?: string;
  strand?: string;
  simulation?: string;
  simulationState?: string;
  mastery?: 'Low' | 'Developing' | 'Secure';
  mode?: 'tutor' | 'explain_trial';
}

export interface Specimen {
  isBiologicalSpecimen: boolean;
  commonName: string;
  scientificName: string;
  confidencePercent: number;
  kingdom: string;
  phylum: string;
  family: string;
  description: string;
  habitatOrCare: string;
}

export interface Video {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
}

export interface Health {
  status: string;
  database?: string;
  features: { ai: boolean; translate: boolean; videos: boolean };
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const patch = <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
const put = <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) });
const del = (path: string) => request<void>(path, { method: 'DELETE' });
const qs = (params: Record<string, string | number | undefined>) => {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : '';
};

/** A role id: 'admin' (super administrator), 'learner', or a staff role created by an administrator. */
export type Role = string;
export type Permission =
  | 'dashboard.view'
  | 'users.view'
  | 'users.create'
  | 'users.edit'
  | 'users.passwords'
  | 'users.assign_roles'
  | 'users.delete'
  | 'roles.manage'
  | 'audit.view'
  | 'settings.manage'
  | 'integrations.manage';
export interface UserSettings {
  textSize?: 'normal' | 'large' | 'xlarge';
  highContrast?: boolean;
}
export interface User {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  roleName: string;
  permissions: Permission[];
  isStaff: boolean;
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  settings: UserSettings;
  guardianConsent: boolean;
  consentAt: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  lockedUntil: string | null;
}
export interface SystemStatus {
  apiVersion: string;
  registrationOpen: boolean;
  features: { ai: boolean; translate: boolean; videos: boolean };
  languages: string[];
}
export interface SessionInfo {
  id: string;
  current: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  device: string;
}
export interface AdminSettings {
  registrationOpen: boolean;
  aiDailyLimitPerUser: number;
  auditRetentionDays: number;
}
export interface AuditEntry {
  id: number;
  at: string;
  actor: string;
  action: string;
  target: string | null;
  details: Record<string, unknown>;
}
export interface CreatedUser {
  user: User;
  temporaryPassword?: string;
}
export interface UserDetail {
  user: User;
  progress: { topicsStudied: number; topicsSecure: number; quizzesCompleted: number; trialsSaved: number; totalXp: number; lastSync: string | null };
  activeSessions: number;
  aiRequestsToday: number;
}
export interface AdminStats {
  users: { total: number; admins: number; staff: number; learners: number; disabled: number; active7d: number };
  aiRequestsToday: number;
  aiDailyLimitPerUser: number;
}
export interface RoleInfo {
  id: Role;
  name: string;
  description: string;
  permissions: Permission[];
  system: boolean;
  userCount?: number;
  createdAt: string;
  updatedAt: string;
}
export interface PermissionGroup {
  id: string;
  label: string;
  permissions: { id: Permission; label: string }[];
}
export type ProviderId = 'openai' | 'khaya' | 'youtube';
export interface Integration {
  provider: ProviderId;
  label: string;
  powers: string;
  envVar: string;
  getKeyUrl: string;
  enabled: boolean;
  configured: boolean;
  keySource: 'dashboard' | 'environment' | 'none';
  dashboardKey: { last4: string; updatedAt: string; updatedBy: string | null } | null;
  environmentKey: boolean;
  decryptError: boolean;
  options: { model?: string; defaultModel?: string };
}
export interface TestResult {
  ok: boolean;
  code: string;
  message: string;
}
/** Learning state exchanged with PUT /v1/me/learning-state (see backend/src/services/sync.js). */
export interface SyncState {
  progress: unknown[];
  reviews: unknown[];
  trials: unknown[];
  specimens: unknown[];
  game: unknown;
  tombstones: string[];
}

export const api = {
  health: () => request<Health>('/health'),
  tutor: (body: TutorRequest) => post<{ answer: string }>('/v1/tutor', body),
  quiz: (topicTitle: string, subtopics: string[]) => post<{ questions: QuizQuestion[] }>('/v1/quiz', { topicTitle, subtopics, count: 5 }),
  identify: (imageDataUrl: string) => post<Specimen>('/v1/identify', { imageDataUrl }),
  translate: (text: string, language: string) => post<{ text: string }>('/v1/translate', { text, language }),
  videos: (q: string) => request<{ items: Video[] }>(`/v1/videos?q=${encodeURIComponent(q)}`),
  status: () => request<SystemStatus>('/v1/system/status'),
};

export const authApi = {
  session: () => request<{ user: User | null }>('/v1/auth/session'),
  login: (username: string, password: string) => post<{ user: User }>('/v1/auth/login', { username, password }),
  register: (body: { username: string; password: string; displayName: string; consent: boolean; guardianConsent: boolean }) =>
    post<{ user: User }>('/v1/auth/register', body),
  logout: () => post<void>('/v1/auth/logout'),
};

export const meApi = {
  update: (body: { displayName?: string; settings?: UserSettings }) => patch<{ user: User }>('/v1/me', body),
  changePassword: (currentPassword: string, newPassword: string) => post<void>('/v1/me/password', { currentPassword, newPassword }),
  sessions: () => request<{ sessions: SessionInfo[] }>('/v1/me/sessions'),
  revokeSession: (id: string) => del(`/v1/me/sessions/${encodeURIComponent(id)}`),
  exportData: () => request<Record<string, unknown>>('/v1/me/export'),
  deleteAccount: (password: string) => post<void>('/v1/me/delete', { password }),
  sync: (state: SyncState) => put<{ state: SyncState }>('/v1/me/learning-state', { state }),
};

export const adminApi = {
  stats: () => request<AdminStats>('/v1/admin/stats'),
  users: (params: { search?: string; role?: string; status?: string; page?: number }) =>
    request<{ users: User[]; total: number; page: number; pageSize: number }>(`/v1/admin/users${qs(params)}`),
  createUser: (body: { username: string; displayName?: string; role: Role }) => post<CreatedUser>('/v1/admin/users', body),
  bulkCreate: (users: { username: string; displayName?: string }[]) => post<{ created: CreatedUser[] }>('/v1/admin/users/bulk', { users }),
  user: (id: string) => request<UserDetail>(`/v1/admin/users/${encodeURIComponent(id)}`),
  updateUser: (id: string, body: { displayName?: string; role?: Role; status?: 'active' | 'disabled' }) =>
    patch<{ user: User }>(`/v1/admin/users/${encodeURIComponent(id)}`, body),
  resetPassword: (id: string) => post<{ temporaryPassword: string }>(`/v1/admin/users/${encodeURIComponent(id)}/reset-password`),
  unlock: (id: string) => post<void>(`/v1/admin/users/${encodeURIComponent(id)}/unlock`),
  deleteUser: (id: string) => del(`/v1/admin/users/${encodeURIComponent(id)}`),
  audit: (params: { page?: number; action?: string }) =>
    request<{ entries: AuditEntry[]; total: number; page: number; pageSize: number }>(`/v1/admin/audit${qs(params)}`),
  settings: () => request<{ settings: AdminSettings }>('/v1/admin/settings'),
  updateSettings: (body: Partial<AdminSettings>) => patch<{ settings: AdminSettings }>('/v1/admin/settings', body),
  permissions: () => request<{ groups: PermissionGroup[] }>('/v1/admin/permissions'),
  roles: () => request<{ roles: RoleInfo[]; assignable: Role[] }>('/v1/admin/roles'),
  role: (id: string) => request<{ role: RoleInfo }>(`/v1/admin/roles/${encodeURIComponent(id)}`),
  createRole: (body: { name: string; description?: string; permissions: Permission[] }) => post<{ role: RoleInfo }>('/v1/admin/roles', body),
  updateRole: (id: string, body: { name?: string; description?: string; permissions?: Permission[] }) =>
    patch<{ role: RoleInfo }>(`/v1/admin/roles/${encodeURIComponent(id)}`, body),
  deleteRole: (id: string) => del(`/v1/admin/roles/${encodeURIComponent(id)}`),
  integrations: () => request<{ encryptionAvailable: boolean; integrations: Integration[] }>('/v1/admin/integrations'),
  updateIntegration: (provider: ProviderId, body: { apiKey?: string; enabled?: boolean; model?: string }) =>
    patch<{ integration: Integration }>(`/v1/admin/integrations/${provider}`, body),
  removeIntegrationKey: (provider: ProviderId) => request<{ integration: Integration }>(`/v1/admin/integrations/${provider}/key`, { method: 'DELETE' }),
  testIntegration: (provider: ProviderId, apiKey?: string) =>
    post<{ result: TestResult }>(`/v1/admin/integrations/${provider}/test`, apiKey === undefined ? {} : { apiKey }),
};

export const can = (user: User | null | undefined, permission: Permission) => Boolean(user?.permissions?.includes(permission));

export const LANGUAGES = [
  { code: 'tw', label: 'Twi' },
  { code: 'fat', label: 'Fante' },
  { code: 'ee', label: 'Ewe' },
  { code: 'gaa', label: 'Ga' },
  { code: 'dag', label: 'Dagbani' },
  { code: 'gur', label: 'Gurene (Frafra)' },
  { code: 'kus', label: 'Kusaal' },
] as const;
