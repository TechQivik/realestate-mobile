import { Component, computed, inject, input, signal } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { I18n } from '../core/i18n/i18n';

/** A listing photo, with a plain "no photo" panel when there is none or it fails to load. */
@Component({
  selector: 'app-photo',
  imports: [IonIcon],
  template: `
    @if (src() && !broken()) {
      <img [src]="src()" [alt]="alt()" loading="lazy" decoding="async" (error)="failed.set(src())" />
    } @else {
      <div><ion-icon name="home-outline" aria-hidden="true" />{{ i18n.t('home.noPhoto') }}</div>
    }
  `,
  styles: `
    :host { display: block; aspect-ratio: 16 / 10; background: var(--app-sky); }
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
    div { display: grid; place-content: center; justify-items: center; gap: 6px; height: 100%; padding: 4px; font-size: .75rem; text-align: center; color: var(--app-muted); }
    ion-icon { font-size: 2rem; }
  `,
})
export class Photo {
  protected readonly i18n = inject(I18n);
  readonly src = input.required<string | null>();
  readonly alt = input('');
  protected readonly failed = signal<string | null>(null);
  protected readonly broken = computed(() => this.failed() === this.src());
}
