import { Component, computed, inject, input } from '@angular/core';
import { IonIcon, NavController } from '@ionic/angular';
import { PropertySummary } from '../core/api/models';
import { I18n } from '../core/i18n/i18n';
import { PropertyStore } from '../core/property-store';
import { SavedStore } from '../core/saved-store';
import { Photo } from './photo';

@Component({
  selector: 'app-home-card',
  imports: [IonIcon, Photo],
  template: `
    <article>
      <a [href]="'/property/' + home().id" (click)="open($event)">
        <app-photo [src]="home().coverImage" [alt]="home().title" />
        <div class="text">
          <strong>{{ i18n.price(home()) }}</strong>
          <h2>{{ home().title }}</h2>
          @if (i18n.facts(home()); as facts) { <p>{{ facts }}</p> }
          <p>{{ home().locality }}</p>
        </div>
      </a>
      @if (home().has360) { <span class="tour"><ion-icon name="scan-outline" aria-hidden="true" />{{ i18n.t('home.tour') }}</span> }
      <button type="button" class="heart" [attr.aria-pressed]="saved()" [attr.aria-label]="i18n.t('home.save') + ': ' + home().title" (click)="toggle()">
        <ion-icon [name]="saved() ? 'heart' : 'heart-outline'" aria-hidden="true" />
      </button>
    </article>
  `,
  styles: `
    article { position: relative; margin-bottom: 16px; overflow: hidden; border-radius: 12px; background: #fff; }
    a { display: block; color: inherit; text-decoration: none; }
    .text { padding: 12px 16px 16px; }
    strong { color: var(--ion-color-primary); font-size: 1.25rem; }
    h2 { margin: 2px 0 4px; font: 500 1.125rem/1.35 var(--app-serif); }
    p { margin: 0; color: var(--app-muted); line-height: 1.45; }
    .tour { position: absolute; top: 12px; left: 12px; display: flex; gap: 6px; align-items: center; padding: 6px 10px; border-radius: 8px; background: var(--ion-color-primary); color: #fff; font-size: .875rem; pointer-events: none; }
    .heart { position: absolute; top: 8px; right: 8px; display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: #fff; color: var(--ion-color-danger); font-size: 1.5rem; }
  `,
})
export class HomeCard {
  protected readonly i18n = inject(I18n);
  private readonly store = inject(SavedStore);
  private readonly properties = inject(PropertyStore);
  private readonly nav = inject(NavController);

  readonly home = input.required<PropertySummary>();
  protected readonly saved = computed(() => this.store.isSaved(this.home().id));

  protected open(event: Event): void {
    event.preventDefault();
    this.properties.preview = this.home();
    void this.nav.navigateForward(['/property', this.home().id]);
  }
  protected toggle(): void {
    void this.store.toggle(this.home());
  }
}
