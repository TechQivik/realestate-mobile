import { Component, inject } from '@angular/core';
import { Browser } from '@capacitor/browser';
import { IonButton, IonContent, IonHeader, IonIcon, IonToolbar, NavController } from '@ionic/angular';
import packageInfo from '../../../../package.json';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth-service';
import { SessionStore } from '../../core/auth/session-store';
import { I18n } from '../../core/i18n/i18n';

@Component({
  selector: 'app-profile-page',
  imports: [IonButton, IonContent, IonHeader, IonIcon, IonToolbar],
  template: `
    <ion-header><ion-toolbar><div class="app-page"><h1 class="app-title">{{ i18n.t('tab.profile') }}</h1></div></ion-toolbar></ion-header>
    <ion-content>
      <main class="app-page">
        @if (session.email(); as email) {
          <p class="email app-card"><ion-icon name="person-outline" aria-hidden="true" />{{ email }}</p>
        } @else {
          <div class="guest app-card">
          <h2>{{ i18n.t('profile.guest') }}</h2>
          <p class="app-muted">{{ i18n.t('profile.guestText') }}</p>
          <ion-button expand="block" (click)="auth.ensureSignedIn()">{{ i18n.t('auth.login') }}</ion-button>
          </div>
        }
        <div class="menu app-card">
          <button type="button" (click)="go('saved')"><ion-icon name="heart-outline" aria-hidden="true" />{{ i18n.t('tab.saved') }}<ion-icon name="chevron-forward" aria-hidden="true" /></button>
          <button type="button" (click)="go('enquiries')"><ion-icon name="chatbubble-ellipses-outline" aria-hidden="true" />{{ i18n.t('tab.enquiries') }}<ion-icon name="chevron-forward" aria-hidden="true" /></button>
          <button type="button" (click)="openWebsite()"><ion-icon name="open-outline" aria-hidden="true" />{{ i18n.t('profile.website') }}<ion-icon name="chevron-forward" aria-hidden="true" /></button>
        </div>
        <div class="language app-card">
          <h2 id="language">{{ i18n.t('profile.language') }}</h2>
          <div class="chips" role="group" aria-labelledby="language">
            <button type="button" class="chip" lang="en" [attr.aria-pressed]="i18n.language() === 'en'" (click)="i18n.choose('en')">English</button>
            <button type="button" class="chip" lang="ta" [attr.aria-pressed]="i18n.language() === 'ta'" (click)="i18n.choose('ta')">தமிழ்</button>
          </div>
        </div>
        @if (session.signedIn()) {
          <ion-button expand="block" fill="clear" color="danger" (click)="auth.signOut()"><ion-icon slot="start" name="log-out-outline" aria-hidden="true" />{{ i18n.t('profile.logout') }}</ion-button>
        }
        <p class="version app-muted">{{ i18n.t('profile.version', { version }) }}</p>
      </main>
    </ion-content>
  `,
  styles: `
    ion-header .app-page { padding: 16px; }
    h2 { margin: 24px 0 8px; font-size: 1.0625rem; font-weight: 600; }
    h2 + p { margin: 0 0 16px; }
    .guest { margin-top: 8px; padding: 16px; } .guest h2 { margin-top: 0; }
    .email { display: flex; align-items: center; gap: 12px; margin: 8px 0 0; padding: 16px; font-weight: 600; overflow-wrap: anywhere; }
    .email ion-icon { flex: none; padding: 10px; border-radius: 50%; background: var(--app-sky); color: var(--ion-color-primary); font-size: 1.375rem; }
    .menu { margin: 16px 0; overflow: hidden; }
    .menu button { display: flex; gap: 14px; align-items: center; width: 100%; min-height: 56px; padding: 0 16px; background: none; color: inherit; font: 600 .9375rem var(--ion-font-family); text-align: start; }
    .menu button + button { border-top: 1px solid var(--app-line); }
    .menu ion-icon { color: var(--ion-color-primary); font-size: 1.375rem; }
    .menu ion-icon:last-child { margin-left: auto; color: var(--app-muted); font-size: 1rem; }
    .language { margin-bottom: 16px; padding: 16px; } .language h2 { margin-top: 0; }
    .version { margin-top: 24px; text-align: center; font-size: .875rem; }
  `,
})
export class ProfilePage {
  protected readonly i18n = inject(I18n);
  protected readonly session = inject(SessionStore);
  protected readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);
  protected readonly version = packageInfo.version;

  protected go(tab: 'saved' | 'enquiries'): void {
    void this.nav.navigateRoot(`/tabs/${tab}`);
  }
  protected openWebsite(): void {
    void Browser.open({ url: environment.websiteUrl });
  }
}
