import { Injectable, inject, signal } from '@angular/core';
import { ApiError, toApiError } from './api/api-error';
import { BuyerApi } from './api/buyer-api';
import { EMPTY_FILTER, PropertySummary } from './api/models';
import { LocalStore } from './storage/local-store';

const KEY = 'latest-homes';

/** The newest homes for sale, for the Home tab. The last list stays on the phone for the next start. */
@Injectable({ providedIn: 'root' })
export class LatestStore {
  private readonly api = inject(BuyerApi);
  private readonly local = inject(LocalStore);
  readonly homes = signal<PropertySummary[] | null>(null);
  readonly error = signal<ApiError | null>(null);

  async load(): Promise<void> {
    this.error.set(null);
    if (!this.homes()) this.homes.set((await this.local.get<PropertySummary[]>(KEY)) ?? null);
    try {
      const { items } = await this.api.search(EMPTY_FILTER, 1);
      this.homes.set(items);
      void this.local.set(KEY, items);
    } catch (error) {
      this.error.set(toApiError(error));
    }
  }
}
