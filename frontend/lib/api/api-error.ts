/** An error from the API, with the HTTP status code the backend returned (or would return). */
export class ApiError extends Error {
  constructor(
    /** 400 bad input · 401 not signed in · 403 not allowed · 404 not found · 409 invalid status change · 501 not built yet */
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** A message that is safe to show to the user. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong on our side. Please try again in a moment.";
}
