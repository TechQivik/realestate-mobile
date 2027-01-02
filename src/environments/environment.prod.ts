import { AppEnvironment } from './environment.model';

/**
 * TO CONFIRM before any release:
 * - apiOrigin is the address the website uses today. The design document (20.3) lists the
 *   production API address as "to be confirmed".
 * - Switch apiMode to 'v1' once the /api/v1 backend is deployed.
 *
 * No CORS_ORIGIN entry is needed: the installed app uses the phone's own network code
 * (core/api/native-backend.ts), and the browser version goes through worker/index.js.
 * If the address changes, change it in worker/index.js too.
 */
export const environment: AppEnvironment = {
  production: true,
  apiOrigin: 'https://realestate-backend-1-ojiu.onrender.com',
  browserApiOrigin: '',
  apiMode: 'legacy',
  websiteUrl: 'https://realestate.techqivik.workers.dev/',
  publicUrl: 'https://realestate-mobile.techqivik.workers.dev/',
};
