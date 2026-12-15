import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from './auth.models';

/** Turns any HTTP error into a short message for the user. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Something went wrong. Please try again.';
  if (error.status === 0) return 'Could not reach the server. Please try again.';
  if (error.status === 429) {
    const seconds = Number(error.headers.get('Retry-After'));
    if (seconds > 0) {
      const minutes = Math.ceil(seconds / 60);
      return `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
    }
    return 'Too many failed attempts. Try again later.';
  }
  const body = error.error as Partial<ApiErrorBody> | null;
  return body?.message ?? 'Something went wrong. Please try again.';
}

/** Server-side validation messages by field name, e.g. { email: 'Email is required.' }. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof HttpErrorResponse)) return {};
  const body = error.error as Partial<ApiErrorBody> | null;
  return Object.fromEntries((body?.fieldErrors ?? []).map((f) => [f.field, f.message]));
}
