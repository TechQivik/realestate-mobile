import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { MessageKey } from '../i18n/en';

export type ApiErrorKind =
  | 'offline' | 'timeout' | 'signIn' | 'wrongPassword' | 'emailTaken' | 'staffAccount' | 'disabled'
  | 'businessExpired' | 'enquiryLimit' | 'notFound' | 'invalid' | 'rateLimit' | 'server';

/** The single error type that screens handle. Text is always taken from the translations. */
export class ApiError extends Error {
  constructor(readonly kind: ApiErrorKind) {
    super(kind);
    this.name = 'ApiError';
  }
  get messageKey(): MessageKey {
    return `error.${this.kind}`;
  }
}

/** The old routes answer {error: string}; the new ones {error: {code, message}}. */
function serverMessage(body: unknown): string {
  const error = (body as { error?: unknown } | null)?.error;
  if (typeof error === 'string') return error;
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' ? message : '';
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof TimeoutError) return new ApiError('timeout');
  if (!(error instanceof HttpErrorResponse)) return new ApiError('server');
  const message = serverMessage(error.error);
  switch (error.status) {
    case 0: return new ApiError('offline');
    case 400: case 422: return new ApiError('invalid');
    case 401: return new ApiError(/wrong email or password|credential/i.test(message) ? 'wrongPassword' : 'signIn');
    case 402: return new ApiError('enquiryLimit');
    case 403:
      if (/subscription.*expired/i.test(message)) return new ApiError('businessExpired');
      if (/disabled/i.test(message)) return new ApiError('disabled');
      return new ApiError(/staff|admin/i.test(message) ? 'staffAccount' : 'server');
    case 404: return new ApiError('notFound');
    case 409: return new ApiError('emailTaken');
    case 429: return new ApiError('rateLimit');
    default: return new ApiError('server');
  }
}
