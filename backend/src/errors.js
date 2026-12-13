// A small error type whose code and message are safe to show to clients.
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message) => new ApiError(400, 'bad_request', message);
export const notConfigured = (feature) =>
  new ApiError(503, `${feature}_not_configured`, `This BioMate server has no ${feature} provider configured.`);
export const upstreamUnavailable = () =>
  new ApiError(502, 'upstream_unavailable', 'The learning service is temporarily unavailable. Please try again.');
