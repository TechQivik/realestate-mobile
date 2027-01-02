import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { registerIcons } from './app/shared/icons';

registerIcons();

bootstrapApplication(App, appConfig).catch((error) => console.error(error));
