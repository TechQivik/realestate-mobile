import { Component, inject, input } from '@angular/core';
import { IonIcon, NavController } from '@ionic/angular';
import { I18n } from '../../core/i18n/i18n';

/** Opens the 360° view of the newest home that has one. */
@Component({
  selector: 'app-home-tour-banner',
  imports: [IonIcon],
  template: `
    <button type="button" (click)="open()">
      <span><strong>{{ i18n.t('start.tour') }}</strong>{{ i18n.t('start.tourText') }}</span>
      <svg viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <circle cx="48" cy="48" r="26" fill="#ffffff1f" /><ellipse cx="48" cy="48" rx="11" ry="26" /><path d="M22 48h52" />
        <path d="M30 70C14 65 5 57 5 48c0-12 18-21 43-21M66 70c16-5 25-13 25-22 0-8-8-14-20-18M58 64l9 6-7 9" stroke="#7db4ff" />
      </svg>
      <ion-icon name="chevron-forward" aria-hidden="true" />
    </button>
  `,
  styles: `
    button { display: flex; align-items: center; gap: 12px; width: 100%; padding: 16px; border-radius: 16px; background: var(--app-gradient); color: #fff; font: 400 .875rem/1.5 var(--ion-font-family); text-align: start; }
    span { flex: 1; }
    strong { display: block; margin-bottom: 2px; font-size: 1.125rem; }
    svg { flex: none; width: 72px; }
  `,
})
export class HomeTourBanner {
  protected readonly i18n = inject(I18n);
  private readonly nav = inject(NavController);
  readonly homeId = input.required<string>();

  protected open(): void {
    void this.nav.navigateForward(['/property', this.homeId(), 'tour']);
  }
}
