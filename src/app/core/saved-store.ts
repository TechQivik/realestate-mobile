import { Injectable, computed, inject, signal } from '@angular/core';
import { BuyerApi } from './api/buyer-api';
import { ApiError } from './api/api-error';
import { PropertySummary } from './api/models';
import { SessionStore } from './auth/session-store';
import { LocalStore } from './storage/local-store';

const KEY = 'saved-homes';

interface SavedState {
  homes: PropertySummary[];
  /** Changes the server has not confirmed yet, by property id. */
  pending: Record<string, 'add' | 'remove'>;
}

/** Saved homes. Changes show at once, work offline, and reach the server when it can store them. */
@Injectable({ providedIn: 'root' })
export class SavedStore {
  private readonly api = inject(BuyerApi);
  private readonly session = inject(SessionStore);
  private readonly local = inject(LocalStore);
  private readonly state = signal<SavedState>({ homes: [], pending: {} });
  private syncing: Promise<void> | null = null;

  readonly homes = computed(() => this.state().homes);
  private readonly ids = computed(() => new Set(this.homes().map((home) => home.id)));

  isSaved(id: string): boolean {
    return this.ids().has(id);
  }

  async restore(): Promise<void> {
    const stored = await this.local.get<SavedState>(KEY);
    if (stored?.homes) this.state.set(stored);
  }

  async toggle(home: PropertySummary): Promise<boolean> {
    const add = !this.isSaved(home.id);
    await this.update(({ homes, pending }) => ({
      homes: add ? [home, ...homes] : homes.filter((other) => other.id !== home.id),
      pending: this.api.storesSavedHomes ? { ...pending, [home.id]: add ? 'add' : 'remove' } : {},
    }));
    void this.sync();
    return add;
  }

  /** Sends waiting changes, then takes the server's list. Failures stay waiting for the next call. */
  sync(): Promise<void> {
    if (!this.api.storesSavedHomes || !this.session.signedIn()) return Promise.resolve();
    this.syncing ??= this.run().finally(() => (this.syncing = null));
    return this.syncing;
  }

  /** On a shared phone the next person must not see the last account's homes. */
  async forgetAccount(): Promise<void> {
    if (this.api.storesSavedHomes) await this.update(() => ({ homes: [], pending: {} }));
  }

  private async run(): Promise<void> {
    const email = this.session.email();
    try {
      for (let next = this.nextPending(); next; next = this.nextPending()) {
        const [id, change] = next;
        try {
          await (change === 'add' ? this.api.saveHome(id) : this.api.unsaveHome(id));
        } catch (error) {
          // The home was taken down: there is nothing left to save.
          if (!(error instanceof ApiError && error.kind === 'notFound')) throw error;
        }
        if (this.session.email() !== email) return;
        await this.update(({ homes, pending }) => {
          if (pending[id] !== change) return { homes, pending }; // Tapped again meanwhile.
          const { [id]: _done, ...rest } = pending;
          return { homes, pending: rest };
        });
      }
      const homes = await this.api.savedHomes();
      if (this.session.email() === email && !this.nextPending()) await this.update(() => ({ homes, pending: {} }));
    } catch {
      // Offline or server trouble. The change is stored and goes out with the next sync.
    }
  }

  private nextPending(): [string, 'add' | 'remove'] | undefined {
    return Object.entries(this.state().pending)[0];
  }

  private async update(change: (state: SavedState) => SavedState): Promise<void> {
    this.state.update(change);
    await this.local.set(KEY, this.state());
  }
}
