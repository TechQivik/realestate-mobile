import { Component, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, IonRefresher, IonRefresherContent, IonToolbar, NavController, RefresherCustomEvent } from '@ionic/angular';
import { BuyerApi } from '../../core/api/buyer-api';
import { AuthService } from '../../core/auth/auth-service';
import { SessionStore } from '../../core/auth/session-store';
import { I18n } from '../../core/i18n/i18n';
import { SavedStore } from '../../core/saved-store';
import { HomeCard } from '../../shared/home-card';
import { StateMessage } from '../../shared/state-message';

@Component({
  selector: 'app-saved-page',
  imports: [HomeCard, IonButton, IonContent, IonHeader, IonRefresher, IonRefresherContent, IonToolbar, StateMessage],
  template: `
    <ion-header><ion-toolbar><div class="app-page"><h1 class="app-title">{{ i18n.t('tab.saved') }}</h1></div></ion-toolbar></ion-header>
    <ion-content>
      @if (api.storesSavedHomes) { <ion-refresher slot="fixed" (ionRefresh)="refresh($event)"><ion-refresher-content /></ion-refresher> }
      <main class="app-page">
        @if (saved.homes().length) {
          @if (!api.storesSavedHomes) {
            <p class="app-muted">{{ i18n.t('saved.onPhone') }}</p>
          } @else if (!session.signedIn()) {
            <p class="app-muted">{{ i18n.t('saved.signIn') }}</p>
            <ion-button fill="outline" (click)="auth.ensureSignedIn()">{{ i18n.t('auth.login') }}</ion-button>
          }
          @for (home of saved.homes(); track home.id) { <app-home-card [home]="home" /> }
        } @else {
          <app-state-message icon="heart-outline" [heading]="i18n.t('saved.empty')" [text]="i18n.t('saved.emptyText')" [action]="i18n.t('saved.find')" (act)="find()" />
        }
      </main>
    </ion-content>
  `,
  styles: 'ion-header .app-page { padding: 16px 16px 8px; } p { margin: 0 0 16px; } ion-button { margin: 0 0 16px; }',
})
export class SavedPage {
  protected readonly i18n = inject(I18n);
  protected readonly api = inject(BuyerApi);
  protected readonly saved = inject(SavedStore);
  protected readonly session = inject(SessionStore);
  protected readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);

  ionViewWillEnter(): void {
    void this.saved.sync();
  }
  protected async refresh(event: Event): Promise<void> {
    await this.saved.sync();
    await (event as RefresherCustomEvent).target.complete();
  }
  protected find(): void {
    void this.nav.navigateRoot('/tabs/explore');
  }
}
