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
  host: { '[class.tall]': 'tall()' },
  template: `
    <article>
      <a [href]="'/property/' + home().id" (click)="open($event)">
        <app-photo [src]="home().coverImage" [alt]="home().title" />
        <div class="text">
          <strong>{{ i18n.price(home()) }}</strong>
          <h2>{{ home().title }}</h2>
          @if (i18n.facts(home()); as facts) { <p>{{ facts }}</p> }
          @if (i18n.more(home()); as more) { <p>{{ more }}</p> }
          <p class="place"><ion-icon name="location-outline" aria-hidden="true" />{{ home().locality }}</p>
        </div>
      </a>
      @if (home().has360) { <span class="tour"><ion-icon name="scan-outline" aria-hidden="true" />{{ i18n.t('home.tour') }}</span> }
      @if (home().sample) { <span class="sample">{{ i18n.t('home.sample') }}</span> }
      <button type="button" class="heart" [attr.aria-pressed]="saved()" [attr.aria-label]="i18n.t('home.save') + ': ' + home().title" (click)="toggle()">
        <ion-icon [name]="saved() ? 'heart' : 'heart-outline'" aria-hidden="true" />
      </button>
    </article>
  `,
  styles: `
    article { position: relative; margin-bottom: 12px; border-radius: 16px; background: #fff; box-shadow: var(--app-shadow); }
    a { display: grid; grid-template-columns: 116px 1fr; gap: 14px; min-height: 132px; padding: 10px; color: inherit; text-decoration: none; }
    app-photo { height: 100%; min-height: 112px; overflow: hidden; aspect-ratio: auto; border-radius: 12px; }
    .text { align-self: center; min-width: 0; }
    strong { display: block; padding-right: 44px; color: var(--ion-color-primary); font-size: 1.125rem; font-weight: 800; }
    h2 { margin: 2px 0 4px; font-size: .9375rem; font-weight: 700; line-height: 1.35; }
    p { margin: 0; color: var(--app-muted); font-size: .8125rem; line-height: 1.5; }
    .place { display: flex; gap: 4px; align-items: center; }
    .place ion-icon { flex: none; }
    .tour { position: absolute; bottom: 16px; left: 16px; display: flex; gap: 4px; align-items: center; padding: 3px 7px; border-radius: 8px; background: var(--ion-color-primary); color: #fff; font-size: .6875rem; font-weight: 600; pointer-events: none; }
    .sample { position: absolute; top: 16px; left: 16px; padding: 3px 8px; border-radius: 8px; background: #fff3e4; color: #7a3d00; font-size: .6875rem; font-weight: 700; pointer-events: none; }
    :host(.tall) { flex: 0 0 264px; scroll-snap-align: start; }
    :host(.tall) article { height: 100%; margin: 0; }
    :host(.tall) a { display: block; padding: 0 0 14px; }
    :host(.tall) app-photo { height: 168px; border-radius: 16px 16px 0 0; }
    :host(.tall) .text { padding: 12px 14px 0; }
    :host(.tall) strong { padding: 0; }
    :host(.tall) .tour { top: 132px; bottom: auto; left: 10px; padding: 5px 9px; font-size: .75rem; }
    :host(.tall) .sample { top: 12px; left: 10px; }
    :host(.tall) .heart { top: 8px; right: 8px; width: 44px; height: 44px; background: #fff; }
    .heart { position: absolute; top: 2px; right: 2px; display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: none; color: var(--ion-color-danger); font-size: 1.375rem; }
  `,
})
export class HomeCard {
  protected readonly i18n = inject(I18n);
  private readonly store = inject(SavedStore);
  private readonly properties = inject(PropertyStore);
  private readonly nav = inject(NavController);

  readonly home = input.required<PropertySummary>();
  /** Large picture on top, for the sideways row on Home. */
  readonly tall = input(false);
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
