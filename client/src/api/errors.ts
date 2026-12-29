import axios from 'axios';
import type { ApiErrorBody } from '../types';

/**
 * Text to show for a failed request.
 *
 * Preference order:
 *   1. the server's per-field validation messages: the envelope message for
 *      a 422 is just "Validation failed", which tells the user nothing
 *   2. the envelope's own message ("Invalid email or password", ...)
 *   3. `fallback`, for failures that never produced a JSON body: network
 *      down, timeout, or an HTML error page from a proxy
 */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (!axios.isAxiosError<ApiErrorBody>(err)) return fallback;

  const body = err.response?.data;
  const fieldMessages = body?.errors?.map((e) => e.message).filter(Boolean) ?? [];
  if (fieldMessages.length > 0) return fieldMessages.join('. ');

  return body?.message ?? fallback;
}

/**
 * True when a request was aborted on purpose (see useTasks). Kept here so
 * hooks and components never need to import axios themselves.
 */
export const isRequestCanceled = (err: unknown): boolean => axios.isCancel(err);
