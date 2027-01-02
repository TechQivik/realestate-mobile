import { Component, inject } from '@angular/core';
import { IonContent, IonHeader, IonRefresher, IonRefresherContent, IonSpinner, IonToolbar, NavController, RefresherCustomEvent } from '@ionic/angular';
import { AuthService } from '../../core/auth/auth-service';
import { SessionStore } from '../../core/auth/session-store';
import { EnquiryStore } from '../../core/enquiry-store';
import { I18n } from '../../core/i18n/i18n';
import { StateMessage } from '../../shared/state-message';

@Component({
  selector: 'app-enquiries-page',
  imports: [IonContent, IonHeader, IonRefresher, IonRefresherContent, IonSpinner, IonToolbar, StateMessage],
  template: `
    <ion-header><ion-toolbar><div class="app-page"><h1 class="app-title">{{ i18n.t('tab.enquiries') }}</h1></div></ion-toolbar></ion-header>
    <ion-content>
      @if (session.signedIn()) { <ion-refresher slot="fixed" (ionRefresh)="refresh($event)"><ion-refresher-content /></ion-refresher> }
      <main class="app-page">
        @if (!session.signedIn()) {
          <app-state-message icon="chatbubble-ellipses-outline" [heading]="i18n.t('enquiries.signIn')" [text]="i18n.t('enquiries.signInText')" [action]="i18n.t('auth.login')" (act)="signIn()" />
        } @else {
          @if (enquiries.error(); as error) {
            <app-state-message icon="cloud-offline-outline" [heading]="i18n.t(error.messageKey)" [action]="i18n.t('common.retry')" (act)="enquiries.load()" />
          }
          @if (enquiries.items(); as items) {
            @for (item of items; track item.id) {
              <button type="button" [disabled]="!item.propertyId" (click)="open(item.propertyId)">
                <strong>{{ item.propertyTitle ?? i18n.t('enquiries.removedHome') }}</strong>
                <span>{{ i18n.t('enquiries.sentOn', { date: i18n.date(item.createdAt) }) }}</span>
                <span>{{ i18n.t('enquiries.contact', { phone: item.phone }) }}</span>
              </button>
            } @empty {
              <app-state-message icon="chatbubble-ellipses-outline" [heading]="i18n.t('enquiries.empty')" [text]="i18n.t('enquiries.emptyText')" />
            }
          } @else if (!enquiries.error()) {
            <p class="wait"><ion-spinner [attr.aria-label]="i18n.t('common.loading')" /></p>
          }
        }
      </main>
    </ion-content>
  `,
  styles: `
    ion-header .app-page { padding: 16px 16px 8px; }
    button { display: grid; gap: 4px; width: 100%; padding: 16px 0; border-bottom: 1px solid var(--app-line); background: none; color: inherit; font: inherit; text-align: start; line-height: 1.45; }
    strong { font-size: 1.0625rem; }
    span { color: var(--app-muted); }
    .wait { padding-top: 64px; text-align: center; }
  `,
})
export class EnquiriesPage {
  protected readonly i18n = inject(I18n);
  protected readonly session = inject(SessionStore);
  protected readonly enquiries = inject(EnquiryStore);
  private readonly auth = inject(AuthService);
  private readonly nav = inject(NavController);

  ionViewWillEnter(): void {
    void this.enquiries.load();
  }
  protected async signIn(): Promise<void> {
    if (await this.auth.ensureSignedIn()) await this.enquiries.load();
  }
  protected async refresh(event: Event): Promise<void> {
    await this.enquiries.load();
    await (event as RefresherCustomEvent).target.complete();
  }
  protected open(id: string | null): void {
    if (id) void this.nav.navigateForward(['/property', id]);
  }
}
