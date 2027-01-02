import { Component, computed, inject, signal } from '@angular/core';
import { IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonSelect, IonSelectOption, IonTitle, IonToolbar, ModalController } from '@ionic/angular';
import { CATEGORIES, Category, EMPTY_FILTER, SearchFilter, SortOrder } from '../../core/api/models';
import { I18n } from '../../core/i18n/i18n';
import { SearchStore } from '../../core/search-store';

const LAKH = 100_000;
/** The same budget steps as the website. */
const SALE_STEPS = [5, 10, 20, 30, 40, 50, 60, 75, 90, 100, 150, 200, 300, 500, 1000].map((lakh) => lakh * LAKH);
const RENT_STEPS = [5000, 8000, 10000, 15000, 20000, 30000, 50000, 100000];

@Component({
  selector: 'app-filter-sheet',
  imports: [IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonSelect, IonSelectOption, IonTitle, IonToolbar],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ i18n.t('filter.title') }}</ion-title>
        <ion-buttons slot="end"><ion-button (click)="close()" [attr.aria-label]="i18n.t('common.close')"><ion-icon slot="icon-only" name="close-outline" /></ion-button></ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <main class="app-page">
        <h2 id="f-type">{{ i18n.t('filter.type') }}</h2>
        <div class="chips" role="group" aria-labelledby="f-type">
          @for (category of categories; track category) {
            <button type="button" class="chip" [attr.aria-pressed]="draft().categories.includes(category)" (click)="toggle('categories', category)">{{ typeLabel(category) }}</button>
          }
        </div>
        <h2 id="f-bed">{{ i18n.t('filter.bedrooms') }}</h2>
        <div class="chips" role="group" aria-labelledby="f-bed">
          @for (n of [1, 2, 3, 4, 5]; track n) {
            <button type="button" class="chip" [attr.aria-pressed]="draft().bedrooms.includes(n)" (click)="toggle('bedrooms', n)">{{ n === 5 ? i18n.t('home.bedroomsMore') : i18n.t('home.bedrooms', { count: n }) }}</button>
          }
        </div>
        <h2>{{ i18n.t(draft().transactionType === 'RENT' ? 'filter.budgetRent' : 'filter.budget') }}</h2>
        <div class="range">
          <ion-select fill="outline" labelPlacement="stacked" interface="popover" [label]="i18n.t('filter.min')" [value]="draft().minRupees" (ionChange)="set({ minRupees: $event.detail.value })">
            <ion-select-option [value]="null">{{ i18n.t('filter.any') }}</ion-select-option>
            @for (step of minSteps(); track step) { <ion-select-option [value]="step">{{ i18n.rupees(step) }}</ion-select-option> }
          </ion-select>
          <ion-select fill="outline" labelPlacement="stacked" interface="popover" [label]="i18n.t('filter.max')" [value]="draft().maxRupees" (ionChange)="set({ maxRupees: $event.detail.value })">
            <ion-select-option [value]="null">{{ i18n.t('filter.any') }}</ion-select-option>
            @for (step of maxSteps(); track step) { <ion-select-option [value]="step">{{ i18n.rupees(step) }}</ion-select-option> }
          </ion-select>
        </div>
        <h2 id="f-sort">{{ i18n.t('filter.sort') }}</h2>
        <div class="chips" role="group" aria-labelledby="f-sort">
          @for (sort of sorts; track sort) {
            <button type="button" class="chip" [attr.aria-pressed]="draft().sort === sort" (click)="set({ sort })">{{ sortLabel(sort) }}</button>
          }
        </div>
      </main>
    </ion-content>
    <ion-footer>
      <ion-toolbar>
        <div class="actions">
          <ion-button fill="clear" (click)="clear()">{{ i18n.t('filter.clear') }}</ion-button>
          <ion-button (click)="apply()">{{ i18n.t('filter.show') }}</ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: `
    h2 { margin: 24px 0 12px; font-size: 1rem; font-weight: 600; }
    .range { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .actions { display: grid; grid-template-columns: auto 1fr; gap: 12px; padding: 4px 16px; }
  `,
})
export class FilterSheet {
  protected readonly i18n = inject(I18n);
  private readonly search = inject(SearchStore);
  private readonly modals = inject(ModalController);

  protected readonly categories = CATEGORIES;
  protected readonly sorts: SortOrder[] = ['NEWEST', 'PRICE_ASC', 'PRICE_DESC'];
  protected readonly draft = signal<SearchFilter>(this.search.filter());
  private readonly steps = computed(() => (this.draft().transactionType === 'RENT' ? RENT_STEPS : SALE_STEPS));
  // Each list leaves out values that would make the range impossible.
  protected readonly minSteps = computed(() => this.steps().filter((step) => step < (this.draft().maxRupees ?? Infinity)));
  protected readonly maxSteps = computed(() => this.steps().filter((step) => step > (this.draft().minRupees ?? 0)));

  protected typeLabel(category: Category): string {
    return this.i18n.t(`category.${category}`);
  }
  protected sortLabel(sort: SortOrder): string {
    return this.i18n.t(`sort.${sort}`);
  }
  protected set(part: Partial<SearchFilter>): void {
    this.draft.update((draft) => ({ ...draft, ...part }));
  }
  protected toggle<K extends 'categories' | 'bedrooms'>(key: K, value: SearchFilter[K][number]): void {
    const list = this.draft()[key] as unknown[];
    this.set({ [key]: list.includes(value) ? list.filter((other) => other !== value) : [...list, value] });
  }
  protected clear(): void {
    const { transactionType, locality } = this.draft();
    this.draft.set({ ...EMPTY_FILTER, transactionType, locality });
  }
  protected apply(): void {
    void this.search.change(this.draft());
    void this.close();
  }
  protected close(): Promise<boolean> {
    return this.modals.dismiss();
  }
}
