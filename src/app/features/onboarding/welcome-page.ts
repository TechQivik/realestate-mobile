import { Component, inject } from '@angular/core';
import { IonButton, IonContent, NavController } from '@ionic/angular';
import { I18n, Language } from '../../core/i18n/i18n';

@Component({
  selector: 'app-welcome-page',
  imports: [IonButton, IonContent],
  template: `
    <ion-content>
      <main>
        <img src="favicon.svg" alt="" width="56" height="56" />
        <h1>{{ i18n.t('onboarding.title') }}</h1>
        <p>{{ i18n.t('onboarding.text') }}</p>
        <h2 id="language">{{ i18n.t('onboarding.language') }}</h2>
        <div class="languages" role="group" aria-labelledby="language">
          <button type="button" lang="en" [attr.aria-pressed]="i18n.language() === 'en'" (click)="choose('en')">English</button>
          <button type="button" lang="ta" [attr.aria-pressed]="i18n.language() === 'ta'" (click)="choose('ta')">தமிழ்</button>
        </div>
        <ion-button expand="block" (click)="start()">{{ i18n.t('onboarding.start') }}</ion-button>
        <small>{{ i18n.t('onboarding.privacy') }}</small>
      </main>
    </ion-content>
  `,
  styles: `
    ion-content { --background: var(--ion-color-primary); --color: #fff; }
    main { display: flex; flex-direction: column; justify-content: center; min-height: 100%; max-width: 480px; margin: 0 auto; padding: 32px 24px calc(32px + var(--ion-safe-area-bottom)); }
    h1 { margin: 24px 0 12px; font: 500 2rem/1.25 var(--app-serif); }
    p { margin: 0 0 32px; color: #d5e5dd; line-height: 1.55; }
    h2 { margin: 0 0 12px; font-size: 1rem; }
    .languages { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; }
    .languages button { min-height: 64px; border: 1px solid #8fb0a3; border-radius: 12px; background: transparent; color: #fff; font: 600 1.125rem var(--ion-font-family); }
    .languages button[aria-pressed='true'] { background: #f4f3ed; border-color: #f4f3ed; color: var(--ion-color-primary); }
    ion-button { --background: var(--app-accent); --color: #241b16; }
    small { margin-top: 16px; color: #d5e5dd; font-size: .875rem; line-height: 1.5; text-align: center; }
  `,
})
export class WelcomePage {
  protected readonly i18n = inject(I18n);
  private readonly nav = inject(NavController);

  protected choose(language: Language): void {
    void this.i18n.choose(language);
  }
  protected async start(): Promise<void> {
    await this.i18n.choose(this.i18n.language());
    await this.nav.navigateRoot('/tabs/explore');
  }
}
