import { AppEnvironment } from './environment.model';

/**
 * TO CONFIRM before any release:
 * - apiOrigin is the address the website uses today. The design document (20.3) lists the
 *   production API address as "to be confirmed".
 * - Switch apiMode to 'v1' once the /api/v1 backend is deployed.
 * - The server's CORS_ORIGIN must include https://localhost (Android) and
 *   capacitor://localhost (iOS), or every call from the installed app is refused.
 */
export const environment: AppEnvironment = {
  production: true,
  apiOrigin: 'https://realestate-backend-1-ojiu.onrender.com',
  apiMode: 'legacy',
  websiteUrl: 'https://realestate.techqivik.workers.dev/',
};
