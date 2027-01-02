import { Component, computed, inject, input, signal } from '@angular/core';
import { Browser } from '@capacitor/browser';
import { Share } from '@capacitor/share';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonSpinner, IonToolbar, ModalController,
  NavController, ToastController,
} from '@ionic/angular';
import { environment } from '../../../environments/environment';
import { ApiError, toApiError } from '../../core/api/api-error';
import { PropertyDetail } from '../../core/api/models';
import { AuthService } from '../../core/auth/auth-service';
import { EnquiryStore } from '../../core/enquiry-store';
import { I18n } from '../../core/i18n/i18n';
import { PropertyStore } from '../../core/property-store';
import { SavedStore } from '../../core/saved-store';
import { Photo } from '../../shared/photo';
import { StateMessage } from '../../shared/state-message';
import { EnquirySheet } from './enquiry-sheet';

@Component({
  selector: 'app-property-page',
  imports: [IonBackButton, IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonSpinner, IonToolbar, Photo, StateMessage],
  templateUrl: './property-page.html',
  styleUrl: './property-page.scss',
})
export class PropertyPage {
  protected readonly i18n = inject(I18n);
  private readonly properties = inject(PropertyStore);
  private readonly savedHomes = inject(SavedStore);
  private readonly enquiries = inject(EnquiryStore);
  private readonly auth = inject(AuthService);
  private readonly modals = inject(ModalController);
  private readonly toasts = inject(ToastController);
  private readonly nav = inject(NavController);

  /** From the route. */
  readonly id = input.required<string>();

  protected readonly home = signal<PropertyDetail | null>(null);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly loading = signal(true);
  protected readonly photo = signal(0);

  protected readonly saved = computed(() => this.savedHomes.isSaved(this.id()));
  protected readonly enquired = computed(() => this.enquiries.sentFor(this.id()));
  private readonly category = computed(() => {
    const category = this.home()?.category;
    return category ? this.i18n.t(`category.${category}`) : '';
  });

  protected readonly kind = computed(() => {
    const home = this.home();
    if (!home) return '';
    return [this.i18n.t(home.transactionType === 'RENT' ? 'home.forRent' : 'home.forSale'), this.category()].filter(Boolean).join(' · ');
  });

  ionViewWillEnter(): void {
    void this.load();
    if (!this.enquiries.items()) void this.enquiries.load();
  }

  protected async load(): Promise<void> {
    this.error.set(null);
    this.loading.set(true);
    if (!this.home()) {
      const card = this.properties.preview;
      // What the phone already knows is shown at once, then replaced by the server's answer.
      this.home.set(
        (await this.properties.cached(this.id())) ??
          (card?.id === this.id() ? { ...card, images: card.coverImage ? [card.coverImage] : [], panorama: null } : null),
      );
    }
    try {
      this.home.set(await this.properties.fetch(this.id()));
    } catch (error) {
      const failure = toApiError(error);
      if (failure.kind === 'notFound') this.home.set(null);
      this.error.set(failure);
    } finally {
      this.loading.set(false);
    }
  }

  protected scrolled(event: Event): void {
    const strip = event.target as HTMLElement;
    this.photo.set(Math.round(strip.scrollLeft / strip.clientWidth));
  }

  protected async toggleSaved(home: PropertyDetail): Promise<void> {
    const added = await this.savedHomes.toggle(home);
    await this.toast(this.i18n.t(added ? 'home.saved' : 'home.removed'));
  }

  /** The website has no page per property yet, so the link goes to its front page. */
  protected async share(home: PropertyDetail): Promise<void> {
    const text = this.i18n.t('home.shareText', { title: home.title, locality: home.locality, price: this.i18n.price(home) });
    if ((await Share.canShare()).value) {
      await Share.share({ title: home.title, text, url: environment.websiteUrl }).catch(() => undefined); // Closed without sharing.
      return;
    }
    await navigator.clipboard.writeText(`${text} ${environment.websiteUrl}`);
    await this.toast(this.i18n.t('home.copied'));
  }

  protected openMap(home: PropertyDetail): void {
    const query = encodeURIComponent(`${home.locality}, Tamil Nadu`);
    void Browser.open({ url: `https://www.google.com/maps/search/?api=1&query=${query}` });
  }

  protected openTour(): void {
    void this.nav.navigateForward(['/property', this.id(), 'tour']);
  }

  protected async enquire(home: PropertyDetail): Promise<void> {
    if (!(await this.auth.ensureSignedIn())) return;
    const modal = await this.modals.create({ component: EnquirySheet, componentProps: { home } });
    await modal.present();
  }

  protected back(): void {
    void this.nav.navigateBack('/tabs/explore');
  }

  private async toast(message: string): Promise<void> {
    await (await this.toasts.create({ message, duration: 2000, positionAnchor: 'actions' })).present();
  }
}
