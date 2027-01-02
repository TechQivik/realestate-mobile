import { Component, computed, inject, signal } from '@angular/core';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner, IonTitle, IonToolbar, ModalController } from '@ionic/angular';
import { ApiError, toApiError } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth-service';
import { I18n } from '../../core/i18n/i18n';

/** Email and password only. Phone OTP, which the document prefers, needs an SMS provider first. */
@Component({
  selector: 'app-auth-sheet',
  imports: [IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner, IonTitle, IonToolbar],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title />
        <ion-buttons slot="end"><ion-button (click)="close()" [attr.aria-label]="i18n.t('common.close')"><ion-icon slot="icon-only" name="close-outline" /></ion-button></ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <main class="app-page">
        <img class="logo" src="logo-full.webp" alt="TechQIVIK. Powering the Digital Future in Real Estate" width="300" height="79" />
        <h1 class="app-title">{{ i18n.t(mode() === 'login' ? 'auth.welcome' : 'auth.join') }}</h1>
        <p class="app-muted">{{ i18n.t(mode() === 'login' ? 'auth.welcomeText' : 'auth.joinText') }}</p>
        <form novalidate (submit)="submit($event)">
          <ion-input
            type="email" inputmode="email" autocomplete="email" autocapitalize="off" fill="outline" labelPlacement="stacked"
            [label]="i18n.t('auth.email')" [errorText]="i18n.t('auth.emailError')" [class.ion-invalid]="tried() && !emailOk()" [class.ion-touched]="tried()"
            [value]="email()" (ionInput)="email.set($event.detail.value ?? '')" />
          <ion-input
            type="password" [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" fill="outline" labelPlacement="stacked"
            [label]="i18n.t('auth.password')" [helperText]="mode() === 'register' ? i18n.t('auth.passwordHint') : ''" [errorText]="i18n.t('auth.passwordError')"
            [class.ion-invalid]="tried() && !passwordOk()" [class.ion-touched]="tried()" [value]="password()" (ionInput)="password.set($event.detail.value ?? '')">
            <ion-input-password-toggle slot="end" />
          </ion-input>
          @if (error(); as error) { <p class="app-notice" role="alert"><ion-icon name="alert-circle-outline" aria-hidden="true" />{{ i18n.t(error.messageKey) }}</p> }
          <ion-button type="submit" expand="block" [disabled]="busy()">
            @if (busy()) { <ion-spinner [attr.aria-label]="i18n.t('common.loading')" /> } @else { {{ title() }} }
          </ion-button>
        </form>
        <ion-button expand="block" fill="clear" [disabled]="busy()" (click)="swap()">{{ i18n.t(mode() === 'login' ? 'auth.toRegister' : 'auth.toLogin') }}</ion-button>
      </main>
    </ion-content>
  `,
  styles: 'ion-content, ion-toolbar { --background: #fff; } ion-header.header-md { box-shadow: none; } .logo { display: block; margin: 8px auto 28px; } h1, h1 + p { text-align: center; } h1 + p { margin: 6px 0 24px; } form { display: grid; gap: 16px; margin: 16px 0 8px; } .app-notice { margin: 0; }',
})
export class AuthSheet {
  protected readonly i18n = inject(I18n);
  private readonly auth = inject(AuthService);
  private readonly modals = inject(ModalController);

  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly tried = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly title = computed(() => this.i18n.t(this.mode() === 'login' ? 'auth.login' : 'auth.register'));
  protected readonly emailOk = computed(() => /^\S+@\S+\.\S+$/.test(this.email().trim()));
  protected readonly passwordOk = computed(() => this.password().length >= 8);

  protected swap(): void {
    this.mode.update((mode) => (mode === 'login' ? 'register' : 'login'));
    this.error.set(null);
    this.tried.set(false);
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    this.tried.set(true);
    if (this.busy() || !this.emailOk() || !this.passwordOk()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.signIn(this.mode(), this.email(), this.password());
      await this.modals.dismiss();
    } catch (error) {
      this.error.set(toApiError(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected close(): void {
    void this.modals.dismiss();
  }
}
