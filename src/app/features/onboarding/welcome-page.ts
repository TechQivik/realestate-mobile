import { Component, inject } from '@angular/core';
import { IonButton, IonContent, NavController } from '@ionic/angular';
import { I18n, Language } from '../../core/i18n/i18n';

@Component({
  selector: 'app-welcome-page',
  imports: [IonButton, IonContent],
  template: `
    <ion-content>
      <main>
        <img class="logo" src="logo-full.webp" alt="TechQIVIK. Powering the Digital Future in Real Estate" width="300" height="79" />
        <img class="house" src="villa.webp" alt="" />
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
    ion-content { --background: linear-gradient(#fff 55%, #dbe9ff); }
    main { display: flex; flex-direction: column; justify-content: center; min-height: 100%; max-width: 480px; margin: 0 auto; padding: calc(24px + var(--ion-safe-area-top)) 24px calc(24px + var(--ion-safe-area-bottom)); text-align: center; }
    .logo { align-self: center; }
    .house { width: 100%; margin: 24px 0; aspect-ratio: 3 / 2; object-fit: cover; object-position: 60% 50%; border-radius: 24px; }
    h1 { margin: 0 0 8px; font-size: 1.75rem; font-weight: 800; line-height: 1.25; letter-spacing: -.02em; }
    p { margin: 0 0 24px; color: var(--app-muted); line-height: 1.55; }
    h2 { margin: 0 0 10px; font-size: .9375rem; font-weight: 600; }
    .languages { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .languages button { min-height: 52px; border: 1px solid #b7c8e4; border-radius: 12px; background: #fff; color: var(--app-navy); font: 600 1rem var(--ion-font-family); }
    .languages button[aria-pressed='true'] { border: 2px solid var(--ion-color-primary); background: var(--app-sky); color: var(--ion-color-primary); }
    small { margin-top: 12px; color: var(--app-muted); font-size: .8125rem; line-height: 1.5; }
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
    await this.nav.navigateRoot('/tabs/home');
  }
}
