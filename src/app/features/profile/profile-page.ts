import { Component, inject } from '@angular/core';
import { Browser } from '@capacitor/browser';
import { IonButton, IonContent, IonHeader, IonIcon, IonToolbar } from '@ionic/angular';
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
        <h2 id="language">{{ i18n.t('profile.language') }}</h2>
        <div class="chips" role="group" aria-labelledby="language">
          <button type="button" class="chip" lang="en" [attr.aria-pressed]="i18n.language() === 'en'" (click)="i18n.choose('en')">English</button>
          <button type="button" class="chip" lang="ta" [attr.aria-pressed]="i18n.language() === 'ta'" (click)="i18n.choose('ta')">தமிழ்</button>
        </div>
        <div class="links">
          <ion-button expand="block" fill="outline" (click)="openWebsite()"><ion-icon slot="start" name="open-outline" aria-hidden="true" />{{ i18n.t('profile.website') }}</ion-button>
          @if (session.signedIn()) {
            <ion-button expand="block" fill="clear" color="danger" (click)="auth.signOut()"><ion-icon slot="start" name="log-out-outline" aria-hidden="true" />{{ i18n.t('profile.logout') }}</ion-button>
          }
        </div>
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
    .links { margin-top: 32px; }
    .version { margin-top: 32px; text-align: center; font-size: .875rem; }
  `,
})
export class ProfilePage {
  protected readonly i18n = inject(I18n);
  protected readonly session = inject(SessionStore);
  protected readonly auth = inject(AuthService);
  protected readonly version = packageInfo.version;

  protected openWebsite(): void {
    void Browser.open({ url: environment.websiteUrl });
  }
}
