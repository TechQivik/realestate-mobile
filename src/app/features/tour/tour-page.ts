import { Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonSpinner, IonTitle, IonToolbar, NavController } from '@ionic/angular';
import type { Viewer } from '@photo-sphere-viewer/core';
import type { GyroscopePlugin as Gyroscope } from '@photo-sphere-viewer/gyroscope-plugin';
import { I18n } from '../../core/i18n/i18n';
import { PropertyStore } from '../../core/property-store';
import { StateMessage } from '../../shared/state-message';

/** One 360 degree picture per home. Linked rooms need the tour endpoints of a later phase. */
@Component({
  selector: 'app-tour-page',
  imports: [IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonSpinner, IonTitle, IonToolbar, StateMessage],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start"><ion-back-button [defaultHref]="'/property/' + id()" text="" [attr.aria-label]="i18n.t('common.back')" /></ion-buttons>
        <ion-title>{{ title() || i18n.t('tour.title') }}</ion-title>
        @if (motion()) {
          <ion-buttons slot="end">
            <ion-button (click)="toggleMotion()" [attr.aria-pressed]="moving()" [attr.aria-label]="i18n.t('tour.motion')" [class.on]="moving()"><ion-icon slot="icon-only" name="phone-portrait-outline" /></ion-button>
          </ion-buttons>
        }
      </ion-toolbar>
    </ion-header>
    <ion-content [scrollY]="false">
      @if (failed()) {
        <app-state-message icon="alert-circle-outline" [heading]="i18n.t('tour.failed')" [action]="i18n.t('tour.photos')" (act)="back()" />
      } @else {
        <div #stage class="stage"></div>
        @if (ready()) { <p class="hint">{{ i18n.t('tour.hint') }}</p> }
        @else { <div class="wait"><ion-spinner color="light" [attr.aria-label]="i18n.t('common.loading')" /></div> }
      }
    </ion-content>
  `,
  styles: `
    ion-content { --background: #10392e; }
    .stage { position: absolute; inset: 0; }
    .wait { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
    .hint { position: absolute; right: 16px; bottom: calc(24px + var(--ion-safe-area-bottom)); left: 16px; margin: 0 auto; width: fit-content; padding: 8px 14px; border-radius: 8px; background: #10392ee0; color: #fff; text-align: center; pointer-events: none; }
    .on { --background: var(--app-accent); --color: #241b16; }
    app-state-message { color: #fff; --app-muted: #d5e5dd; --ion-color-primary: var(--app-accent); }
  `,
})
export class TourPage {
  protected readonly i18n = inject(I18n);
  private readonly properties = inject(PropertyStore);
  private readonly nav = inject(NavController);
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');

  readonly id = input.required<string>();
  protected readonly title = signal('');
  protected readonly ready = signal(false);
  protected readonly failed = signal(false);
  /** The phone has motion sensors. */
  protected readonly motion = signal(false);
  protected readonly moving = signal(false);

  private viewer: Viewer | null = null;
  private gyroscope: Gyroscope | null = null;
  private open = false;

  async ionViewDidEnter(): Promise<void> {
    this.open = true;
    try {
      const home = (await this.properties.cached(this.id())) ?? (await this.properties.fetch(this.id()));
      this.title.set(home.title);
      if (!home.panorama) throw new Error('No panorama');
      // The 3D code is large, so it loads only here.
      const [{ Viewer }, { GyroscopePlugin }] = await Promise.all([
        import('@photo-sphere-viewer/core'),
        import('@photo-sphere-viewer/gyroscope-plugin'),
      ]);
      const container = this.stage()?.nativeElement;
      if (!this.open || !container) return;
      const viewer = new Viewer({ container, panorama: home.panorama, navbar: false, defaultZoomLvl: 10, loadingTxt: '', plugins: [GyroscopePlugin] });
      this.viewer = viewer;
      viewer.addEventListener('ready', () => this.ready.set(true), { once: true });
      viewer.addEventListener('panorama-error', () => this.fail());
      const gyroscope = viewer.getPlugin<Gyroscope>(GyroscopePlugin);
      this.gyroscope = gyroscope;
      gyroscope.addEventListener('gyroscope-updated', ({ gyroscopeEnabled }) => this.moving.set(gyroscopeEnabled));
      this.motion.set(await gyroscope.isSupported());
    } catch {
      this.fail();
    }
  }

  ionViewWillLeave(): void {
    this.open = false;
    this.viewer?.destroy();
    this.viewer = null;
  }

  /** Only on a tap: iOS asks for permission here. Dragging keeps working when it is refused. */
  protected toggleMotion(): void {
    void this.gyroscope?.toggle();
  }

  protected back(): void {
    void this.nav.navigateBack(['/property', this.id()]);
  }

  private fail(): void {
    this.viewer?.destroy();
    this.viewer = null;
    this.motion.set(false);
    this.failed.set(true);
  }
}
