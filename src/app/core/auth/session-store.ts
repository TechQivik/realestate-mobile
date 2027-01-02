import { Injectable, computed, inject, signal } from '@angular/core';
import { Session } from '../api/models';
import { SessionVault } from '../storage/session-vault';

/** Who is signed in. Holds no network code, so the interceptor can use it. */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly vault = inject(SessionVault);
  private readonly state = signal<Session | null>(null);

  readonly session = this.state.asReadonly();
  readonly email = computed(() => this.state()?.email ?? null);
  readonly signedIn = computed(() => this.state() !== null);

  async restore(): Promise<void> {
    this.state.set(await this.vault.read());
  }
  async set(session: Session): Promise<void> {
    this.state.set(session);
    await this.vault.write(session);
  }
  async clear(): Promise<void> {
    this.state.set(null);
    await this.vault.clear();
  }
}
