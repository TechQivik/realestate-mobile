import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { LocalStore } from './core/storage/local-store';

/** The first start goes to the language choice. */
const introduced = async () => {
  const router = inject(Router);
  return (await inject(LocalStore).get('language')) ? true : router.parseUrl('/welcome');
};

export const routes: Routes = [
  { path: 'welcome', loadComponent: () => import('./features/onboarding/welcome-page').then((m) => m.WelcomePage) },
  {
    path: 'tabs',
    canActivate: [introduced],
    loadComponent: () => import('./features/tabs/tabs-page').then((m) => m.TabsPage),
    children: [
      { path: 'home', loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage) },
      { path: 'explore', loadComponent: () => import('./features/explore/explore-page').then((m) => m.ExplorePage) },
      { path: 'saved', loadComponent: () => import('./features/saved/saved-page').then((m) => m.SavedPage) },
      { path: 'enquiries', loadComponent: () => import('./features/enquiries/enquiries-page').then((m) => m.EnquiriesPage) },
      { path: 'profile', loadComponent: () => import('./features/profile/profile-page').then((m) => m.ProfilePage) },
      { path: '', redirectTo: 'home', pathMatch: 'full' },
    ],
  },
  { path: 'property/:id', loadComponent: () => import('./features/property-detail/property-page').then((m) => m.PropertyPage) },
  { path: 'property/:id/tour', loadComponent: () => import('./features/tour/tour-page').then((m) => m.TourPage) },
  { path: 'sample', loadComponent: () => import('./features/tour/tour-page').then((m) => m.TourPage) },
  { path: 'ar/:item', loadComponent: () => import('./features/ar/ar-page').then((m) => m.ArPage) },
  { path: '', redirectTo: 'tabs/home', pathMatch: 'full' },
  { path: '**', redirectTo: 'tabs/home' },
];
