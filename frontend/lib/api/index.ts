import { httpApi } from "./http-api";
import { mockApi } from "./mock/mock-api";
import type { Api } from "./types";

/**
 * The API the app talks to. Import `api` from here, never from ./mock or ./http-api directly.
 * NEXT_PUBLIC_API_MODE=http uses the real backend; anything else uses the in-browser mock.
 */
export const API_MODE = process.env.NEXT_PUBLIC_API_MODE === "http" ? "http" : "mock";

export const api: Api = API_MODE === "http" ? httpApi : mockApi;

export type {
  Api,
  ClaimQuery,
  Identity,
  OfficerActionInput,
  SignedIn,
  UploadOptions,
} from "./types";
export { ApiError, errorMessage } from "./api-error";
