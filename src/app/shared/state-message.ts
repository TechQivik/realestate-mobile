import { Component, input, output } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';

/** Empty, error and sign-in states of a page. */
@Component({
  selector: 'app-state-message',
  imports: [IonButton, IonIcon],
  template: `
    <ion-icon [name]="icon()" aria-hidden="true" />
    <h2>{{ heading() }}</h2>
    @if (text()) { <p>{{ text() }}</p> }
    @if (action()) { <ion-button (click)="act.emit()">{{ action() }}</ion-button> }
  `,
  styles: `
    :host { display: block; padding: 48px 16px; text-align: center; }
    ion-icon { font-size: 2.5rem; color: var(--ion-color-primary); }
    h2 { margin: 12px 0 4px; font: 500 1.25rem/1.35 var(--app-serif); }
    p { margin: 0 auto 16px; max-width: 34ch; color: var(--app-muted); line-height: 1.5; }
  `,
})
export class StateMessage {
  readonly icon = input.required<string>();
  readonly heading = input.required<string>();
  readonly text = input('');
  readonly action = input('');
  readonly act = output();
}
