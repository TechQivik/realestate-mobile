import { HttpBackend, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessionStore } from './session-store';

interface RefreshReply { data: { accessToken: string; refreshToken: string } }

/** Swaps an expired access token once, however many requests are waiting for it. */
@Injectable({ providedIn: 'root' })
export class TokenRefresher {
  // Skips the interceptor, so a failed refresh cannot start another one.
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly store = inject(SessionStore);
  private running: Promise<string | null> | null = null;

  /** The new access token, or null when the user has to sign in again. Throws when the server can't be reached. */
  refresh(staleToken: string): Promise<string | null> {
    const current = this.store.session();
    // Another request already swapped it.
    if (current && current.accessToken !== staleToken) return Promise.resolve(current.accessToken);
    this.running ??= this.swap().finally(() => (this.running = null));
    return this.running;
  }

  private async swap(): Promise<string | null> {
    const session = this.store.session();
    if (!session?.refreshToken) {
      await this.store.clear();
      return null;
    }
    try {
      const { data } = await firstValueFrom(
        this.http
          .post<RefreshReply>(`${environment.apiOrigin}/api/v1/auth/refresh`, { refreshToken: session.refreshToken })
          .pipe(timeout(60_000)),
      );
      // Signed out while waiting: do not bring the session back.
      if (this.store.session() !== session) return null;
      await this.store.set({ ...session, accessToken: data.accessToken, refreshToken: data.refreshToken });
      return data.accessToken;
    } catch (error) {
      if (error instanceof HttpErrorResponse && [400, 401, 403].includes(error.status)) {
        await this.store.clear();
        return null;
      }
      throw error; // No network is not a reason to sign the user out.
    }
  }
}
