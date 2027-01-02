import { Component, computed, inject, input, signal } from '@angular/core';
import { IonButton, IonButtons, IonCheckbox, IonContent, IonHeader, IonIcon, IonInput, IonSpinner, IonTitle, IonToolbar, ModalController } from '@ionic/angular';
import { ApiError, toApiError } from '../../core/api/api-error';
import { PropertySummary } from '../../core/api/models';
import { AuthService } from '../../core/auth/auth-service';
import { EnquiryStore } from '../../core/enquiry-store';
import { I18n } from '../../core/i18n/i18n';

@Component({
  selector: 'app-enquiry-sheet',
  imports: [IonButton, IonButtons, IonCheckbox, IonContent, IonHeader, IonIcon, IonInput, IonSpinner, IonTitle, IonToolbar],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ i18n.t('enquiry.title') }}</ion-title>
        <ion-buttons slot="end"><ion-button (click)="close()" [attr.aria-label]="i18n.t('common.close')"><ion-icon slot="icon-only" name="close-outline" /></ion-button></ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <main class="app-page">
        @if (sent()) {
          <div class="done" role="status">
            <ion-icon name="checkmark-circle-outline" aria-hidden="true" />
            <h2 class="app-title">{{ i18n.t('enquiry.sent') }}</h2>
            <p class="app-muted">{{ i18n.t('enquiry.sentText', { phone: digits() }) }}</p>
            <ion-button expand="block" (click)="close()">{{ i18n.t('enquiry.done') }}</ion-button>
          </div>
        } @else {
          <p class="home"><strong>{{ home().title }}</strong><br /><span class="app-muted">{{ home().locality }} · {{ i18n.price(home()) }}</span></p>
          <form novalidate (submit)="send($event)">
            <ion-input
              type="tel" inputmode="numeric" autocomplete="tel-national" fill="outline" labelPlacement="stacked"
              [label]="i18n.t('enquiry.phone')" [helperText]="i18n.t('enquiry.phoneHint')" [errorText]="i18n.t('enquiry.phoneError')"
              [class.ion-invalid]="tried() && !phoneOk()" [class.ion-touched]="tried()" [value]="phone()" (ionInput)="phone.set($event.detail.value ?? '')" />
            <ion-checkbox labelPlacement="end" justify="start" alignment="start" [checked]="consent()" (ionChange)="consent.set($event.detail.checked)">{{ i18n.t('enquiry.consent') }}</ion-checkbox>
            @if (tried() && !consent()) { <p class="problem" role="alert">{{ i18n.t('enquiry.consentError') }}</p> }
            @if (error(); as error) { <p class="app-notice" role="alert"><ion-icon name="alert-circle-outline" aria-hidden="true" />{{ i18n.t(error.messageKey) }}</p> }
            <ion-button type="submit" expand="block" [disabled]="busy()">
              @if (busy()) { <ion-spinner [attr.aria-label]="i18n.t('common.loading')" /> } @else { {{ i18n.t('enquiry.send') }} }
            </ion-button>
          </form>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .home { margin: 8px 0 20px; line-height: 1.5; }
    ion-checkbox { width: 100%; margin: 16px 0; }
    ion-checkbox::part(label) { white-space: normal; line-height: 1.45; }
    .problem { margin: -8px 0 16px; color: var(--ion-color-danger); font-size: .875rem; }
    .done { padding: 48px 0; text-align: center; }
    .done ion-icon { font-size: 4rem; color: var(--ion-color-primary); }
    .done p { margin: 8px 0 32px; }
  `,
})
export class EnquirySheet {
  protected readonly i18n = inject(I18n);
  private readonly enquiries = inject(EnquiryStore);
  private readonly auth = inject(AuthService);
  private readonly modals = inject(ModalController);

  readonly home = input.required<PropertySummary>();
  protected readonly phone = signal('');
  protected readonly consent = signal(false);
  protected readonly tried = signal(false);
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  /** Accepts pasted numbers such as "+91 98765 43210". */
  protected readonly digits = computed(() => {
    const digits = this.phone().replace(/\D/g, '');
    return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  });
  protected readonly phoneOk = computed(() => /^\d{10}$/.test(this.digits()));

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    this.tried.set(true);
    if (this.busy() || !this.phoneOk() || !this.consent()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.enquiries.send(this.home().id, this.digits());
      this.sent.set(true);
    } catch (error) {
      const failure = toApiError(error);
      this.error.set(failure);
      if (failure.kind === 'signIn') {
        await this.auth.signOut();
        await this.auth.ensureSignedIn();
      }
    } finally {
      this.busy.set(false);
    }
  }

  protected close(): void {
    void this.modals.dismiss();
  }
}
