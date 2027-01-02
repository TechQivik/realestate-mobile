import { AppEnvironment } from './environment.model';

/** Local development against today's backend. */
export const environment: AppEnvironment = {
  production: false,
  apiOrigin: 'http://localhost:5000',
  browserApiOrigin: 'http://localhost:5000',
  apiMode: 'legacy',
  websiteUrl: 'https://realestate.techqivik.workers.dev/',
  publicUrl: 'https://realestate-mobile.techqivik.workers.dev/',
};
