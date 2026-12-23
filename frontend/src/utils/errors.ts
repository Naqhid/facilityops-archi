import axios from 'axios';
import type { ApiErrorBody } from '../types/common';

/** Turns any thrown value into a message that is safe to show to the user. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const data = error.response.data as Partial<ApiErrorBody> | undefined;
      if (data && typeof data.message === 'string' && data.message) return data.message;
      return `Request failed (${error.response.status})`;
    }
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond.';
    return 'Cannot reach the server. Check your connection and try again.';
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}

/**
 * Splits a failed save into per-field messages (shown under the inputs) and one general message
 * (shown in the form banner, for example "Asset code already exists: AST-0001").
 */
export function parseSubmitError(error: unknown): { fieldErrors: Record<string, string>; message: string } {
  const fieldErrors = getFieldErrors(error);
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  return {
    fieldErrors,
    message: hasFieldErrors ? 'Please correct the highlighted fields.' : getErrorMessage(error),
  };
}

/** Field-level validation messages from a 400 response, keyed by request field name. */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ApiErrorBody> | undefined;
    if (data?.fieldErrors) return data.fieldErrors;
  }
  return {};
}
