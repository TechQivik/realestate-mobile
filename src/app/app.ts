import { Component, inject, viewChild } from '@angular/core';
import { App as NativeApp } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { IonApp, IonRouterOutlet, Platform } from '@ionic/angular';
import { SavedStore } from './core/saved-store';

@Component({
  selector: 'app-root',
  imports: [IonApp, IonRouterOutlet],
  template: '<ion-app><ion-router-outlet /></ion-app>',
})
export class App {
  private readonly outlet = viewChild.required(IonRouterOutlet);

  constructor() {
    const saved = inject(SavedStore);
    void saved.sync();
    // Send waiting changes as soon as the phone is online or the app is opened again.
    void Network.addListener('networkStatusChange', ({ connected }) => { if (connected) void saved.sync(); });
    void NativeApp.addListener('resume', () => void saved.sync());
    // Android's back button closes the app when there is no page or sheet left to close.
    inject(Platform).backButton.subscribeWithPriority(-1, () => {
      if (!this.outlet().canGoBack()) void NativeApp.exitApp();
    });
  }
}
