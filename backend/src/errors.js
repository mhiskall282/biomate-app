// Errors whose code and message are safe to show to clients. Anything else becomes a generic 500.
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    if (details) this.details = details;
  }
}

export const badRequest = (message, details) => new ApiError(400, 'bad_request', message, details);
export const unauthorized = (message = 'Please sign in to continue.') => new ApiError(401, 'unauthenticated', message);
export const forbidden = (message = "You don't have permission to do that.") => new ApiError(403, 'forbidden', message);
export const notFound = (message = 'Not found.') => new ApiError(404, 'not_found', message);
export const conflict = (code, message) => new ApiError(409, code, message);
export const notConfigured = (feature) =>
  new ApiError(503, `${feature}_not_configured`, `This BioMate server has no ${feature} provider configured.`);
export const upstreamUnavailable = () =>
  new ApiError(502, 'upstream_unavailable', 'The learning service is temporarily unavailable. Please try again.');
export const providerOutOfCredit = (feature) =>
  new ApiError(
    503,
    `${feature}_out_of_credit`,
    `The ${feature} service has run out of credit. Please tell your administrator.`,
  );
