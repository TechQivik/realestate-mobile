import { Component, inject } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { I18n } from '../../core/i18n/i18n';

/** The document also lists a Visits tab. It joins here once visit booking exists on the server. */
@Component({
  selector: 'app-tabs-page',
  imports: [IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="home"><ion-icon name="home-outline" aria-hidden="true" /><ion-label>{{ i18n.t('tab.home') }}</ion-label></ion-tab-button>
        <ion-tab-button tab="explore"><ion-icon name="search-outline" aria-hidden="true" /><ion-label>{{ i18n.t('tab.explore') }}</ion-label></ion-tab-button>
        <ion-tab-button tab="saved"><ion-icon name="heart-outline" aria-hidden="true" /><ion-label>{{ i18n.t('tab.saved') }}</ion-label></ion-tab-button>
        <ion-tab-button tab="enquiries"><ion-icon name="chatbubble-ellipses-outline" aria-hidden="true" /><ion-label>{{ i18n.t('tab.enquiries') }}</ion-label></ion-tab-button>
        <ion-tab-button tab="profile"><ion-icon name="person-outline" aria-hidden="true" /><ion-label>{{ i18n.t('tab.profile') }}</ion-label></ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
  styles: `
    ion-tab-bar { --background: #fff; --border: 1px solid var(--app-line); height: calc(64px + var(--ion-safe-area-bottom)); }
    ion-tab-button { --color: var(--app-muted); --color-selected: var(--ion-color-primary); --padding-start: 4px; --padding-end: 4px; }
    ion-tab-button.tab-selected { font-weight: 700; }
    ion-label { font-size: .75rem; }
    :host-context(html[lang='ta']) ion-label { font-size: .6875rem; }
  `,
})
export class TabsPage {
  protected readonly i18n = inject(I18n);
}
