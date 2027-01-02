import { Component, computed, inject } from '@angular/core';
import { IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent, IonSpinner, IonToolbar, ModalController, NavController, RefresherCustomEvent } from '@ionic/angular';
import { EMPTY_FILTER, SearchFilter } from '../../core/api/models';
import { I18n } from '../../core/i18n/i18n';
import { MessageKey } from '../../core/i18n/en';
import { LatestStore } from '../../core/latest-store';
import { SearchStore } from '../../core/search-store';
import { HomeCard } from '../../shared/home-card';
import { StateMessage } from '../../shared/state-message';
import { FilterSheet } from '../explore/filter-sheet';
import { HomeTourBanner } from './home-tour-banner';

interface Tile { label: MessageKey; icon: string; color: string; back: string; filter: Partial<SearchFilter>; more?: boolean }

/** Every tile opens the Explore tab with a filter that the server supports. */
const TILES: Tile[] = [
  { label: 'explore.buy', icon: 'home-outline', color: '#0b57d0', back: '#e3eeff', filter: {} },
  { label: 'explore.rent', icon: 'key-outline', color: '#8a2be2', back: '#f3e6ff', filter: { transactionType: 'RENT' } },
  { label: 'start.flats', icon: 'business-outline', color: '#c75a00', back: '#ffefdd', filter: { categories: ['APARTMENT'] } },
  { label: 'start.villas', icon: 'bed-outline', color: '#007a94', back: '#dcf6fb', filter: { categories: ['INDEPENDENT_HOUSE'] } },
  { label: 'start.commercial', icon: 'storefront-outline', color: '#4b3fd6', back: '#e9e7ff', filter: { categories: ['COMMERCIAL'] } },
  { label: 'start.plots', icon: 'map-outline', color: '#0b7f4f', back: '#def7ea', filter: { categories: ['PLOT'] } },
  { label: 'start.newest', icon: 'sparkles-outline', color: '#b3268c', back: '#ffe5f6', filter: { sort: 'NEWEST' } },
  { label: 'start.more', icon: 'apps-outline', color: '#0b57d0', back: '#e3eeff', filter: {}, more: true },
];

@Component({
  selector: 'app-home-page',
  imports: [HomeCard, HomeTourBanner, IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent, IonSpinner, IonToolbar, StateMessage],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  protected readonly i18n = inject(I18n);
  protected readonly latest = inject(LatestStore);
  private readonly search = inject(SearchStore);
  private readonly nav = inject(NavController);
  private readonly modals = inject(ModalController);

  protected readonly tiles = TILES;
  protected readonly newest = computed(() => this.latest.homes()?.slice(0, 5) ?? []);
  protected readonly tours = computed(() => this.latest.homes()?.filter((home) => home.has360).slice(0, 6) ?? []);
  protected readonly withTour = computed(() => this.tours().at(0));

  constructor() {
    void this.latest.load();
  }

  protected async open(tile: Tile): Promise<void> {
    await this.show(tile.filter);
    if (!tile.more) return;
    const modal = await this.modals.create({ component: FilterSheet, breakpoints: [0, 1], initialBreakpoint: 1, handle: false, expandToScroll: false });
    await modal.present();
  }
  protected async find(event: Event, locality: string): Promise<void> {
    event.preventDefault();
    this.search.remember(locality);
    await this.show({ locality: locality.trim() });
  }
  /** Starts from a clean filter, so no forgotten choice hides homes. */
  protected async show(filter: Partial<SearchFilter>): Promise<void> {
    void this.search.change({ ...EMPTY_FILTER, ...filter });
    await this.nav.navigateRoot('/tabs/explore');
  }
  protected async refresh(event: Event): Promise<void> {
    await this.latest.load();
    await (event as RefresherCustomEvent).target.complete();
  }
}
