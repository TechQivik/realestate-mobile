import { CUSTOM_ELEMENTS_SCHEMA, Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar, ToastController } from '@ionic/angular';
import type { ModelViewerElement } from '@google/model-viewer';
import { environment } from '../../../environments/environment';
import { MessageKey } from '../../core/i18n/en';
import { I18n } from '../../core/i18n/i18n';
import { Immersive } from '../../core/native/immersive';

/** Sizes in metres, as made by dev/sample-home/build.py. The icons are our own, because ionicons has no furniture. */
const ITEMS = [
  { id: 'sofa', size: [2.12, 0.92, 0.86], icon: 'M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM5 18v2M19 18v2' },
  { id: 'table', size: [1.5, 1.64, 0.91], icon: 'M3 8h18M5 8v11M19 8v11M5 12h14' },
  { id: 'bed', size: [1.78, 2.13, 1.1], icon: 'M3 19v-6h18v6M3 17h18M5 13V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6M8 13v-3h8v3' },
  { id: 'wardrobe', size: [1.5, 0.64, 2.3], icon: 'M5 3h14v16H5zM12 3v16M10 10v3M14 10v3M7 19v2M17 19v2' },
] as const;

/** Furniture in real size, in 3D on the screen and in the buyer's own room through the phone's AR viewer. */
@Component({
  selector: 'app-ar-page',
  imports: [IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start"><ion-back-button defaultHref="/sample" text="" [attr.aria-label]="i18n.t('common.back')" /></ion-buttons>
        <ion-title>{{ i18n.t('ar.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content [scrollY]="false">
      <div class="page">
        <div class="view">
          @if (ready()) {
            <model-viewer #model [attr.src]="'sample/' + chosen().id + '.glb'" [attr.ios-src]="'sample/' + chosen().id + '.usdz'" [attr.alt]="name()"
              [attr.ar]="native ? null : ''" ar-modes="webxr scene-viewer quick-look" ar-scale="fixed" camera-controls touch-action="none" camera-orbit="-28deg 72deg 130%"
              shadow-intensity="1" shadow-softness="0.8" exposure="1.1" interaction-prompt="none" (error)="modelFailed()" (ar-status)="arStatus($event)">
              <!-- Our own button below starts AR. -->
              <span slot="ar-button"></span>
            </model-viewer>
          }
          <p class="note">{{ i18n.t('ar.note') }}</p>
        </div>
        <footer>
          <div><h2>{{ name() }}</h2><p class="app-muted">{{ size() }}</p></div>
          <ion-button expand="block" [disabled]="!ready() || opening()" (click)="place()"><ion-icon slot="start" name="cube-outline" aria-hidden="true" />{{ i18n.t('ar.place') }}</ion-button>
          <p class="app-muted">{{ i18n.t('ar.camera') }}</p>
          <div class="items" role="group" [attr.aria-label]="i18n.t('ar.items')">
            @for (entry of items; track entry.id) {
              <button type="button" [attr.aria-pressed]="entry.id === chosen().id" (click)="picked.set(entry.id)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="entry.icon" /></svg>{{ label(entry.id) }}
              </button>
            }
          </div>
        </footer>
      </div>
    </ion-content>
  `,
  styles: `
    .page { display: flex; flex-direction: column; height: 100%; }
    .view { position: relative; flex: 1; min-height: 0; background: linear-gradient(#fff, var(--app-sky, #eaf2ff)); }
    model-viewer { width: 100%; height: 100%; --progress-bar-color: var(--ion-color-primary); }
    .note { position: absolute; top: 12px; left: 16px; right: 16px; width: fit-content; margin: 0 auto; padding: 6px 12px; border-radius: 12px; background: #0b1f4bd9; color: #fff; font-size: .875rem; line-height: 1.4; text-align: center; pointer-events: none; }
    footer { display: grid; gap: 12px; padding: 16px 16px calc(12px + var(--ion-safe-area-bottom)); background: #fff; }
    h2 { margin: 0 0 2px; font-size: 1.125rem; font-weight: 700; }
    footer p { margin: 0; font-size: .875rem; line-height: 1.45; }
    ion-button { margin: 0; }
    .items { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
    .items button { display: grid; justify-items: center; align-content: center; gap: 4px; min-height: 60px; padding: 4px; border-radius: 14px; background: none; color: var(--app-navy, #0b1f4b); font: inherit; font-size: .8125rem; font-weight: 600; }
    .items [aria-pressed='true'] { background: var(--ion-color-primary); color: #fff; }
    svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  `,
})
export class ArPage {
  protected readonly i18n = inject(I18n);
  private readonly toasts = inject(ToastController);
  private readonly model = viewChild<ElementRef<ModelViewerElement>>('model');

  /** From the route. */
  readonly item = input<string>();

  protected readonly native = Capacitor.isNativePlatform();
  protected readonly items = ITEMS;
  protected readonly picked = signal<string | null>(null);
  protected readonly chosen = computed(() => ITEMS.find((i) => i.id === (this.picked() ?? this.item())) ?? ITEMS[0]);
  protected readonly name = computed(() => this.label(this.chosen().id));
  protected readonly size = computed(() => {
    const [width, depth, height] = this.chosen().size.map((n) => n.toFixed(1));
    return this.i18n.t('ar.size', { width, depth, height });
  });
  protected readonly ready = signal(false);
  protected readonly opening = signal(false);

  constructor() {
    import('@google/model-viewer').then(() => this.ready.set(true), () => this.modelFailed());
  }

  protected label(id: string): string {
    return this.i18n.t(`ar.${id}` as MessageKey);
  }

  /** The camera starts only after this tap, in the phone's own AR viewer. */
  protected async place(): Promise<void> {
    if (!this.native) {
      const model = this.model()?.nativeElement;
      if (model?.canActivateAR) await model.activateAR();
      else await this.toast('ar.unsupported');
      return;
    }
    this.opening.set(true);
    try {
      const url = new URL(`sample/${this.chosen().id}.glb`, environment.publicUrl).href;
      if (Capacitor.getPlatform() === 'android' && !(await isOnline(url))) return await this.toast('ar.notOnline');
      const { opened } = await Immersive.openModel({ url, file: `sample/${this.chosen().id}.usdz`, title: this.name() });
      if (!opened) await this.toast('ar.unsupported');
    } catch {
      await this.toast('ar.unsupported');
    } finally {
      this.opening.set(false);
    }
  }

  protected arStatus(event: Event): void {
    if ((event as CustomEvent<{ status: string }>).detail.status === 'failed') void this.toast('ar.unsupported');
  }

  protected modelFailed(): void {
    void this.toast('ar.failed');
  }

  private async toast(key: MessageKey): Promise<void> {
    await (await this.toasts.create({ message: this.i18n.t(key), duration: 4000, position: 'top' })).present();
  }
}

/** Android's viewer shows only a blank error for a missing model. The published site answers unknown addresses with its start page. */
async function isOnline(url: string): Promise<boolean> {
  try {
    // The phone's own network code, because the web view refuses replies from other addresses.
    const reply = await CapacitorHttp.request({ url, method: 'HEAD', connectTimeout: 15_000, readTimeout: 15_000 });
    const type = Object.entries(reply.headers).find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? '';
    return reply.status === 200 && !type.includes('text/html');
  } catch {
    return false;
  }
}
