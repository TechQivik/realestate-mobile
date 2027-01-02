import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import {
  InfiniteScrollCustomEvent, IonButton, IonContent, IonHeader, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent,
  IonRefresher, IonRefresherContent, IonSearchbar, IonSkeletonText, IonToolbar, ModalController, RefresherCustomEvent,
} from '@ionic/angular';
import { CATEGORIES, Category, EMPTY_FILTER, TransactionType } from '../../core/api/models';
import { I18n } from '../../core/i18n/i18n';
import { SearchStore } from '../../core/search-store';
import { HomeCard } from '../../shared/home-card';
import { StateMessage } from '../../shared/state-message';
import { FilterSheet } from './filter-sheet';

@Component({
  selector: 'app-explore-page',
  imports: [
    HomeCard, IonButton, IonContent, IonHeader, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent, IonRefresher,
    IonRefresherContent, IonSearchbar, IonSkeletonText, IonToolbar, StateMessage,
  ],
  templateUrl: './explore-page.html',
  styleUrl: './explore-page.scss',
})
export class ExplorePage {
  protected readonly i18n = inject(I18n);
  protected readonly search = inject(SearchStore);
  private readonly modals = inject(ModalController);

  private readonly content = viewChild.required(IonContent);
  protected readonly categories = CATEGORIES;
  protected readonly typing = signal(false);
  protected readonly count = computed(() => {
    const total = this.search.total();
    if (total === null) return this.search.error() ? '' : this.i18n.t('explore.countCut');
    return total === 1 ? this.i18n.t('explore.countOne') : this.i18n.t('explore.count', { count: total });
  });

  constructor() {
    this.search.start();
    // A new search starts at the top of the list.
    effect(() => {
      if (this.search.loading()) void this.content().scrollToTop();
    });
  }

  protected setType(transactionType: TransactionType): void {
    if (transactionType === this.search.filter().transactionType) return;
    // Sale and rent budgets are on different scales.
    void this.search.change({ transactionType, minRupees: null, maxRupees: null });
  }
  protected kindLabel(category: Category): string {
    return this.i18n.t(`category.${category}`);
  }
  protected setKind(category: Category | null): void {
    void this.search.change({ categories: category ? [category] : [] });
  }
  protected setLocality(event: Event): void {
    void this.search.change({ locality: (event as CustomEvent<{ value?: string | null }>).detail.value ?? '' });
  }
  protected remember(event: Event): void {
    this.search.remember((event as CustomEvent<{ value?: string | null }>).detail.value ?? '');
  }
  protected useRecent(locality: string): void {
    this.typing.set(false);
    void this.search.change({ locality });
  }
  protected clear(): void {
    void this.search.change({ ...EMPTY_FILTER, transactionType: this.search.filter().transactionType });
  }
  protected async openFilters(): Promise<void> {
    const modal = await this.modals.create({ component: FilterSheet, breakpoints: [0, 1], initialBreakpoint: 1, handle: false, expandToScroll: false });
    await modal.present();
  }
  protected async refresh(event: Event): Promise<void> {
    await this.search.reload(true);
    await (event as RefresherCustomEvent).target.complete();
  }
  protected retryMore(): void {
    this.search.error.set(null);
    void this.search.loadMore();
  }
  protected async more(event: Event): Promise<void> {
    await this.search.loadMore();
    await (event as InfiniteScrollCustomEvent).target.complete();
  }
}
