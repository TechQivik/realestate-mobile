import { CUSTOM_ELEMENTS_SCHEMA, Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonSpinner, IonTitle, IonToolbar, NavController, ToastController } from '@ionic/angular';
import { I18n } from '../../core/i18n/i18n';
import { Immersive } from '../../core/native/immersive';
import { PropertyStore } from '../../core/property-store';
import { StateMessage } from '../../shared/state-message';
import { SAMPLE_TOUR, Scene, Tour, tourOf } from './tour';
import { TourStage } from './tour-stage';

type Mode = '360' | 'vr' | 'plan';

/** One home in 360 degrees, in VR and as a floor plan. Without an id it shows the sample flat. */
@Component({
  selector: 'app-tour-page',
  imports: [IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonSpinner, IonTitle, IonToolbar, StateMessage],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './tour-page.html',
  styleUrl: './tour-page.scss',
})
export class TourPage {
  protected readonly i18n = inject(I18n);
  private readonly properties = inject(PropertyStore);
  private readonly nav = inject(NavController);
  private readonly toasts = inject(ToastController);
  private readonly container = viewChild<ElementRef<HTMLElement>>('stage');

  /** From the route. */
  readonly id = input<string>();
  readonly mode = input<string>();

  protected readonly title = signal('');
  protected readonly tour = signal<Tour | null>(null);
  protected readonly scene = signal<Scene | null>(null);
  protected readonly tab = signal<Mode>('360');
  protected readonly loading = signal(true);
  protected readonly progress = signal(0);
  protected readonly failed = signal(false);
  protected readonly partial = signal(false);
  protected readonly motion = signal(false);
  protected readonly moving = signal(false);
  protected readonly inVr = signal(false);
  /** Until the first touch, the 360 sign and the hint cover part of the picture. */
  protected readonly touched = signal(false);
  protected readonly full = signal(false);
  protected readonly backTo = computed(() => (this.id() ? `/property/${this.id()}` : '/tabs/home'));
  protected readonly heading = computed(() =>
    this.i18n.t(this.tab() === 'vr' ? 'vr.title' : this.tab() === 'plan' ? 'tour.tabPlan' : 'tour.title'));

  private stage: TourStage | null = null;
  private open = false;

  constructor() {
    effect(() => {
      this.i18n.language();
      if (!this.loading()) this.stage?.drawSigns();
    });
  }

  async ionViewDidEnter(): Promise<void> {
    this.open = true;
    if (this.mode() === 'vr') this.tab.set('vr');
    try {
      const tour = await this.findTour();
      const container = this.container()?.nativeElement;
      if (!tour || !container) throw new Error('No 360 picture');
      if (!this.open) return;
      const scene = this.scene() ?? tour.scenes[0];
      this.tour.set(tour);
      this.scene.set(scene);
      const stage = await TourStage.open(container, scene, {
        texts: { leave: this.i18n.t('vr.leave'), rotate: this.i18n.t('vr.rotate'), rotateHint: this.i18n.t('vr.rotateHint') },
        label: (link) => this.label(link.to),
        walk: (link) => void this.go(link.to, true),
        progress: (percent) => this.progress.set(percent),
        motion: (on) => this.moving.set(on),
        vr: (on) => this.vrChanged(on),
        partial: () => this.partial.set(true),
      });
      if (!this.open) return stage.close();
      this.stage = stage;
      this.loading.set(false);
      if (this.tab() === '360' && !this.touched()) stage.turnSlowly();
      this.motion.set(await stage.hasMotion());
    } catch {
      this.fail();
    }
  }

  ionViewWillLeave(): void {
    this.open = false;
    if (this.inVr()) this.vrChanged(false);
    this.stage?.close();
    this.stage = null;
    this.loading.set(true);
  }

  protected label(sceneId: string): string {
    const scene = this.tour()?.scenes.find((s) => s.id === sceneId);
    return scene ? this.i18n.t(scene.label) : '';
  }

  protected async go(sceneId: string, keepView = false): Promise<void> {
    const scene = this.tour()?.scenes.find((s) => s.id === sceneId);
    this.touched.set(true);
    this.tab.update((tab) => (tab === 'plan' ? '360' : tab));
    if (!scene || !this.stage || this.loading() || scene === this.scene()) return;
    this.loading.set(true);
    this.progress.set(0);
    try {
      await this.stage.show(scene, keepView);
      this.scene.set(scene);
      this.loading.set(false);
    } catch {
      if (this.open) this.fail();
    }
  }

  protected async choose(tab: Mode): Promise<void> {
    if (tab === 'plan' && this.tour()?.plan) await import('@google/model-viewer');
    this.full.set(false);
    this.tab.set(tab);
  }

  protected openAr(): void {
    void this.nav.navigateForward('/ar/sofa');
  }

  protected openSample(): void {
    void this.nav.navigateForward('/sample');
  }

  protected toggleMotion(): void {
    if (this.motion()) this.stage?.toggleMotion();
    else void this.toast(this.i18n.t('tour.noMotion'));
  }

  protected zoom(step: number): void {
    this.stage?.zoom(step);
  }

  protected async startVr(): Promise<void> {
    if (!this.stage || !this.motion()) return this.toast(this.i18n.t('vr.needsPhone'));
    try {
      await this.stage.startVr();
    } catch {
      await this.toast(this.i18n.t('vr.needsPhone'));
    }
  }

  protected back(): void {
    void this.nav.navigateBack(this.backTo());
  }

  private async findTour(): Promise<Tour | null> {
    const id = this.id();
    if (!id) return SAMPLE_TOUR;
    const home = (await this.properties.cached(id)) ?? (await this.properties.fetch(id));
    this.title.set(home.title);
    return tourOf(home);
  }

  private vrChanged(on: boolean): void {
    this.inVr.set(on);
    if (Capacitor.isNativePlatform()) void Immersive.setVrMode({ on }).catch(() => undefined);
  }

  private fail(): void {
    this.stage?.close();
    this.stage = null;
    this.loading.set(false);
    this.motion.set(false);
    this.failed.set(true);
  }

  private async toast(message: string): Promise<void> {
    await (await this.toasts.create({ message, duration: 4000, position: 'top' })).present();
  }
}
