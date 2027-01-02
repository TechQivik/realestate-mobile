import { Injectable, inject } from '@angular/core';
import { BuyerApi } from './api/buyer-api';
import { PropertyDetail, PropertySummary } from './api/models';
import { LocalStore } from './storage/local-store';

const KEY = 'viewed-homes';
const KEEP = 20;

/** Homes opened recently, so a details page shows at once and still opens without a connection. */
@Injectable({ providedIn: 'root' })
export class PropertyStore {
  private readonly api = inject(BuyerApi);
  private readonly local = inject(LocalStore);
  /** Summary of the card that was tapped, shown while the details load. */
  preview: PropertySummary | null = null;

  async cached(id: string): Promise<PropertyDetail | null> {
    return (await this.viewed()).find((home) => home.id === id) ?? null;
  }

  async fetch(id: string): Promise<PropertyDetail> {
    const home = await this.api.property(id);
    const others = (await this.viewed()).filter((other) => other.id !== id);
    await this.local.set(KEY, [home, ...others].slice(0, KEEP));
    return home;
  }

  private async viewed(): Promise<PropertyDetail[]> {
    return (await this.local.get<PropertyDetail[]>(KEY)) ?? [];
  }
}
