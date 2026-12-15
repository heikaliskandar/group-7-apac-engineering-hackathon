// Throw this from a route to send a clear error, e.g. throw new HttpError(404, 'Claim 9 not found')
export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}
