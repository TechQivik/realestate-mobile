import { AppEnvironment } from './environment.model';

/** Local development against the new /api/v1 backend. */
export const environment: AppEnvironment = {
  production: false,
  apiOrigin: 'http://localhost:5000',
  browserApiOrigin: 'http://localhost:5000',
  apiMode: 'v1',
  websiteUrl: 'https://realestate.techqivik.workers.dev/',
  publicUrl: 'https://realestate-mobile.techqivik.workers.dev/',
};
