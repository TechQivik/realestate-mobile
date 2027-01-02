import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiError, toApiError } from './api/api-error';
import { BuyerApi } from './api/buyer-api';
import { EMPTY_FILTER, PropertySummary, SearchFilter } from './api/models';
import { LocalStore } from './storage/local-store';

const FILTER_KEY = 'search-filter';
const RECENT_KEY = 'recent-searches';
const CACHE_KEY = 'last-results';

/** Filters and results of the Explore tab. They outlive the page, so going back keeps both. */
@Injectable({ providedIn: 'root' })
export class SearchStore {
  private readonly api = inject(BuyerApi);
  private readonly local = inject(LocalStore);
  private request = 0;
  private page = 0;

  readonly filter = signal<SearchFilter>(EMPTY_FILTER);
  readonly homes = signal<PropertySummary[]>([]);
  readonly total = signal<number | null>(null);
  readonly hasMore = signal(false);
  readonly loading = signal(true);
  readonly error = signal<ApiError | null>(null);
  /** Set when an older copy is shown because the server can't be reached. */
  readonly savedCopyFrom = signal<Date | null>(null);
  readonly recent = signal<string[]>([]);

  readonly activeFilters = computed(() => {
    const f = this.filter();
    return f.categories.length + f.bedrooms.length + (f.minRupees || f.maxRupees ? 1 : 0);
  });

  async restore(): Promise<void> {
    this.filter.set({ ...EMPTY_FILTER, ...(await this.local.get<Partial<SearchFilter>>(FILTER_KEY)) });
    this.recent.set((await this.local.get<string[]>(RECENT_KEY)) ?? []);
  }

  async change(part: Partial<SearchFilter>): Promise<void> {
    this.filter.update((filter) => ({ ...filter, ...part }));
    void this.local.set(FILTER_KEY, this.filter());
    await this.reload();
  }

  /** First load of the Explore tab, unless Home has already started a search for it. */
  start(): void {
    if (!this.request) void this.reload();
  }

  /** `quiet` keeps the current list on screen, for pull to refresh. */
  async reload(quiet = false): Promise<void> {
    const request = ++this.request;
    if (!quiet) this.loading.set(true);
    this.error.set(null);
    try {
      const result = await this.api.search(this.filter(), 1);
      if (request !== this.request) return; // A newer search is running.
      this.page = 1;
      this.homes.set(result.items);
      this.total.set(result.total);
      this.hasMore.set(result.hasMore);
      this.savedCopyFrom.set(null);
      void this.local.set(CACHE_KEY, { at: Date.now(), filter: this.filter(), homes: result.items });
    } catch (error) {
      if (request !== this.request) return;
      await this.fallBack(toApiError(error));
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }

  async loadMore(): Promise<void> {
    const request = this.request;
    try {
      const result = await this.api.search(this.filter(), this.page + 1);
      if (request !== this.request) return;
      this.page++;
      // A home added meanwhile shifts the pages, which can repeat an item.
      const seen = new Set(this.homes().map((home) => home.id));
      this.homes.update((homes) => [...homes, ...result.items.filter((home) => !seen.has(home.id))]);
      this.hasMore.set(result.hasMore);
    } catch (error) {
      if (request === this.request) this.error.set(toApiError(error));
    }
  }

  remember(locality: string): void {
    const text = locality.trim();
    if (text.length < 3) return;
    this.recent.update((list) => [text, ...list.filter((other) => other.toLowerCase() !== text.toLowerCase())].slice(0, 5));
    void this.local.set(RECENT_KEY, this.recent());
  }

  private async fallBack(error: ApiError): Promise<void> {
    const copy = await this.local.get<{ at: number; filter: SearchFilter; homes: PropertySummary[] }>(CACHE_KEY);
    const usable = copy && JSON.stringify(copy.filter) === JSON.stringify(this.filter()) && copy.homes.length;
    this.error.set(error);
    this.hasMore.set(false);
    this.total.set(null);
    this.homes.set(usable ? copy.homes : []);
    this.savedCopyFrom.set(usable ? new Date(copy.at) : null);
  }
}
