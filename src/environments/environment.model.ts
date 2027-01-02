export interface AppEnvironment {
  production: boolean;
  /** Server address without a trailing slash and without /api. */
  apiOrigin: string;
  /**
   * The same for the browser version. Empty means the address the page came from, where
   * worker/index.js passes /api calls on to the backend.
   */
  browserApiOrigin: string;
  /**
   * Which backend contract to use.
   * - 'legacy': the routes that are live today (/api/...). Missing features use marked stand-ins.
   * - 'v1': the new routes (/api/v1/...): paging, single property, token refresh, saved homes.
   */
  apiMode: 'legacy' | 'v1';
  /** Opened and shared from the app. The website has no page per property yet. */
  websiteUrl: string;
  /** Where Cloudflare publishes this app. Android's AR viewer downloads the 3D models from here, so it must be https. */
  publicUrl: string;
}
