import { HttpBackend, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { RouteReuseStrategy, provideRouter, withComponentInputBinding } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { BuyerApi } from './core/api/buyer-api';
import { LegacyBuyerApi } from './core/api/legacy-buyer-api';
import { NativeBackend } from './core/api/native-backend';
import { V1BuyerApi } from './core/api/v1-buyer-api';
import { authInterceptor } from './core/auth/auth-interceptor';
import { SessionStore } from './core/auth/session-store';
import { I18n } from './core/i18n/i18n';
import { SavedStore } from './core/saved-store';
import { SearchStore } from './core/search-store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular({ mode: 'md', useSetInputAPI: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor])),
    ...(Capacitor.isNativePlatform() ? [{ provide: HttpBackend, useClass: NativeBackend }] : []),
    { provide: BuyerApi, useClass: environment.apiMode === 'v1' ? V1BuyerApi : LegacyBuyerApi },
    provideAppInitializer(async () => {
      const stores = [inject(I18n), inject(SessionStore), inject(SavedStore), inject(SearchStore)];
      await Promise.all(stores.map((store) => store.restore()));
    }),
  ],
};
