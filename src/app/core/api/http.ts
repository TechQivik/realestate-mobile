import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toApiError } from './api-error';

/** Marks a request that must carry the access token. */
export const NEEDS_SESSION = new HttpContextToken<boolean>(() => false);

/** Long, because a sleeping server can take most of a minute to answer its first call. */
const TIMEOUT_MS = 60_000;

interface RequestOptions {
  query?: Record<string, string | number>;
  body?: unknown;
  session?: boolean;
}

/** All network traffic goes through here: base address, timeout and error mapping. */
@Injectable({ providedIn: 'root' })
export class ApiHttp {
  private readonly http = inject(HttpClient);

  async send<T>(method: 'GET' | 'POST' | 'DELETE', path: string, options: RequestOptions = {}): Promise<T> {
    try {
      return await firstValueFrom(
        this.http
          .request<T>(method, environment.apiOrigin + path, {
            params: options.query,
            body: options.body,
            context: new HttpContext().set(NEEDS_SESSION, options.session ?? false),
          })
          .pipe(timeout(TIMEOUT_MS)),
      );
    } catch (error) {
      throw toApiError(error);
    }
  }
}
