import { Capacitor } from '@capacitor/core';
import { environment } from '../../../environments/environment';

export const API_ORIGIN = Capacitor.isNativePlatform() ? environment.apiOrigin : environment.browserApiOrigin;
