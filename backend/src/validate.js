import { badRequest } from './errors.js';

// Returns a trimmed string within limits, or throws a 400.
export function requiredString(body, field, max) {
  const v = body?.[field];
  if (typeof v !== 'string' || v.trim().length === 0) throw badRequest(`"${field}" is required.`);
  if (v.length > max) throw badRequest(`"${field}" must be at most ${max} characters.`);
  return v.trim();
}

export function optionalString(body, field, max) {
  const v = body?.[field];
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string') throw badRequest(`"${field}" must be a string.`);
  if (v.length > max) throw badRequest(`"${field}" must be at most ${max} characters.`);
  return v.trim();
}

export function oneOf(body, field, allowed, fallback) {
  const v = body?.[field];
  if (v === undefined || v === null || v === '') return fallback;
  if (!allowed.includes(v)) throw badRequest(`"${field}" must be one of: ${allowed.join(', ')}.`);
  return v;
}

export function optionalStringList(body, field, maxItems, maxEach) {
  const v = body?.[field];
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > maxItems || v.some((s) => typeof s !== 'string' || s.length > maxEach)) {
    throw badRequest(`"${field}" must be a list of at most ${maxItems} short strings.`);
  }
  return v.map((s) => s.trim()).filter(Boolean);
}
