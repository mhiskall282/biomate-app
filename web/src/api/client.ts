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
  | 'unknown';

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
  internal: 'Something went wrong on our side. Please try again.',
  unknown: 'Something went wrong. Please try again.',
};

export function friendlyMessage(err: unknown): string {
  if (err instanceof ApiFailure) return FRIENDLY[err.code] ?? err.message;
  return FRIENDLY.unknown!;
}

const TIMEOUT_MS = 45_000;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new ApiFailure('offline', FRIENDLY.offline!);
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') throw new ApiFailure('timeout', FRIENDLY.timeout!);
    throw new ApiFailure('network', FRIENDLY.network!);
  }
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ApiFailure(res.ok ? 'unknown' : 'network', FRIENDLY.network!);
  }
  if (!res.ok) {
    const e = (body as { error?: { code?: string; message?: string } })?.error;
    throw new ApiFailure((e?.code as ApiErrorCode) ?? 'unknown', e?.message ?? FRIENDLY.unknown!);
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
  features: { ai: boolean; translate: boolean; videos: boolean };
}

const post = <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  health: () => request<Health>('/health'),
  tutor: (body: TutorRequest) => post<{ answer: string }>('/v1/tutor', body),
  quiz: (topicTitle: string, subtopics: string[]) => post<{ questions: QuizQuestion[] }>('/v1/quiz', { topicTitle, subtopics, count: 5 }),
  identify: (imageDataUrl: string) => post<Specimen>('/v1/identify', { imageDataUrl }),
  translate: (text: string, language: string) => post<{ text: string }>('/v1/translate', { text, language }),
  videos: (q: string) => request<{ items: Video[] }>(`/v1/videos?q=${encodeURIComponent(q)}`),
};

export const LANGUAGES = [
  { code: 'tw', label: 'Twi' },
  { code: 'fat', label: 'Fante' },
  { code: 'ee', label: 'Ewe' },
  { code: 'gaa', label: 'Ga' },
  { code: 'dag', label: 'Dagbani' },
  { code: 'gur', label: 'Gurene (Frafra)' },
] as const;
